<?php

declare(strict_types=1);

namespace App\Modules\Workers\Services;

use App\Modules\Core\Models\UserRole;
use App\Modules\Payments\Models\Payment;
use App\Modules\Shifts\Models\Attendance;
use App\Modules\Shifts\Models\Rating;
use App\Modules\Shifts\Models\ShiftApplication;
use App\Modules\Workers\Models\WorkerScore;
use Illuminate\Support\Collection;

final class WorkerScoreService
{
    public function recalculateAll(?iterable $workerIds = null): int
    {
        $ids = $workerIds === null
            ? UserRole::query()->where('role', 'worker')->pluck('user_id')
            : Collection::wrap($workerIds)->unique()->values();

        $updated = 0;
        foreach ($ids as $workerId) {
            $this->recalculateOne((string) $workerId);
            $updated++;
        }

        return $updated;
    }

    public function recalculateOne(string $workerId): WorkerScore
    {
        $completed = ShiftApplication::query()
            ->where('worker_id', $workerId)
            ->where('status', 'completed')
            ->count();

        $noShows = ShiftApplication::query()
            ->where('worker_id', $workerId)
            ->where('status', 'no_show')
            ->count();

        $late = Attendance::query()
            ->where('worker_id', $workerId)
            ->where('status', 'late')
            ->count();

        $avg = Rating::query()->where('worker_id', $workerId)->avg('rating');
        $earnings = Payment::query()
            ->where('worker_id', $workerId)
            ->whereIn('status', ['paid', 'transferred'])
            ->sum('worker_payout');

        $reliability = max(0, 100 - ($noShows * 15) - ($late * 5));

        $score = WorkerScore::query()->firstOrCreate(
            ['worker_id' => $workerId],
            ['completed_shifts' => 0, 'late_checkins' => 0, 'no_shows' => 0, 'reliability_score' => 100],
        );
        $score->completed_shifts = $completed;
        $score->no_shows = $noShows;
        $score->late_checkins = $late;
        $score->avg_rating = $avg ? round((float) $avg, 2) : null;
        $score->reliability_score = $reliability;
        $score->total_earnings = $earnings;
        $score->last_calculated_at = now();
        $score->save();

        return $score;
    }
}
