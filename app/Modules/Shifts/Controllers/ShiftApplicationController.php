<?php

declare(strict_types=1);

namespace App\Modules\Shifts\Controllers;

use App\Modules\Core\Http\Responses\ApiResponse;
use App\Modules\Messaging\Services\NotificationService;
use App\Modules\Shifts\Models\Shift;
use App\Modules\Shifts\Models\ShiftApplication;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class ShiftApplicationController
{
    public function __construct(private readonly NotificationService $notifications)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $query = ShiftApplication::query()->with([
            'shift.employer.profile',
            'worker.profile',
            'attendance',
        ]);

        if ($user->hasRole('worker') && ! $user->hasAnyRole(['admin', 'super_admin'])) {
            $query->where('worker_id', $user->id);
        } elseif ($user->hasRole('employer') && ! $user->hasAnyRole(['admin', 'super_admin'])) {
            $query->whereHas('shift', fn ($q) => $q->where('employer_id', $user->id));
        }

        if ($shiftId = $request->query('shift_id')) {
            $query->where('shift_id', $shiftId);
        }

        if ($status = $request->query('status')) {
            $statuses = array_filter(explode(',', (string) $status));
            $query->whereIn('status', $statuses);
        }

        $limit = (int) $request->query('limit', 0);
        if ($limit > 0) {
            $query->limit($limit);
        }

        return ApiResponse::success($query->orderByDesc('applied_at')->get());
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'shift_id' => ['required', 'uuid', 'exists:shifts,id'],
            'message' => ['nullable', 'string'],
        ]);

        $shift = Shift::query()->with('employer.profile')->findOrFail($validated['shift_id']);

        if ($shift->status !== 'open') {
            return ApiResponse::error('SHIFT_CLOSED', 'This shift is not open for applications.', 422);
        }

        $existing = ShiftApplication::query()
            ->where('shift_id', $shift->id)
            ->where('worker_id', $request->user()->id)
            ->first();

        if ($existing) {
            return ApiResponse::error('ALREADY_APPLIED', 'You have already applied to this shift.', 422);
        }

        $application = ShiftApplication::query()->create([
            'shift_id' => $shift->id,
            'worker_id' => $request->user()->id,
            'status' => 'pending',
            'message' => $validated['message'] ?? null,
        ]);

        $profile = $request->user()->profile;
        $workerName = trim(($profile?->first_name ?? '').' '.($profile?->last_name ?? '')) ?: 'A worker';

        $this->notifications->notify(
            $shift->employer_id,
            'application',
            'New Application Received',
            $workerName.' has applied for your shift "'.$shift->title.'"',
            ['shiftId' => $shift->id, 'shiftTitle' => $shift->title],
        );

        return ApiResponse::success($application->load(['shift.employer.profile']), status: 201);
    }

    public function updateStatus(Request $request, ShiftApplication $shiftApplication): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', 'in:approved,rejected,withdrawn,cancelled'],
        ]);

        $user = $request->user();
        $shiftApplication->load('shift');
        $shift = $shiftApplication->shift;
        $previous = $shiftApplication->status;
        $newStatus = $validated['status'];

        $isOwner = $shift && $shift->employer_id === $user->id;
        $isWorker = $shiftApplication->worker_id === $user->id;
        $isAdmin = $user->hasAnyRole(['admin', 'super_admin']);

        if (in_array($newStatus, ['withdrawn', 'cancelled'], true)) {
            if (! $isWorker && ! $isAdmin) {
                abort(403);
            }
        } elseif (! $isOwner && ! $isAdmin) {
            abort(403);
        }

        if ($newStatus === 'withdrawn' && $previous !== 'pending') {
            return ApiResponse::error('CANNOT_WITHDRAW', 'Only pending applications can be withdrawn.', 422);
        }

        $shiftApplication->status = $newStatus;
        $shiftApplication->save();

        if ($shift) {
            if ($newStatus === 'approved') {
                $shift->spots_filled = $shift->applications()->where('status', 'approved')->count();
                if ($shift->spots_filled >= $shift->spots_available) {
                    $shift->status = 'filled';
                }
                $shift->save();

                $this->notifications->notify(
                    $shiftApplication->worker_id,
                    'application_update',
                    'Application Approved',
                    'Your application for "'.$shift->title.'" was approved.',
                    ['shiftId' => $shift->id, 'status' => $newStatus],
                );
            }

            if (in_array($newStatus, ['rejected', 'cancelled'], true) && in_array($previous, ['approved', 'accepted', 'confirmed'], true)) {
                $shift->spots_filled = max(0, (int) $shift->spots_filled - 1);
                if ($shift->status === 'filled' && $shift->spots_filled < $shift->spots_available) {
                    $shift->status = 'open';
                }
                $shift->save();
            }

            if ($newStatus === 'rejected') {
                $this->notifications->notify(
                    $shiftApplication->worker_id,
                    'application_update',
                    'Application Status Update',
                    'Your application for "'.$shift->title.'" was not selected this time.',
                    ['shiftId' => $shift->id, 'status' => $newStatus],
                );
            }

            if ($newStatus === 'cancelled' && $isWorker) {
                $this->notifications->notify(
                    $shift->employer_id,
                    'shift',
                    'Worker Cancelled',
                    'A worker has cancelled their confirmed shift: '.$shift->title,
                    ['shiftId' => $shift->id],
                );
            }
        }

        return ApiResponse::success($shiftApplication->fresh(['shift.employer.profile', 'worker.profile', 'attendance']));
    }
}
