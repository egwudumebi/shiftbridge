<?php

declare(strict_types=1);

namespace App\Modules\Shifts\Controllers;

use App\Modules\Core\Http\Responses\ApiResponse;
use App\Modules\Messaging\Models\SystemAlert;
use App\Modules\Messaging\Services\NotificationService;
use App\Modules\Payments\Services\PaymentService;
use App\Modules\Shifts\Models\Shift;
use App\Modules\Shifts\Models\ShiftApplication;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use RuntimeException;

final class ShiftController
{
    public function __construct(
        private readonly NotificationService $notifications,
        private readonly PaymentService $payments,
    ) {
    }

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $query = Shift::query()->with(['employer.profile']);

        if ($user->hasRole('employer') && ! $user->hasAnyRole(['admin', 'super_admin'])) {
            $query->where('employer_id', $user->id);
        } elseif ($user->hasRole('worker') && ! $user->hasAnyRole(['admin', 'super_admin'])) {
            $query->whereIn('status', ['open', 'filled', 'in_progress']);
        }

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        if ($from = $request->query('from_date')) {
            $query->whereDate('shift_date', '>=', $from);
        }

        $shifts = $query->orderBy('shift_date')->orderBy('start_time')->get();

        return ApiResponse::success($shifts);
    }

    public function show(Request $request, Shift $shift): JsonResponse
    {
        $shift->load(['employer.profile', 'applications.worker.profile', 'attendance']);

        return ApiResponse::success($shift);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'location_address' => ['required', 'string', 'max:500'],
            'location_lat' => ['nullable', 'numeric'],
            'location_lng' => ['nullable', 'numeric'],
            'shift_date' => ['required', 'date'],
            'start_time' => ['required'],
            'end_time' => ['required'],
            'hourly_rate' => ['required', 'numeric', 'min:0'],
            'required_skills' => ['nullable', 'array'],
            'required_certifications' => ['nullable', 'array'],
            'is_urgent' => ['boolean'],
            'spots_available' => ['nullable', 'integer', 'min:1'],
            'notes' => ['nullable', 'string'],
            'status' => ['nullable', 'in:draft,open'],
        ]);

        $shift = Shift::query()->create([
            ...$validated,
            'employer_id' => $request->user()->id,
            'status' => $validated['status'] ?? 'open',
            'spots_available' => $validated['spots_available'] ?? 1,
            'spots_filled' => 0,
            'payment_status' => 'unpaid',
        ]);

        return ApiResponse::success($shift, status: 201);
    }

    public function update(Request $request, Shift $shift): JsonResponse
    {
        $user = $request->user();

        if ($shift->employer_id !== $user->id && ! $user->hasAnyRole(['admin', 'super_admin'])) {
            abort(403);
        }

        $validated = $request->validate([
            'title' => ['sometimes', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'location_address' => ['sometimes', 'string', 'max:500'],
            'location_lat' => ['nullable', 'numeric'],
            'location_lng' => ['nullable', 'numeric'],
            'shift_date' => ['sometimes', 'date'],
            'start_time' => ['sometimes'],
            'end_time' => ['sometimes'],
            'hourly_rate' => ['sometimes', 'numeric', 'min:0'],
            'required_skills' => ['nullable', 'array'],
            'required_certifications' => ['nullable', 'array'],
            'is_urgent' => ['boolean'],
            'spots_available' => ['nullable', 'integer', 'min:1'],
            'notes' => ['nullable', 'string'],
            'status' => ['nullable', 'in:draft,open,filled,in_progress,completed,cancelled'],
        ]);

        $wasCancelled = $shift->status === 'cancelled';
        $shift->fill($validated);
        $shift->save();

        if (! $wasCancelled && ($validated['status'] ?? null) === 'cancelled') {
            $this->notifyCancellation($shift);
        }

        return ApiResponse::success($shift->fresh(['employer.profile']));
    }

    public function destroy(Request $request, Shift $shift): JsonResponse
    {
        $user = $request->user();

        if ($shift->employer_id !== $user->id && ! $user->hasAnyRole(['admin', 'super_admin'])) {
            abort(403);
        }

        $shift->delete();

        return ApiResponse::success(null);
    }

    public function complete(Request $request, Shift $shift): JsonResponse
    {
        $user = $request->user();

        if ($shift->employer_id !== $user->id && ! $user->hasAnyRole(['admin', 'super_admin'])) {
            abort(403);
        }

        try {
            $completed = $this->payments->completeShift($user->id, $shift->id);
        } catch (RuntimeException $e) {
            return ApiResponse::error('COMPLETE_FAILED', $e->getMessage(), 422);
        }

        return ApiResponse::success($completed);
    }

    private function notifyCancellation(Shift $shift): void
    {
        $approved = ShiftApplication::query()
            ->where('shift_id', $shift->id)
            ->whereIn('status', ['approved', 'accepted', 'confirmed'])
            ->get();

        foreach ($approved as $application) {
            $this->notifications->notify(
                $application->worker_id,
                'shift_cancelled',
                'Shift Cancelled',
                'The shift "'.$shift->title.'" has been cancelled by the employer.',
                ['shiftId' => $shift->id],
            );
        }

        SystemAlert::query()->create([
            'type' => 'shift_cancelled',
            'severity' => 'warning',
            'title' => 'Shift Cancelled',
            'message' => 'Employer cancelled shift: "'.$shift->title.'"'.($approved->count() ? ' ('.$approved->count().' worker(s) affected)' : ''),
            'data' => [
                'shiftId' => $shift->id,
                'shiftTitle' => $shift->title,
                'affectedWorkers' => $approved->count(),
            ],
            'is_read' => false,
            'created_at' => now(),
        ]);
    }
}
