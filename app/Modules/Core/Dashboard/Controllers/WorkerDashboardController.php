<?php

declare(strict_types=1);

namespace App\Modules\Core\Dashboard\Controllers;

use App\Modules\Core\Http\Responses\ApiResponse;
use App\Modules\Payments\Models\Payment;
use App\Modules\Shifts\Models\Attendance;
use App\Modules\Shifts\Models\ShiftApplication;
use App\Modules\Workers\Models\WorkerScore;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class WorkerDashboardController
{
    public function show(Request $request): JsonResponse
    {
        $user = $request->user();
        $today = now()->toDateString();

        $applications = ShiftApplication::query()
            ->with(['shift.employer.profile'])
            ->where('worker_id', $user->id)
            ->whereIn('status', ['approved', 'accepted', 'confirmed', 'pending'])
            ->orderByDesc('applied_at')
            ->get();

        $upcoming = [];

        foreach ($applications as $application) {
            $shift = $application->shift;
            if (! $shift || $shift->status === 'cancelled') {
                continue;
            }

            $shiftDate = $shift->shift_date?->toDateString();
            if (! $shiftDate || $shiftDate < $today) {
                continue;
            }

            $profile = $shift->employer?->profile;
            $company = $profile?->company_name
                ?: trim(($profile?->first_name ?? '').' '.($profile?->last_name ?? ''))
                ?: 'Unknown Employer';

            $upcoming[] = [
                'id' => (string) $application->id,
                'shift_id' => (string) $shift->id,
                'title' => $shift->title,
                'company' => $company,
                'location' => $shift->location_address,
                'shift_date' => $shiftDate,
                'start_time' => (string) $shift->start_time,
                'end_time' => (string) $shift->end_time,
                'hourly_rate' => (float) $shift->hourly_rate,
                'status' => $application->status === 'pending' ? 'pending' : 'confirmed',
            ];
        }

        $score = WorkerScore::query()->where('worker_id', $user->id)->first();
        $payments = Payment::query()->where('worker_id', $user->id)->get();
        $weekStart = now()->startOfWeek();
        $monthStart = now()->startOfMonth();

        $paid = $payments->where('status', '!=', 'pending');

        $attendance = Attendance::query()
            ->where('worker_id', $user->id)
            ->where('status', 'completed')
            ->get();

        $hours = 0.0;
        foreach ($attendance as $record) {
            if ($record->check_in_time && $record->check_out_time) {
                $diff = $record->check_in_time->diffInMinutes($record->check_out_time) / 60;
                if ($diff > 0 && $diff <= 24) {
                    $hours += $diff;
                }
            }
        }

        return ApiResponse::success([
            'upcoming_shifts' => $upcoming,
            'stats' => [
                'upcomingCount' => count($upcoming),
                'weeklyEarnings' => (float) $paid->filter(fn ($p) => $p->created_at >= $weekStart)->sum('worker_payout'),
                'monthlyEarnings' => (float) $paid->filter(fn ($p) => $p->created_at >= $monthStart)->sum('worker_payout'),
                'totalEarnings' => (float) $paid->sum('worker_payout'),
                'hoursWorked' => (int) round($hours),
                'rating' => (float) ($score?->avg_rating ?? 0),
            ],
        ]);
    }
}
