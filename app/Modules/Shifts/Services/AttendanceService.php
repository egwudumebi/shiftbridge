<?php

declare(strict_types=1);

namespace App\Modules\Shifts\Services;

use App\Modules\Core\Http\Responses\ApiResponse;
use App\Modules\Shifts\Models\Attendance;
use App\Modules\Shifts\Models\ShiftApplication;
use App\Modules\Workers\Models\WorkerScore;
use Illuminate\Http\JsonResponse;

final class AttendanceService
{
    public function checkIn(
        string $userId,
        string $applicationId,
        ?float $lat,
        ?float $lng,
        ?string $notes,
    ): JsonResponse {
        $application = ShiftApplication::query()
            ->with('shift')
            ->where('id', $applicationId)
            ->where('worker_id', $userId)
            ->firstOrFail();

        if (! in_array($application->status, ['approved', 'accepted', 'confirmed'], true)) {
            return ApiResponse::error('NOT_APPROVED', 'You can only check in to an approved shift.', 422);
        }

        $shift = $application->shift;

        if (! $shift || in_array($shift->status, ['completed', 'cancelled'], true)) {
            return ApiResponse::error('SHIFT_INACTIVE', 'This shift is no longer active.', 422);
        }

        $existing = Attendance::query()
            ->where('shift_application_id', $application->id)
            ->first();

        if ($existing?->check_in_time) {
            return ApiResponse::error('ALREADY_CHECKED_IN', 'You have already checked in for this shift.', 422);
        }

        $payload = [
            'shift_id' => $shift->id,
            'shift_application_id' => $application->id,
            'worker_id' => $userId,
            'check_in_time' => now(),
            'check_in_location_lat' => $lat,
            'check_in_location_lng' => $lng,
            'status' => 'checked_in',
            'notes' => $notes,
        ];

        if ($existing) {
            $existing->fill($payload);
            $existing->save();
            $attendance = $existing;
        } else {
            $attendance = Attendance::query()->create($payload);
        }

        if ($notes && str_contains(strtolower($notes), 'late')) {
            $score = WorkerScore::query()->firstOrCreate(
                ['worker_id' => $userId],
                ['completed_shifts' => 0, 'late_checkins' => 0, 'no_shows' => 0, 'reliability_score' => 100],
            );
            $score->late_checkins = (int) $score->late_checkins + 1;
            $total = max(1, (int) $score->completed_shifts + (int) $score->no_shows + (int) $score->late_checkins);
            $penalties = ((int) $score->no_shows * 20) + ((int) $score->late_checkins * 5);
            $score->reliability_score = max(0, 100 - ($penalties / $total) * 10);
            $score->save();
        }

        if ($shift->status === 'open' || $shift->status === 'filled') {
            $shift->status = 'in_progress';
            $shift->save();
        }

        return ApiResponse::success($attendance);
    }

    public function checkOut(
        string $userId,
        string $applicationId,
        ?float $lat,
        ?float $lng,
    ): JsonResponse {
        $application = ShiftApplication::query()
            ->with('shift')
            ->where('id', $applicationId)
            ->where('worker_id', $userId)
            ->firstOrFail();

        $attendance = Attendance::query()
            ->where('shift_application_id', $application->id)
            ->first();

        if (! $attendance?->check_in_time) {
            return ApiResponse::error('NOT_CHECKED_IN', 'You must check in first.', 422);
        }

        if ($attendance->check_out_time) {
            return ApiResponse::error('ALREADY_CHECKED_OUT', 'You have already checked out.', 422);
        }

        $attendance->check_out_time = now();
        $attendance->check_out_location_lat = $lat;
        $attendance->check_out_location_lng = $lng;
        $attendance->status = 'completed';
        $attendance->save();

        $application->status = 'completed';
        $application->save();

        $score = WorkerScore::query()->firstOrCreate(
            ['worker_id' => $userId],
            ['completed_shifts' => 0, 'late_checkins' => 0, 'no_shows' => 0, 'reliability_score' => 100],
        );
        $score->completed_shifts = (int) $score->completed_shifts + 1;
        $score->last_calculated_at = now();
        $score->save();

        return ApiResponse::success($attendance);
    }
}
