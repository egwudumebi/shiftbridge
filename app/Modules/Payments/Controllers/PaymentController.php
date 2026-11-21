<?php

declare(strict_types=1);

namespace App\Modules\Payments\Controllers;

use App\Modules\Core\Http\Responses\ApiResponse;
use App\Modules\Payments\Models\Payment;
use App\Modules\Payments\Services\PaymentService;
use App\Modules\Shifts\Models\Attendance;
use App\Modules\Shifts\Models\Shift;
use App\Modules\Shifts\Models\ShiftApplication;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use RuntimeException;

final class PaymentController
{
    public function __construct(private readonly PaymentService $payments)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $query = Payment::query()->with(['shift', 'worker.profile', 'employer.profile']);

        if ($user->hasRole('worker') && ! $user->hasAnyRole(['admin', 'super_admin'])) {
            $query->where('worker_id', $user->id);
        } elseif ($user->hasRole('employer') && ! $user->hasAnyRole(['admin', 'super_admin'])) {
            $query->where('employer_id', $user->id);
        }

        return ApiResponse::success($query->orderByDesc('created_at')->get());
    }

    public function employerBoard(Request $request): JsonResponse
    {
        $user = $request->user();

        $shifts = Shift::query()
            ->where('employer_id', $user->id)
            ->where('status', 'completed')
            ->orderByDesc('shift_date')
            ->get();

        $payments = Payment::query()->where('employer_id', $user->id)->get()->keyBy(fn ($p) => $p->shift_id.'-'.$p->worker_id);

        $board = [];
        foreach ($shifts as $shift) {
            $apps = ShiftApplication::query()
                ->with('worker.profile')
                ->where('shift_id', $shift->id)
                ->whereIn('status', ['approved', 'completed', 'accepted'])
                ->get();

            foreach ($apps as $app) {
                $attendance = Attendance::query()
                    ->where('shift_id', $shift->id)
                    ->where('worker_id', $app->worker_id)
                    ->where('status', 'completed')
                    ->first();

                $hours = null;
                if ($attendance?->check_in_time && $attendance->check_out_time) {
                    $hours = $attendance->check_in_time->diffInMinutes($attendance->check_out_time) / 60;
                }

                $payment = $payments->get($shift->id.'-'.$app->worker_id);
                $profile = $app->worker?->profile;

                $board[] = [
                    'id' => (string) $shift->id,
                    'title' => $shift->title,
                    'shift_date' => $shift->shift_date?->toDateString() ?? (string) $shift->shift_date,
                    'start_time' => (string) $shift->start_time,
                    'end_time' => (string) $shift->end_time,
                    'hourly_rate' => (float) $shift->hourly_rate,
                    'worker_name' => trim(($profile?->first_name ?? '').' '.($profile?->last_name ?? '')) ?: 'Worker',
                    'worker_id' => (string) $app->worker_id,
                    'payment_status' => $payment?->status ?? 'pending',
                    'actual_hours_worked' => $hours,
                    'check_in_time' => $attendance?->check_in_time?->toIso8601String(),
                    'check_out_time' => $attendance?->check_out_time?->toIso8601String(),
                ];
            }
        }

        return ApiResponse::success([
            'completed_shifts' => $board,
            'payments' => Payment::query()->where('employer_id', $user->id)->orderByDesc('created_at')->get(),
        ]);
    }

    public function collectEscrow(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'shift_id' => ['required', 'uuid'],
            'worker_id' => ['required', 'uuid'],
            'application_id' => ['required', 'uuid'],
        ]);

        try {
            $result = $this->payments->collectEscrow(
                $request->user()->id,
                $validated['shift_id'],
                $validated['worker_id'],
                $validated['application_id'],
            );
        } catch (RuntimeException $e) {
            return ApiResponse::error('ESCROW_FAILED', $e->getMessage(), 422);
        }

        return ApiResponse::success($result);
    }

    public function confirmCheckout(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'session_id' => ['required', 'string', 'max:255'],
        ]);

        try {
            $payment = $this->payments->confirmCheckout(
                $validated['session_id'],
                $request->user()->id,
            );
        } catch (RuntimeException $e) {
            return ApiResponse::error('CHECKOUT_CONFIRM_FAILED', $e->getMessage(), 422);
        }

        return ApiResponse::success(['payment' => $payment]);
    }

    public function payShift(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'shift_id' => ['required', 'uuid'],
            'worker_id' => ['required', 'uuid'],
        ]);

        try {
            $result = $this->payments->payCompletedShift(
                $request->user()->id,
                $validated['shift_id'],
                $validated['worker_id'],
            );
        } catch (RuntimeException $e) {
            return ApiResponse::error('PAYMENT_FAILED', $e->getMessage(), 422);
        }

        return ApiResponse::success($result);
    }

    public function release(Request $request, Payment $payment): JsonResponse
    {
        $user = $request->user();
        if ($payment->employer_id !== $user->id && ! $user->hasAnyRole(['admin', 'super_admin'])) {
            abort(403);
        }

        try {
            $force = $user->hasAnyRole(['admin', 'super_admin']);

            return ApiResponse::success($this->payments->releaseEscrow($payment, $force));
        } catch (RuntimeException $e) {
            return ApiResponse::error('RELEASE_FAILED', $e->getMessage(), 422);
        }
    }

    public function connectStatus(Request $request): JsonResponse
    {
        return ApiResponse::success($this->payments->connectStatus($request->user()->id));
    }

    public function connectOnboard(Request $request): JsonResponse
    {
        try {
            return ApiResponse::success($this->payments->createConnectAccount($request->user()->id));
        } catch (RuntimeException $e) {
            return ApiResponse::error('CONNECT_FAILED', $e->getMessage(), 422);
        }
    }
}
