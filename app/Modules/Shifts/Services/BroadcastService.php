<?php

declare(strict_types=1);

namespace App\Modules\Shifts\Services;

use App\Modules\Core\Models\Profile;
use App\Modules\Core\Models\UserRole;
use App\Modules\Messaging\Services\NotificationService;
use App\Modules\Messaging\Services\TwilioService;
use App\Modules\Shifts\Models\BroadcastNotification;
use App\Modules\Shifts\Models\Shift;
use App\Modules\Shifts\Models\ShiftApplication;
use App\Modules\Shifts\Models\ShiftBroadcast;
use App\Modules\Workers\Models\WorkerScore;
use Illuminate\Support\Facades\DB;
use RuntimeException;

final class BroadcastService
{
    public function __construct(
        private readonly NotificationService $notifications,
        private readonly TwilioService $twilio,
    ) {
    }

    public function forShift(string $shiftId): ?ShiftBroadcast
    {
        return ShiftBroadcast::query()->where('shift_id', $shiftId)->first();
    }

    public function start(Shift $shift, int $waveNumber = 1, bool $autoProgress = true): array
    {
        $result = DB::transaction(function () use ($shift, $waveNumber, $autoProgress) {
            $broadcast = ShiftBroadcast::query()->firstOrCreate(
                ['shift_id' => $shift->id],
                [
                    'status' => 'active',
                    'current_wave' => 1,
                    'auto_progress' => $autoProgress,
                    'wave_interval_hours' => 4,
                ],
            );

            if ($broadcast->status === 'cancelled' || $broadcast->status === 'completed') {
                $broadcast->status = 'active';
            }

            $broadcast->auto_progress = $autoProgress;
            $broadcast->save();

            return $this->sendWave($shift, $broadcast, $waveNumber);
        });

        if (($result['urgent_sms'] ?? false) === true) {
            $this->smsUrgentWave($shift, collect($result['sms_workers'] ?? []));
        }

        unset($result['urgent_sms'], $result['sms_workers']);

        return $result;
    }

    public function cancel(Shift $shift): ShiftBroadcast
    {
        $broadcast = ShiftBroadcast::query()->where('shift_id', $shift->id)->first();
        if (! $broadcast) {
            throw new RuntimeException('No broadcast exists for this shift.');
        }

        $broadcast->status = 'cancelled';
        $broadcast->save();

        return $broadcast;
    }

    public function updateSettings(Shift $shift, bool $autoProgress, ?int $intervalHours = null): ShiftBroadcast
    {
        $broadcast = ShiftBroadcast::query()->where('shift_id', $shift->id)->firstOrFail();
        $broadcast->auto_progress = $autoProgress;
        if ($intervalHours !== null) {
            $broadcast->wave_interval_hours = $intervalHours;
        }
        $broadcast->save();

        return $broadcast;
    }

    public function analytics(Shift $shift): array
    {
        $broadcast = $this->forShift((string) $shift->id);
        $rows = $broadcast
            ? BroadcastNotification::query()->where('broadcast_id', $broadcast->id)->get()
            : collect();

        $appliedIds = ShiftApplication::query()->where('shift_id', $shift->id)->pluck('worker_id');

        return [
            'broadcast' => $broadcast,
            'notified' => $rows->count(),
            'applied' => $appliedIds->count(),
            'by_wave' => [
                1 => $rows->where('wave_number', 1)->count(),
                2 => $rows->where('wave_number', 2)->count(),
                3 => $rows->where('wave_number', 3)->count(),
            ],
            'applied_from_broadcast' => $rows->whereIn('worker_id', $appliedIds)->count(),
        ];
    }

