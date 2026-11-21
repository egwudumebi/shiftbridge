<?php

declare(strict_types=1);

namespace App\Modules\Workers\Controllers;

use App\Modules\Core\Http\Responses\ApiResponse;
use App\Modules\Core\Models\Profile;
use App\Modules\Core\Models\UserRole;
use App\Modules\Shifts\Models\Rating;
use App\Modules\Shifts\Models\ShiftApplication;
use App\Modules\Workers\Models\WorkerScore;
use App\Modules\Workers\Services\WorkerScoreService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class WorkerController
{
    public function __construct(private readonly WorkerScoreService $scores)
    {
    }
    public function show(Request $request, string $worker): JsonResponse
    {
        $profile = Profile::query()->where('user_id', $worker)->firstOrFail();
        $score = WorkerScore::query()->where('worker_id', $worker)->first();
        $ratings = Rating::query()->where('worker_id', $worker)->get();
        $completed = ShiftApplication::query()->where('worker_id', $worker)->where('status', 'completed')->count();

        return ApiResponse::success([
            'profile' => $profile,
            'score' => $score,
            'ratings' => [
                'avg' => $ratings->count() ? round($ratings->avg('rating'), 1) : 0,
                'count' => $ratings->count(),
                'items' => $ratings,
            ],
            'completed_shifts' => $completed,
        ]);
    }

    public function directory(Request $request): JsonResponse
    {
        $user = $request->user();

        $workerIds = ShiftApplication::query()
            ->whereHas('shift', fn ($q) => $q->where('employer_id', $user->id))
            ->pluck('worker_id')
            ->unique()
            ->values();

        $profiles = Profile::query()->whereIn('user_id', $workerIds)->get();
        $scores = WorkerScore::query()->whereIn('worker_id', $workerIds)->get()->keyBy('worker_id');
        $ratings = Rating::query()->whereIn('worker_id', $workerIds)->get()->groupBy('worker_id');

        $workers = $profiles->map(function (Profile $profile) use ($scores, $ratings, $workerIds, $user) {
            $score = $scores->get($profile->user_id);
            $workerRatings = $ratings->get($profile->user_id) ?? collect();
            $avgRating = $workerRatings->count()
                ? $workerRatings->avg('rating')
                : (float) ($score?->avg_rating ?? 0);
            $completed = ShiftApplication::query()
                ->whereHas('shift', fn ($q) => $q->where('employer_id', $user->id))
                ->where('worker_id', $profile->user_id)
                ->whereIn('status', ['approved', 'completed'])
                ->count();

            $reliability = (float) ($score?->reliability_score ?? 100);
            $ratingScore = $avgRating > 0 ? ($avgRating / 5) * 100 : 50;
            $overall = $reliability * 0.40 + 100 * 0.30 + $ratingScore * 0.20 + 50 * 0.10;

            return [
                'id' => (string) $profile->id,
                'user_id' => (string) $profile->user_id,
                'first_name' => $profile->first_name,
                'last_name' => $profile->last_name,
                'email' => $profile->email,
                'avatar_url' => $profile->avatar_url,
                'skills' => $profile->skills ?? [],
                'work_authorization' => $profile->work_authorization,
                'verification_status' => $profile->verification_status,
                'scores' => [
                    'reliabilityScore' => $reliability,
                    'avgRating' => (float) $avgRating,
                    'completedShifts' => $completed,
                    'noShows' => (int) ($score?->no_shows ?? 0),
                    'lateCheckins' => (int) ($score?->late_checkins ?? 0),
                    'overallScore' => $overall,
                ],
            ];
        })->values();

        unset($workerIds);

        return ApiResponse::success($workers);
    }

    public function recalculate(Request $request): JsonResponse
    {
        $user = $request->user();
        $workerIds = UserRole::query()->where('role', 'worker')->pluck('user_id');

        if ($user->hasRole('employer') && ! $user->hasAnyRole(['admin', 'super_admin'])) {
            $workerIds = ShiftApplication::query()
                ->whereHas('shift', fn ($q) => $q->where('employer_id', $user->id))
                ->pluck('worker_id')
                ->unique()
                ->values();
        }

        $updated = $this->scores->recalculateAll($workerIds);

        return ApiResponse::success(['updated' => $updated]);
    }
}
