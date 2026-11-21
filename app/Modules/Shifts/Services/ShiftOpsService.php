<?php

declare(strict_types=1);

namespace App\Modules\Shifts\Services;

use App\Modules\Core\Models\Profile;
use App\Modules\Messaging\Models\Notification;
use App\Modules\Messaging\Models\SystemAlert;
use App\Modules\Messaging\Services\NotificationService;
use App\Modules\Messaging\Services\TwilioService;
use App\Modules\Shifts\Models\Attendance;
use App\Modules\Shifts\Models\Shift;
use App\Modules\Shifts\Models\ShiftApplication;
use App\Modules\Shifts\Models\ShiftBroadcast;
use App\Modules\Workers\Models\WorkerScore;
use Carbon\Carbon;
use Illuminate\Support\Facades\Log;

final class ShiftOpsService
{
    public function __construct(
        private readonly NotificationService $notifications,
        private readonly TwilioService $twilio,
        private readonly BroadcastService $broadcasts,
    ) {
    }

    /**
     * @return array{detected: int}
     */
    public function detectNoShows(int $thresholdMinutes = 30): array
    {
        $applications = ShiftApplication::query()
            ->with('shift')
            ->whereIn('status', ['approved', 'accepted', 'confirmed'])
            ->whereHas('shift', function ($q) {
                $q->whereDate('shift_date', '<=', now()->toDateString())
                    ->whereNotIn('status', ['cancelled', 'draft']);
            })
            ->get();

        $detected = 0;

        foreach ($applications as $application) {
            $shift = $application->shift;
            if (! $shift) {
                continue;
            }

            $start = $this->shiftStart($shift);
            if ($start === null || $start->copy()->addMinutes($thresholdMinutes)->isFuture()) {
                continue;
            }

            $attendance = Attendance::query()
                ->where('shift_id', $shift->id)
                ->where('worker_id', $application->worker_id)
                ->first();

            if ($attendance?->check_in_time || $attendance?->status === 'no_show' || $application->status === 'no_show') {
                continue;
            }

            if ($attendance) {
                $attendance->status = 'no_show';
                $attendance->save();
            } else {
                Attendance::query()->create([
                    'shift_id' => $shift->id,
                    'worker_id' => $application->worker_id,
                    'shift_application_id' => $application->id,
                    'status' => 'no_show',
                ]);
            }

            $application->status = 'no_show';
            $application->save();

            $score = WorkerScore::query()->firstOrCreate(
                ['worker_id' => $application->worker_id],
                ['completed_shifts' => 0, 'late_checkins' => 0, 'no_shows' => 0, 'reliability_score' => 100],
            );
            $score->no_shows = (int) $score->no_shows + 1;
            $total = max(1, (int) $score->completed_shifts + (int) $score->no_shows + (int) $score->late_checkins);
            $score->reliability_score = (int) round(((int) $score->completed_shifts / $total) * 100);
            $score->last_calculated_at = now();
            $score->save();

            $date = $shift->shift_date?->toDateString() ?? '';
            $this->notifications->notify(
                $shift->employer_id,
                'shift',
                'Worker No-Show Detected',
                'A worker did not show up for the shift "'.$shift->title.'" on '.$date.'.',
                ['shift_id' => $shift->id, 'worker_id' => $application->worker_id, 'type' => 'no_show'],
            );
            $this->notifications->notify(
                $application->worker_id,
                'system',
                'No-Show Recorded',
                'You were marked as a no-show for "'.$shift->title.'" on '.$date.'. This affects your reliability score.',
                ['shift_id' => $shift->id, 'type' => 'no_show_penalty'],
            );

            SystemAlert::query()->create([
                'type' => 'worker',
                'severity' => 'warning',
                'title' => 'Worker No-Show',
                'message' => 'Worker failed to check in for shift "'.$shift->title.'" on '.$date,
                'data' => [
                    'shift_id' => $shift->id,
                    'worker_id' => $application->worker_id,
                    'shift_date' => $date,
                ],
                'is_read' => false,
                'created_at' => now(),
            ]);

            $detected++;
        }

        return ['detected' => $detected];
    }