    private function sendWave(Shift $shift, ShiftBroadcast $broadcast, int $waveNumber): array
    {
        if ($waveNumber < 1 || $waveNumber > 3) {
            throw new RuntimeException('Wave must be between 1 and 3.');
        }

        $eligible = $this->eligibleWorkers($shift, $broadcast);
        $count = $eligible->count();
        $start = 0;
        $end = $count;
        $matchReason = 'All eligible workers';

        if ($waveNumber === 1) {
            $end = max(1, (int) ceil($count * 0.2));
            $matchReason = 'Top 20% match score';
        } elseif ($waveNumber === 2) {
            $start = (int) ceil($count * 0.2);
            $end = (int) ceil($count * 0.6);
            $matchReason = 'Expanded radius match';
        } else {
            $start = (int) ceil($count * 0.6);
        }

        $selected = $eligible->slice($start, max(0, $end - $start))->values();

        foreach ($selected as $worker) {
            BroadcastNotification::query()->create([
                'broadcast_id' => $broadcast->id,
                'worker_id' => $worker['worker_id'],
                'wave_number' => $waveNumber,
                'status' => 'sent',
                'notification_type' => 'in_app',
                'match_reason' => $matchReason,
                'worker_score' => $worker['score'],
                'notified_at' => now(),
                'created_at' => now(),
            ]);

            $this->notifications->notify(
                $worker['worker_id'],
                'shift_broadcast',
                $shift->is_urgent ? 'Urgent Shift Available!' : 'New Shift Available',
                $shift->title.' — $'.number_format((float) $shift->hourly_rate, 2).'/hr',
                ['shiftId' => $shift->id, 'wave' => $waveNumber, 'matchScore' => $worker['score']],
            );
        }

        $countField = 'wave'.$waveNumber.'_count';
        $sentField = 'wave'.$waveNumber.'_sent_at';
        $broadcast->{$countField} = $selected->count();
        $broadcast->{$sentField} = now();
        $broadcast->current_wave = $waveNumber;
        $broadcast->status = $waveNumber >= 3 ? 'completed' : 'active';
        $broadcast->save();

        return [
            'broadcast' => $broadcast->fresh(),
            'wave' => $waveNumber,
            'workersNotified' => $selected->count(),
            'status' => $broadcast->status,
            'urgent_sms' => (bool) $shift->is_urgent && $waveNumber === 1 && $this->twilio->configured(),
            'sms_workers' => $selected->take(10)->values()->all(),
        ];
    }

    private function eligibleWorkers(Shift $shift, ShiftBroadcast $broadcast)
    {
        $workerIds = UserRole::query()->where('role', 'worker')->pluck('user_id');
        $notified = BroadcastNotification::query()->where('broadcast_id', $broadcast->id)->pluck('worker_id');
        $applied = ShiftApplication::query()->where('shift_id', $shift->id)->pluck('worker_id');
        $skip = $notified->merge($applied)->unique();

        $profiles = Profile::query()->whereIn('user_id', $workerIds)->whereNotIn('user_id', $skip)->get();
        $scores = WorkerScore::query()->whereIn('worker_id', $profiles->pluck('user_id'))->get()->keyBy('worker_id');
        $required = $shift->required_skills ?? [];

        return $profiles->map(function (Profile $profile) use ($scores, $required) {
            $scoreRow = $scores->get($profile->user_id);
            $reliability = (float) ($scoreRow?->reliability_score ?? 100);
            $points = ($reliability / 100) * 40;

            $workerSkills = $profile->skills ?? [];
            if (count($required) > 0) {
                $matched = count(array_intersect($required, $workerSkills));
                $points += ($matched / count($required)) * 30;
            } else {
                $points += 30;
            }

            $avgRating = (float) ($scoreRow?->avg_rating ?? 4);
            $points += ($avgRating / 5) * 20;
            $completed = (int) ($scoreRow?->completed_shifts ?? 0);
            $points += min($completed / 10, 1) * 10;

            return [
                'worker_id' => (string) $profile->user_id,
                'score' => round($points, 2),
                'phone' => (string) ($profile->phone ?? ''),
            ];
        })->sortByDesc('score')->values();
    }

    private function smsUrgentWave(Shift $shift, $selected): void
    {
        $date = $shift->shift_date?->format('M j') ?: '';
        $body = 'URGENT: '.$shift->title.' needs workers! $'
            .number_format((float) $shift->hourly_rate, 2)
            .'/hr on '.$date.'. Apply now on ShiftBridge!';

        foreach ($selected->take(10) as $worker) {
            $phone = (string) ($worker['phone'] ?? '');
            if ($phone === '') {
                continue;
            }

            $this->twilio->send($phone, $body);
        }
    }
}
