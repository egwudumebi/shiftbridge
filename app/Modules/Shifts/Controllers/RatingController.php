<?php

declare(strict_types=1);

namespace App\Modules\Shifts\Controllers;

use App\Modules\Core\Http\Responses\ApiResponse;
use App\Modules\Messaging\Services\NotificationService;
use App\Modules\Shifts\Models\Rating;
use App\Modules\Workers\Models\WorkerScore;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class RatingController
{
    public function __construct(private readonly NotificationService $notifications)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $query = Rating::query()->orderByDesc('created_at');

        if ($workerId = $request->query('worker_id')) {
            $query->where('worker_id', $workerId);
        } elseif ($request->user()?->hasRole('worker')) {
            $query->where('worker_id', $request->user()->id);
        }

        $items = $query->get();
        $avg = $items->count() ? round($items->avg('rating'), 1) : 0;

        return ApiResponse::success([
            'ratings' => $items,
            'average' => $avg,
            'count' => $items->count(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'shift_id' => ['required', 'uuid', 'exists:shifts,id'],
            'worker_id' => ['required', 'uuid'],
            'rating' => ['required', 'integer', 'min:1', 'max:5'],
            'review' => ['nullable', 'string'],
        ]);

        $existing = Rating::query()
            ->where('shift_id', $validated['shift_id'])
            ->where('worker_id', $validated['worker_id'])
            ->where('employer_id', $request->user()->id)
            ->first();

        if ($existing) {
            return ApiResponse::error('ALREADY_RATED', 'You have already rated this worker for this shift.', 422);
        }

        $rating = Rating::query()->create([
            ...$validated,
            'employer_id' => $request->user()->id,
            'created_at' => now(),
        ]);

        $avg = Rating::query()->where('worker_id', $validated['worker_id'])->avg('rating');
        $score = WorkerScore::query()->firstOrCreate(
            ['worker_id' => $validated['worker_id']],
            ['completed_shifts' => 0, 'late_checkins' => 0, 'no_shows' => 0, 'reliability_score' => 100],
        );
        $score->avg_rating = round((float) $avg, 2);
        $score->save();

        $this->notifications->notify(
            $validated['worker_id'],
            'rating',
            'New Rating Received',
            'You received a '.$validated['rating'].'-star rating.',
            ['shiftId' => $validated['shift_id'], 'rating' => $validated['rating']],
        );

        return ApiResponse::success($rating, status: 201);
    }
}