    /**
     * @return array{check_in: int, check_out: int, late: int}
     */
    public function sendReminders(): array
    {
        $applications = ShiftApplication::query()
            ->with(['shift', 'worker.profile'])
            ->whereIn('status', ['approved', 'accepted', 'confirmed'])
            ->whereHas('shift', fn ($q) => $q->whereDate('shift_date', now()->toDateString()))
            ->get();

        $checkIn = 0;
        $checkOut = 0;
        $late = 0;

        foreach ($applications as $application) {
            $shift = $application->shift;
            if (! $shift) {
                continue;
            }

            $start = $this->shiftStart($shift);
            $end = $this->shiftEnd($shift);
            if ($start === null || $end === null) {
                continue;
            }

            $minutesUntilStart = (int) round(($start->getTimestamp() - time()) / 60);
            $minutesUntilEnd = (int) round(($end->getTimestamp() - time()) / 60);

            $attendance = Attendance::query()->where('shift_application_id', $application->id)->first();
            $hasCheckedIn = (bool) $attendance?->check_in_time;
            $hasCheckedOut = (bool) $attendance?->check_out_time;
            $profile = $application->worker?->profile;

            if (! $hasCheckedIn && $minutesUntilStart > 0 && $minutesUntilStart <= 15) {
                if ($this->notifyOnce($application->worker_id, 'check_in_reminder', $shift->id, minutes: 30)) {
                    $this->notifications->notify(
                        $application->worker_id,
                        'check_in_reminder',
                        'Check-In Reminder',
                        'Your shift "'.$shift->title.'" starts in '.$minutesUntilStart.' minutes. Don\'t forget to check in!',
                        ['shift_id' => $shift->id, 'application_id' => $application->id],
                    );
                    $this->sms(
                        $profile,
                        'Hi '.($profile?->first_name ?: 'there').'! Your shift "'.$shift->title.'" starts in '.$minutesUntilStart.' minutes at '.$shift->location_address.'. Open the app to check in now.',
                    );
                    $checkIn++;
                }
            }

            if ($hasCheckedIn && ! $hasCheckedOut && $minutesUntilEnd > 0 && $minutesUntilEnd <= 10) {
                if ($this->notifyOnce($application->worker_id, 'check_out_reminder', $shift->id, minutes: 30)) {
                    $this->notifications->notify(
                        $application->worker_id,
                        'check_out_reminder',
                        'Check-Out Reminder',
                        'Your shift "'.$shift->title.'" ends in '.$minutesUntilEnd.' minutes. Don\'t forget to check out!',
                        ['shift_id' => $shift->id, 'application_id' => $application->id],
                    );
                    $this->sms(
                        $profile,
                        'Hi '.($profile?->first_name ?: 'there').'! Your shift "'.$shift->title.'" ends in '.$minutesUntilEnd.' minutes. Don\'t forget to check out in the app!',
                    );
                    $checkOut++;
                }
            }

            if (! $hasCheckedIn && $minutesUntilStart < 0 && $minutesUntilStart >= -30) {
                $minutesLate = abs($minutesUntilStart);
                if ($this->notifyOnce($application->worker_id, 'late_check_in_reminder', $shift->id, minutes: 24 * 60)) {
                    $this->notifications->notify(
                        $application->worker_id,
                        'late_check_in_reminder',
                        'Late Check-In Alert',
                        'Your shift "'.$shift->title.'" started '.$minutesLate.' minutes ago! Please check in immediately.',
                        ['shift_id' => $shift->id, 'application_id' => $application->id],
                    );
                    $this->sms(
                        $profile,
                        ($profile?->first_name ?: 'Hi').'! Your shift "'.$shift->title.'" started '.$minutesLate.' minutes ago. Please check in NOW to avoid being marked as a no-show.',
                    );
                    $late++;
                }
            }
        }

        return ['check_in' => $checkIn, 'check_out' => $checkOut, 'late' => $late];
    }

    /**
     * @return array{progressed: int}
     */
    public function progressBroadcasts(): array
    {
        $broadcasts = ShiftBroadcast::query()
            ->with('shift')
            ->where('status', 'active')
            ->where('auto_progress', true)
            ->where('current_wave', '<', 3)
            ->get();

        $progressed = 0;

        foreach ($broadcasts as $broadcast) {
            $shift = $broadcast->shift;
            if (! $shift || in_array($shift->status, ['filled', 'completed', 'cancelled'], true)) {
                continue;
            }

            if ($shift->spots_filled >= $shift->spots_available) {
                continue;
            }

            $wave = (int) $broadcast->current_wave;
            $sentAt = $broadcast->{'wave'.$wave.'_sent_at'} ?? null;
            if (! $sentAt) {
                continue;
            }

            $interval = max(1, (int) ($broadcast->wave_interval_hours ?: 4));
            if (Carbon::parse($sentAt)->addHours($interval)->isFuture()) {
                continue;
            }

            try {
                $this->broadcasts->start($shift, $wave + 1, true);
                $progressed++;
            } catch (\Throwable $e) {
                Log::warning('Broadcast auto-progress failed', [
                    'shift_id' => $shift->id,
                    'message' => $e->getMessage(),
                ]);
            }
        }

        return ['progressed' => $progressed];
    }

    private function shiftStart(Shift $shift): ?Carbon
    {
        $date = $shift->shift_date?->toDateString();
        $time = (string) $shift->start_time;
        if ($date === '' || $time === '') {
            return null;
        }

        return Carbon::parse($date.' '.$time);
    }

    private function shiftEnd(Shift $shift): ?Carbon
    {
        $start = $this->shiftStart($shift);
        if ($start === null) {
            return null;
        }

        $end = Carbon::parse($shift->shift_date?->toDateString().' '.$shift->end_time);
        if ($end->lessThanOrEqualTo($start)) {
            $end->addDay();
        }

        return $end;
    }

    private function notifyOnce(string $userId, string $type, string $shiftId, int $minutes): bool
    {
        $exists = Notification::query()
            ->where('user_id', $userId)
            ->where('type', $type)
            ->where('created_at', '>=', now()->subMinutes($minutes))
            ->get()
            ->contains(fn (Notification $row) => (string) data_get($row->data, 'shift_id') === $shiftId);

        return ! $exists;
    }

    private function sms(?Profile $profile, string $body): void
    {
        $phone = (string) ($profile?->phone ?? '');
        if ($phone === '' || ! $this->twilio->configured()) {
            return;
        }

        $this->twilio->send($phone, $body);
    }
}
