<?php

declare(strict_types=1);

namespace App\Modules\Shifts\Controllers;

use App\Modules\Core\Http\Responses\ApiResponse;
use App\Modules\Shifts\Models\Attendance;
use App\Modules\Shifts\Services\AttendanceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class AttendanceController
{
    public function __construct(private readonly AttendanceService $attendanceService)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $query = Attendance::query()->with(['shift', 'worker.profile'])->orderByDesc('created_at');

        if ($user->hasRole('worker') && ! $user->hasAnyRole(['admin', 'super_admin'])) {
            $query->where('worker_id', $user->id);
        } elseif ($user->hasRole('employer') && ! $user->hasAnyRole(['admin', 'super_admin'])) {
            $query->whereHas('shift', fn ($q) => $q->where('employer_id', $user->id));
        }

        if ($shiftId = $request->query('shift_id')) {
            $query->where('shift_id', $shiftId);
        }

        $items = $query->limit(200)->get()->map(function (Attendance $record) {
            $profile = $record->worker?->profile;

            return [
                ...$record->toArray(),
                'shift' => $record->shift,
                'worker_profile' => $profile ? [
                    'first_name' => $profile->first_name,
                    'last_name' => $profile->last_name,
                    'avatar_url' => $profile->avatar_url,
                ] : null,
            ];
        });

        return ApiResponse::success($items);
    }

    public function checkIn(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'shift_application_id' => ['required', 'uuid'],
            'check_in_location_lat' => ['nullable', 'numeric'],
            'check_in_location_lng' => ['nullable', 'numeric'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        return $this->attendanceService->checkIn(
            userId: $request->user()->id,
            applicationId: $validated['shift_application_id'],
            lat: isset($validated['check_in_location_lat']) ? (float) $validated['check_in_location_lat'] : null,
            lng: isset($validated['check_in_location_lng']) ? (float) $validated['check_in_location_lng'] : null,
            notes: $validated['notes'] ?? null,
        );
    }

    public function checkOut(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'shift_application_id' => ['required', 'uuid'],
            'check_out_location_lat' => ['nullable', 'numeric'],
            'check_out_location_lng' => ['nullable', 'numeric'],
        ]);

        return $this->attendanceService->checkOut(
            userId: $request->user()->id,
            applicationId: $validated['shift_application_id'],
            lat: isset($validated['check_out_location_lat']) ? (float) $validated['check_out_location_lat'] : null,
            lng: isset($validated['check_out_location_lng']) ? (float) $validated['check_out_location_lng'] : null,
        );
    }
}
