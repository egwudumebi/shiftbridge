<?php

declare(strict_types=1);

namespace App\Modules\Core\Dashboard\Controllers;

use App\Modules\Core\Http\Responses\ApiResponse;
use App\Modules\Payments\Models\Payment;
use App\Modules\Shifts\Models\Shift;
use App\Modules\Shifts\Models\ShiftApplication;
use App\Modules\Workers\Models\WorkerScore;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

final class EmployerDashboardController
{
    public function show(Request $request): JsonResponse
    {
        $user = $request->user();

        $shifts = Shift::query()
            ->where('employer_id', $user->id)
            ->whereIn('status', ['open', 'filled', 'in_progress'])
            ->orderBy('shift_date')
            ->get();

        $uniqueWorkers = ShiftApplication::query()
            ->whereHas('shift', fn ($q) => $q->where('employer_id', $user->id))
            ->whereIn('status', ['approved', 'completed'])
            ->pluck('worker_id')
            ->unique()
            ->count();

        $monthStart = now()->startOfMonth();
        $monthlySpending = (float) Payment::query()
            ->where('employer_id', $user->id)
            ->where('created_at', '>=', $monthStart)
            ->sum('amount');

        $avgRating = (float) DB::table('ratings')
            ->where('employer_id', $user->id)
            ->avg('rating');

        $applications = ShiftApplication::query()
            ->with(['shift', 'worker.profile'])
            ->whereHas('shift', fn ($q) => $q->where('employer_id', $user->id))
            ->orderByDesc('applied_at')
            ->limit(5)
            ->get();

        $recent = [];
        foreach ($applications as $application) {
            $shift = $application->shift;
            if (! $shift) {
                continue;
            }

            $profile = $application->worker?->profile;
            $score = WorkerScore::query()->where('worker_id', $application->worker_id)->first();

            $recent[] = [
                'id' => (string) $application->id,
                'worker' => trim(($profile?->first_name ?? '').' '.substr((string) ($profile?->last_name ?? ''), 0, 1).'.') ?: 'Unknown',
                'workerId' => (string) $application->worker_id,
                'shift' => $shift->title,
                'shiftId' => (string) $shift->id,
                'shift_date' => $shift->shift_date?->toDateString(),
                'start_time' => (string) $shift->start_time,
                'rating' => (float) ($score?->avg_rating ?? 0),
                'status' => $application->status,
            ];
        }

        $active = $shifts->take(3)->map(fn (Shift $shift) => [
            'id' => (string) $shift->id,
            'title' => $shift->title,
            'shift_date' => $shift->shift_date?->toDateString(),
            'start_time' => (string) $shift->start_time,
            'end_time' => (string) $shift->end_time,
            'filled' => (int) $shift->spots_filled,
            'needed' => (int) $shift->spots_available,
        ])->values();

        return ApiResponse::success([
            'stats' => [
                'activeShifts' => $shifts->count(),
                'totalWorkers' => $uniqueWorkers,
                'monthlySpending' => $monthlySpending,
                'avgRating' => $avgRating,
            ],
            'recent_applications' => $recent,
            'active_shifts' => $active,
        ]);
    }
}
