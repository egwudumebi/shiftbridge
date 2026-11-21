<?php

declare(strict_types=1);

namespace App\Modules\Payments\Services;

use App\Models\User;
use App\Modules\Core\Models\PlatformSetting;
use App\Modules\Messaging\Services\NotificationService;
use App\Modules\Payments\Models\Payment;
use App\Modules\Payments\Models\PaymentDispute;
use App\Modules\Payments\Models\PaymentEscrowHold;
use App\Modules\Payments\Models\WorkerStripeAccount;
use App\Modules\Referrals\Models\Commission;
use App\Modules\Referrals\Models\Referral;
use App\Modules\Shifts\Models\Attendance;
use App\Modules\Shifts\Models\Shift;
use App\Modules\Shifts\Models\ShiftApplication;
use App\Modules\Workers\Models\WorkerScore;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use RuntimeException;
use Stripe\Checkout\Session;
use Stripe\Event;
use Stripe\Exception\ApiErrorException;

final class PaymentService
{
    public function __construct(
        private readonly NotificationService $notifications,
        private readonly StripeGateway $stripe,
    ) {
    }

    public function platformFeePercent(): float
    {
        $row = PlatformSetting::query()->where('key', 'platform_fee_percent')->first();
        $value = $row?->value;

        return is_numeric($value) ? (float) $value : 10.0;
    }

    public function estimatedHours(Shift $shift): float
    {
        $start = strtotime('2000-01-01 '.$shift->start_time);
        $end = strtotime('2000-01-01 '.$shift->end_time);
        $hours = ($end - $start) / 3600;
        if ($hours < 0) {
            $hours += 24;
        }

        return max(0.25, round($hours, 2));
    }

    public function hoursFromAttendance(string $shiftId, string $workerId): ?float
    {
        $attendance = Attendance::query()
            ->where('shift_id', $shiftId)
            ->where('worker_id', $workerId)
            ->whereNotNull('check_in_time')
            ->orderByDesc('check_in_time')
            ->first();

        if (! $attendance?->check_in_time) {
            return null;
        }

        $out = $attendance->check_out_time ?? now();
        $hours = $attendance->check_in_time->diffInMinutes($out) / 60;

        if ($hours <= 0 || $hours > 24) {
            return null;
        }

        return round($hours, 2);
    }

    /**
     * @return array{payment: Payment, url: ?string, held: bool}
     */
    public function collectEscrow(string $employerId, string $shiftId, string $workerId, string $applicationId): array
    {
        $shift = Shift::query()->findOrFail($shiftId);

        if ($shift->employer_id !== $employerId) {
            throw new RuntimeException('You do not own this shift.');
        }

        $application = ShiftApplication::query()->findOrFail($applicationId);
        if ($application->shift_id !== $shiftId || $application->worker_id !== $workerId) {
            throw new RuntimeException('Application does not match this shift and worker.');
        }

        $hours = $this->estimatedHours($shift);
        $amounts = $this->quote($shift, $hours);

        $payment = Payment::query()
            ->where('shift_id', $shiftId)
            ->where('worker_id', $workerId)
            ->first();

        if ($payment && in_array((string) $payment->status, ['paid', 'transferred'], true)
            && in_array((string) $payment->escrow_status, ['held', 'released'], true)) {
            throw new RuntimeException('Escrow has already been collected for this worker.');
        }

        if (! $this->stripe->enabled()) {
            return DB::transaction(function () use ($payment, $shift, $employerId, $workerId, $application, $hours, $amounts) {
                $payment = $this->upsertLocalEscrow($payment, $shift, $employerId, $workerId, $hours, $amounts, held: true);
                $this->approveApplication($application, $shift, $payment);
                $this->upsertEscrowHold($payment, $amounts, 'held');

                return ['payment' => $payment->fresh(), 'url' => null, 'held' => true];
            });
        }

        $employer = User::query()->findOrFail($employerId);

        $payment = $this->upsertPendingPayment($payment, $shift, $employerId, $workerId, $hours, $amounts, escrow: true);
        $this->upsertEscrowHold($payment, $amounts, 'pending');

        $session = $this->createCheckoutSession(
            $employer,
            $shift,
            $payment,
            $amounts,
            type: 'escrow',
            applicationId: $applicationId,
            successPath: '/employer/shifts/'.$shift->id.'?escrow=success&session_id={CHECKOUT_SESSION_ID}',
            cancelPath: '/employer/applications?escrow=cancelled',
            name: 'Escrow: '.$shift->title,
            description: 'Shift on '.$shift->shift_date?->toDateString().' - Est. '.number_format($hours, 1).' hours @ $'.$shift->hourly_rate.'/hr (includes platform fee)',
        );

        $payment->stripe_checkout_session_id = $session->id;
        $payment->stripe_payment_intent_id = is_string($session->payment_intent) ? $session->payment_intent : $payment->stripe_payment_intent_id;
        $payment->save();

        $shift->stripe_checkout_session_id = $session->id;
        $shift->save();

        return ['payment' => $payment->fresh(), 'url' => $session->url, 'held' => false];
    }

    /**
     * @return array{payment: Payment, url: ?string}
     */
    public function payCompletedShift(string $employerId, string $shiftId, string $workerId): array
    {
        $shift = Shift::query()->findOrFail($shiftId);
        if ($shift->employer_id !== $employerId) {
            throw new RuntimeException('You do not own this shift.');
        }

        $hours = $this->hoursFromAttendance($shiftId, $workerId);
        if ($hours === null) {
            $attendance = Attendance::query()
                ->where('shift_id', $shiftId)
                ->where('worker_id', $workerId)
                ->first();
            if (! $attendance?->check_in_time || ! $attendance->check_out_time) {
                throw new RuntimeException('Worker must check in and out before payment.');
            }
            $hours = $this->hoursFromAttendance($shiftId, $workerId) ?? $this->estimatedHours($shift);
        }

        $amounts = $this->quote($shift, $hours);

        $payment = Payment::query()->firstOrNew([
            'shift_id' => $shiftId,
            'worker_id' => $workerId,
        ]);

        if ($payment->exists && in_array((string) $payment->status, ['paid', 'transferred'], true)
            && (string) $payment->escrow_status !== 'pending') {
            throw new RuntimeException('This shift has already been paid.');
        }

        if (! $this->stripe->enabled()) {
            $payment = DB::transaction(function () use ($payment, $employerId, $shift, $hours, $amounts) {
                $payment->fill([
                    'employer_id' => $employerId,
                    'amount' => $amounts['total'] / 100,
                    'platform_fee' => $amounts['fee'] / 100,
                    'worker_payout' => $amounts['payout'] / 100,
                    'actual_hours' => $hours,
                    'status' => 'paid',
                    'escrow_status' => $payment->escrow_status ?: 'held',
                    'escrow_held_at' => $payment->escrow_held_at ?: now(),
                    'escrow_amount' => $amounts['total'] / 100,
                    'release_eligible_at' => $payment->release_eligible_at ?: now()->addDay(),
                    'paid_at' => now(),
                ]);
                $payment->save();

                $shift->payment_status = 'paid';
                $shift->save();

                $this->maybeCreateCommission((string) $payment->worker_id, $shift, $amounts['payout'] / 100, $payment);

                $this->notifications->notify(
                    (string) $payment->worker_id,
                    'payment',
                    'Payment received',
                    'Payment for "'.$shift->title.'" is in escrow and will release after review.',
                    ['shiftId' => $shift->id, 'paymentId' => $payment->id],
                );

                return $payment;
            });

            return ['payment' => $payment, 'url' => null];
        }

        $employer = User::query()->findOrFail($employerId);
        $payment->fill([
            'employer_id' => $employerId,
            'amount' => $amounts['total'] / 100,
            'platform_fee' => $amounts['fee'] / 100,
            'worker_payout' => $amounts['payout'] / 100,
            'actual_hours' => $hours,
            'status' => 'pending',
            'escrow_status' => $payment->escrow_status ?: 'pending',
            'escrow_amount' => $amounts['total'] / 100,
        ]);
        $payment->save();

        $session = $this->createCheckoutSession(
            $employer,
            $shift,
            $payment,
            $amounts,
            type: 'shift_payment',
            applicationId: null,
            successPath: '/employer/payments?success=true&shift='.$shift->id.'&session_id={CHECKOUT_SESSION_ID}',
            cancelPath: '/employer/payments?canceled=true',
            name: 'Payment for '.$shift->title,
            description: 'Shift on '.$shift->shift_date?->toDateString().' - '.number_format($hours, 2).' hours @ $'.$shift->hourly_rate.'/hr (includes platform fee)',
        );

        $payment->stripe_checkout_session_id = $session->id;
        $payment->stripe_payment_intent_id = is_string($session->payment_intent) ? $session->payment_intent : $payment->stripe_payment_intent_id;
        $payment->save();

        $shift->stripe_checkout_session_id = $session->id;
        $shift->save();

        return ['payment' => $payment->fresh(), 'url' => $session->url];
    }

    public function confirmCheckout(string $sessionId, string $employerId): Payment
    {
        if (! $this->stripe->enabled()) {
            throw new RuntimeException('Stripe is not configured.');
        }

        try {
            $session = $this->stripe->retrieveCheckoutSession($sessionId);
        } catch (ApiErrorException $e) {
            throw new RuntimeException('Could not verify the checkout session.');
        }

        $metaEmployer = (string) ($session->metadata['employerId'] ?? '');
        if ($metaEmployer !== '' && $metaEmployer !== $employerId) {
            throw new RuntimeException('This checkout session does not belong to you.');
        }

        if ($session->payment_status !== 'paid') {
            throw new RuntimeException('Payment has not completed yet.');
        }

        return $this->fulfillCheckoutSession($session);
    }

    public function handleStripeEvent(Event $event): void
    {
        switch ($event->type) {
            case 'checkout.session.completed':
                /** @var Session $session */
                $session = $event->data->object;
                if ($session->payment_status === 'paid') {
                    $this->fulfillCheckoutSession($session);
                }
                break;

            case 'checkout.session.expired':
                /** @var Session $session */
                $session = $event->data->object;
                $this->expirePendingCheckout($session);
                break;

            case 'payment_intent.payment_failed':
                $intent = $event->data->object;
                $intentId = is_object($intent) ? (string) ($intent->id ?? '') : '';
                if ($intentId !== '') {
                    Payment::query()
                        ->where('stripe_payment_intent_id', $intentId)
                        ->where('status', 'pending')
                        ->update(['status' => 'failed']);
                }
                break;

            case 'transfer.created':
                $transfer = $event->data->object;
                $paymentId = is_object($transfer) ? (string) ($transfer->metadata['paymentId'] ?? '') : '';
                $transferId = is_object($transfer) ? (string) ($transfer->id ?? '') : '';
                if ($paymentId !== '' && $transferId !== '') {
                    Payment::query()->where('id', $paymentId)->update([
                        'status' => 'transferred',
                        'stripe_transfer_id' => $transferId,
                        'payout_at' => now(),
                    ]);
                }
                break;

            case 'account.updated':
                $account = $event->data->object;
                $accountId = is_object($account) ? (string) ($account->id ?? '') : '';
                if ($accountId !== '') {
                    $this->syncConnectAccount($accountId);
                }
                break;
        }
    }

    public function releaseEscrow(Payment $payment, bool $force = false): Payment
    {
        if ((string) $payment->escrow_status !== 'held') {
            throw new RuntimeException("Cannot release escrow: current status is '{$payment->escrow_status}'.");
        }

        if (! $force && $payment->release_eligible_at && now()->lt($payment->release_eligible_at)) {
            $hours = max(0, ($payment->release_eligible_at->getTimestamp() - time()) / 3600);
            throw new RuntimeException('24-hour hold not complete. Release eligible in '.number_format($hours, 1).' hours.');
        }

        $openDisputes = PaymentDispute::query()
            ->where('payment_id', $payment->id)
            ->whereIn('status', ['open', 'under_review'])
            ->exists();

        if ($openDisputes) {
            throw new RuntimeException('Cannot release escrow: an active dispute exists.');
        }

        if ($this->stripe->enabled()) {
            $this->transferToWorker($payment);
        }

        $payment->escrow_status = 'released';
        $payment->escrow_released_at = now();
        $payment->status = 'transferred';
        $payment->payout_at = now();
        $payment->save();

        PaymentEscrowHold::query()->where('payment_id', $payment->id)->update([
            'status' => 'released',
            'released_at' => now(),
            'stripe_transfer_id' => $payment->stripe_transfer_id,
        ]);

        $this->notifications->notify(
            $payment->worker_id,
            'payment',
            'Payout released',
            'Escrow for your shift has been released.',
            ['paymentId' => $payment->id],
        );

        return $payment;
    }

    public function completeShift(string $employerId, string $shiftId): Shift
    {
        return DB::transaction(function () use ($employerId, $shiftId) {
            $shift = Shift::query()->findOrFail($shiftId);
            if ($shift->employer_id !== $employerId) {
                throw new RuntimeException('You do not own this shift.');
            }

            $shift->status = 'completed';
            $shift->save();

            $records = Attendance::query()
                ->where('shift_id', $shiftId)
                ->whereNotNull('check_in_time')
                ->get();

            foreach ($records as $attendance) {
                if (! $attendance->check_out_time) {
                    $attendance->check_out_time = now();
                    $attendance->status = 'completed';
                    $attendance->save();
                }

                if ($attendance->shift_application_id) {
                    ShiftApplication::query()
                        ->where('id', $attendance->shift_application_id)
                        ->update(['status' => 'completed']);
                }

                $score = WorkerScore::query()->firstOrCreate(
                    ['worker_id' => $attendance->worker_id],
                    ['completed_shifts' => 0, 'late_checkins' => 0, 'no_shows' => 0, 'reliability_score' => 100],
                );
                $score->completed_shifts = (int) $score->completed_shifts + 1;
                $score->last_calculated_at = now();
                $score->save();
            }

            $workers = ShiftApplication::query()
                ->where('shift_id', $shiftId)
                ->whereIn('status', ['approved', 'completed'])
                ->get();

            foreach ($workers as $application) {
                $this->notifications->notify(
                    $application->worker_id,
                    'shift_completed',
                    'Shift Completed',
                    'The shift "'.$shift->title.'" has been marked as completed by the employer.',
                    ['shiftId' => $shift->id],
                );
            }

            return $shift;
        });
    }

    public function connectStatus(string $userId): array
    {
        $account = WorkerStripeAccount::query()->where('user_id', $userId)->first();

        if ($account && $this->isRealConnectId((string) $account->stripe_account_id)) {
            $this->syncConnectAccount((string) $account->stripe_account_id);
            $account->refresh();
        }

        return [
            'hasAccount' => (bool) $account,
            'accountId' => $account?->stripe_account_id,
            'onboardingComplete' => (bool) ($account?->onboarding_complete),
            'payoutsEnabled' => (bool) ($account?->payouts_enabled),
            'detailsSubmitted' => (bool) ($account?->details_submitted),
        ];
    }

    public function createConnectAccount(string $userId): array
    {
        $account = WorkerStripeAccount::query()->firstOrCreate(
            ['user_id' => $userId],
            [
                'stripe_account_id' => $this->stripe->enabled() ? 'pending' : 'acct_local_'.$userId,
                'details_submitted' => ! $this->stripe->enabled(),
                'onboarding_complete' => ! $this->stripe->enabled(),
                'payouts_enabled' => ! $this->stripe->enabled(),
            ],
        );

        if ($this->stripe->enabled()) {
            try {
                if (! $this->isRealConnectId((string) $account->stripe_account_id)) {
                    $created = $this->stripe->client()->accounts->create([
                        'type' => 'express',
                        'metadata' => ['user_id' => $userId],
                    ]);
                    $account->stripe_account_id = $created->id;
                    $account->details_submitted = false;
                    $account->onboarding_complete = false;
                    $account->payouts_enabled = false;
                    $account->save();
                }

                $link = $this->stripe->client()->accountLinks->create([
                    'account' => $account->stripe_account_id,
                    'refresh_url' => $this->stripe->origin().'/worker/payments?refresh=true',
                    'return_url' => $this->stripe->origin().'/worker/payments?success=true',
                    'type' => 'account_onboarding',
                ]);

                return ['url' => $link->url, 'accountId' => $account->stripe_account_id];
            } catch (ApiErrorException $e) {
                throw new RuntimeException($e->getMessage());
            }
        }

        return ['url' => null, 'accountId' => $account->stripe_account_id, 'onboarded' => true];
    }

    /**
     * @param  array{gross: int, fee: int, payout: int, total: int}  $amounts
     */
    private function createCheckoutSession(
        User $employer,
        Shift $shift,
        Payment $payment,
        array $amounts,
        string $type,
        ?string $applicationId,
        string $successPath,
        string $cancelPath,
        string $name,
        string $description,
    ): Session {
        $email = (string) $employer->email;
        $customerId = null;

        try {
            $customers = $this->stripe->client()->customers->all(['email' => $email, 'limit' => 1]);
            if (($customers->data[0]->id ?? null) !== null) {
                $customerId = $customers->data[0]->id;
            }
        } catch (ApiErrorException $e) {
            Log::warning('Stripe customer lookup failed', ['message' => $e->getMessage()]);
        }

        $metadata = [
            'type' => $type,
            'shiftId' => (string) $shift->id,
            'workerId' => (string) $payment->worker_id,
            'employerId' => (string) $employer->id,
            'paymentId' => (string) $payment->id,
            'estimatedAmountCents' => (string) $amounts['gross'],
            'platformFeeCents' => (string) $amounts['fee'],
            'workerPayoutCents' => (string) $amounts['payout'],
            'workerPayout' => (string) $amounts['payout'],
            'platformFee' => (string) $amounts['fee'],
        ];

        if ($applicationId) {
            $metadata['applicationId'] = $applicationId;
        }

        try {
            $params = [
                'line_items' => [[
                    'price_data' => [
                        'currency' => 'usd',
                        'product_data' => [
                            'name' => $name,
                            'description' => $description,
                        ],
                        'unit_amount' => $amounts['total'],
                    ],
                    'quantity' => 1,
                ]],
                'mode' => 'payment',
                'success_url' => $this->stripe->origin().$successPath,
                'cancel_url' => $this->stripe->origin().$cancelPath,
                'metadata' => $metadata,
                'payment_intent_data' => [
                    'capture_method' => 'automatic',
                    'metadata' => $metadata,
                ],
            ];

            if ($customerId) {
                $params['customer'] = $customerId;
            } elseif ($email !== '') {
                $params['customer_email'] = $email;
            }

            return $this->stripe->client()->checkout->sessions->create($params);
        } catch (ApiErrorException $e) {
            throw new RuntimeException($e->getMessage());
        }
    }

    private function fulfillCheckoutSession(Session $session): Payment
    {
        return DB::transaction(function () use ($session) {
            $metadata = [];
            if (is_object($session->metadata) && method_exists($session->metadata, 'toArray')) {
                $metadata = $session->metadata->toArray();
            } elseif (is_array($session->metadata)) {
                $metadata = $session->metadata;
            }
            $paymentId = (string) ($metadata['paymentId'] ?? '');
            $shiftId = (string) ($metadata['shiftId'] ?? '');
            $workerId = (string) ($metadata['workerId'] ?? '');
            $employerId = (string) ($metadata['employerId'] ?? '');
            $type = (string) ($metadata['type'] ?? 'shift_payment');
            $applicationId = (string) ($metadata['applicationId'] ?? '');
            $intentId = is_string($session->payment_intent) ? $session->payment_intent : null;

            $payment = $paymentId !== ''
                ? Payment::query()->where('id', $paymentId)->lockForUpdate()->first()
                : null;

            if (! $payment && $session->id) {
                $payment = Payment::query()
                    ->where('stripe_checkout_session_id', $session->id)
                    ->lockForUpdate()
                    ->first();
            }

            if (! $payment && $shiftId !== '' && $workerId !== '') {
                $payment = Payment::query()
                    ->where('shift_id', $shiftId)
                    ->where('worker_id', $workerId)
                    ->lockForUpdate()
                    ->first();
            }

            if (! $payment) {
                throw new RuntimeException('Payment record not found for checkout session.');
            }

            if (in_array((string) $payment->status, ['paid', 'transferred'], true)
                && in_array((string) $payment->escrow_status, ['held', 'released'], true)) {
                return $payment;
            }

            $shift = Shift::query()->find($payment->shift_id);
            $releaseAt = now()->addDay();

            $payment->status = 'paid';
            $payment->paid_at = now();
            $payment->stripe_checkout_session_id = $session->id;
            if ($intentId) {
                $payment->stripe_payment_intent_id = $intentId;
            }

            if ($type === 'escrow') {
                $payment->escrow_status = 'held';
                $payment->escrow_held_at = now();
                $payment->release_eligible_at = $payment->release_eligible_at ?: $releaseAt;
                $payment->save();

                $this->upsertEscrowHold($payment, [
                    'gross' => (int) ($metadata['estimatedAmountCents'] ?? 0),
                    'fee' => (int) ($metadata['platformFeeCents'] ?? 0),
                    'payout' => (int) ($metadata['workerPayoutCents'] ?? 0),
                    'total' => (int) round(((float) $payment->amount) * 100),
                ], 'held', $intentId);

                if ($applicationId !== '') {
                    $application = ShiftApplication::query()->find($applicationId);
                    if ($application && $shift) {
                        $this->approveApplication($application, $shift, $payment, alreadyNotified: true);
                    }
                }

                $payout = number_format((float) $payment->worker_payout, 2);
                $this->notifications->notify(
                    $payment->worker_id,
                    'shift',
                    'Application Approved!',
                    'Your application has been approved and payment is secured in escrow. You\'ll receive $'.$payout.' after completing the shift.',
                    ['shiftId' => $payment->shift_id, 'applicationId' => $applicationId, 'amount' => $payment->worker_payout],
                );
                $this->notifications->notify(
                    $payment->employer_id,
                    'payment',
                    'Escrow Payment Secured',
                    'Payment secured for the shift. The worker has been approved and notified.',
                    ['shiftId' => $payment->shift_id, 'applicationId' => $applicationId],
                );
            } else {
                $payment->escrow_status = $payment->escrow_status ?: 'held';
                $payment->escrow_held_at = $payment->escrow_held_at ?: now();
                $payment->release_eligible_at = $payment->release_eligible_at ?: $releaseAt;
                $payment->save();

                if ($shift) {
                    $shift->payment_status = 'paid';
                    $shift->save();
                    $this->maybeCreateCommission($payment->worker_id, $shift, (float) $payment->worker_payout, $payment);
                }

                $this->notifications->notify(
                    $payment->worker_id,
                    'payment',
                    'Payment Received!',
                    'Your employer has paid for the shift. Payout of $'.number_format((float) $payment->worker_payout, 2).' will be processed shortly.',
                    ['shiftId' => $payment->shift_id, 'amount' => $payment->worker_payout],
                );
                $this->notifications->notify(
                    $payment->employer_id,
                    'payment',
                    'Payment Successful',
                    'Your payment for the shift has been processed successfully.',
                    ['shiftId' => $payment->shift_id],
                );
            }

            unset($employerId);

            return $payment->fresh();
        });
    }

    private function expirePendingCheckout(Session $session): void
    {
        if (! $session->id) {
            return;
        }

        Payment::query()
            ->where('stripe_checkout_session_id', $session->id)
            ->where('status', 'pending')
            ->delete();
    }

    /**
     * @param  array{gross: int, fee: int, payout: int, total: int}  $amounts
     */
    private function transferToWorker(Payment $payment): void
    {
        if ($payment->stripe_transfer_id) {
            return;
        }

        $account = WorkerStripeAccount::query()->where('user_id', $payment->worker_id)->first();
        if (! $account || ! $this->isRealConnectId((string) $account->stripe_account_id)) {
            throw new RuntimeException('Worker does not have a Stripe Connect account set up.');
        }

        $this->syncConnectAccount((string) $account->stripe_account_id);
        $account->refresh();

        if (! $account->payouts_enabled) {
            throw new RuntimeException("Worker's Stripe account is not enabled for payouts.");
        }

        $hours = (float) ($payment->actual_hours ?: $payment->estimated_hours ?: 1);
        $estimated = (float) ($payment->estimated_hours ?: $hours);
        $payoutDollars = $payment->actual_hours && $estimated > 0
            ? ((float) $payment->actual_hours) * ((float) $payment->worker_payout) / $estimated
            : (float) $payment->worker_payout;
        $payoutCents = (int) round($payoutDollars * 100);

        try {
            $transfer = $this->stripe->client()->transfers->create([
                'amount' => $payoutCents,
                'currency' => 'usd',
                'destination' => $account->stripe_account_id,
                'transfer_group' => 'shift_'.$payment->shift_id,
                'metadata' => [
                    'paymentId' => (string) $payment->id,
                    'shiftId' => (string) $payment->shift_id,
                    'workerId' => (string) $payment->worker_id,
                ],
            ]);
        } catch (ApiErrorException $e) {
            throw new RuntimeException($e->getMessage());
        }

        $payment->stripe_transfer_id = $transfer->id;
    }

    private function syncConnectAccount(string $accountId): void
    {
        if (! $this->stripe->enabled() || ! $this->isRealConnectId($accountId)) {
            return;
        }

        try {
            $remote = $this->stripe->client()->accounts->retrieve($accountId);
        } catch (ApiErrorException $e) {
            Log::warning('Stripe Connect account sync failed', ['message' => $e->getMessage()]);

            return;
        }

        $row = WorkerStripeAccount::query()->where('stripe_account_id', $accountId)->first();
        if (! $row) {
            $userId = (string) ($remote->metadata['user_id'] ?? '');
            if ($userId === '') {
                return;
            }
            $row = WorkerStripeAccount::query()->firstOrNew(['user_id' => $userId]);
            $row->stripe_account_id = $accountId;
        }

        $row->details_submitted = (bool) $remote->details_submitted;
        $row->payouts_enabled = (bool) $remote->payouts_enabled;
        $row->onboarding_complete = $row->details_submitted && $row->payouts_enabled;
        $row->save();
    }

    private function isRealConnectId(string $id): bool
    {
        return str_starts_with($id, 'acct_') && ! str_starts_with($id, 'acct_local_');
    }

    /**
     * @return array{gross: int, fee: int, payout: int, total: int}
     */
    private function quote(Shift $shift, float $hours): array
    {
        $hourlyRateCents = (int) round((float) $shift->hourly_rate * 100);
        $gross = (int) round($hourlyRateCents * $hours);
        $fee = (int) round($gross * ($this->platformFeePercent() / 100));

        return [
            'gross' => $gross,
            'fee' => $fee,
            'payout' => $gross,
            'total' => $gross + $fee,
        ];
    }

    /**
     * @param  array{gross: int, fee: int, payout: int, total: int}  $amounts
     */
    private function upsertPendingPayment(
        ?Payment $payment,
        Shift $shift,
        string $employerId,
        string $workerId,
        float $hours,
        array $amounts,
        bool $escrow,
    ): Payment {
        if (! $payment) {
            $payment = new Payment;
        }

        $payment->fill([
            'shift_id' => $shift->id,
            'employer_id' => $employerId,
            'worker_id' => $workerId,
            'amount' => $amounts['total'] / 100,
            'platform_fee' => $amounts['fee'] / 100,
            'worker_payout' => $amounts['payout'] / 100,
            'estimated_hours' => $escrow ? $hours : $payment->estimated_hours,
            'actual_hours' => $escrow ? $payment->actual_hours : $hours,
            'status' => 'pending',
            'escrow_amount' => $amounts['total'] / 100,
            'escrow_status' => 'pending',
        ]);
        $payment->save();

        return $payment;
    }

    /**
     * @param  array{gross: int, fee: int, payout: int, total: int}  $amounts
     */
    private function upsertLocalEscrow(
        ?Payment $payment,
        Shift $shift,
        string $employerId,
        string $workerId,
        float $hours,
        array $amounts,
        bool $held,
    ): Payment {
        if (! $payment) {
            $payment = new Payment;
        }

        $payment->fill([
            'shift_id' => $shift->id,
            'employer_id' => $employerId,
            'worker_id' => $workerId,
            'amount' => $amounts['total'] / 100,
            'platform_fee' => $amounts['fee'] / 100,
            'worker_payout' => $amounts['payout'] / 100,
            'estimated_hours' => $hours,
            'status' => 'paid',
            'escrow_amount' => $amounts['total'] / 100,
            'escrow_status' => $held ? 'held' : 'pending',
            'escrow_held_at' => $held ? now() : null,
            'release_eligible_at' => $held ? now()->addDay() : null,
            'paid_at' => now(),
        ]);
        $payment->save();

        return $payment;
    }

    /**
     * @param  array{gross: int, fee: int, payout: int, total: int}  $amounts
     */
    private function upsertEscrowHold(Payment $payment, array $amounts, string $status, ?string $intentId = null): void
    {
        $hold = PaymentEscrowHold::query()->firstOrNew([
            'payment_id' => $payment->id,
        ]);

        $hold->fill([
            'employer_id' => $payment->employer_id,
            'worker_id' => $payment->worker_id,
            'shift_id' => $payment->shift_id,
            'payment_id' => $payment->id,
            'estimated_amount_cents' => $amounts['gross'],
            'platform_fee_cents' => $amounts['fee'],
            'worker_payout_cents' => $amounts['payout'],
            'status' => $status,
            'hold_reason' => $status === 'pending'
                ? 'Worker approval - awaiting employer payment'
                : 'Worker approval - payment held in escrow',
            'held_at' => $status === 'held' ? now() : $hold->held_at,
            'release_eligible_at' => $status === 'held' ? ($payment->release_eligible_at ?: now()->addDay()) : $hold->release_eligible_at,
            'stripe_payment_intent_id' => $intentId ?: $payment->stripe_payment_intent_id,
            'stripe_charge_id' => $intentId ?: $hold->stripe_charge_id,
            'created_at' => $hold->created_at ?: now(),
        ]);
        $hold->save();
    }

    private function approveApplication(ShiftApplication $application, Shift $shift, Payment $payment, bool $alreadyNotified = false): void
    {
        if ($application->status === 'pending') {
            $application->status = 'approved';
            $application->save();
        }

        $shift->spots_filled = $shift->applications()->where('status', 'approved')->count();
        if ($shift->spots_filled >= $shift->spots_available) {
            $shift->status = 'filled';
        }
        $shift->save();

        $exists = Attendance::query()
            ->where('shift_id', $shift->id)
            ->where('worker_id', $application->worker_id)
            ->exists();

        if (! $exists) {
            Attendance::query()->create([
                'shift_application_id' => $application->id,
                'shift_id' => $shift->id,
                'worker_id' => $application->worker_id,
                'status' => 'pending',
            ]);
        }

        if (! $alreadyNotified) {
            $this->notifications->notify(
                $application->worker_id,
                'application_update',
                'Application Approved',
                'Your application for "'.$shift->title.'" was approved. Payment is held in escrow.',
                ['shiftId' => $shift->id, 'paymentId' => $payment->id],
            );
        }
    }

    private function maybeCreateCommission(string $workerId, Shift $shift, float $gross, Payment $payment): void
    {
        $referral = Referral::query()->where('referred_user_id', $workerId)->first();

        if (! $referral || Commission::query()->where('shift_id', $shift->id)->where('referrer_id', $referral->referrer_id)->exists()) {
            return;
        }

        $rateRow = PlatformSetting::query()->where('key', 'referral_commission_percent')->first();
        $share = is_numeric($rateRow?->value) ? (float) $rateRow->value : 50.0;
        $feePercent = $this->platformFeePercent();
        $platformFee = $gross * ($feePercent / 100);
        $commission = round($platformFee * ($share / 100), 2);

        if ($commission <= 0) {
            return;
        }

        Commission::query()->create([
            'referral_id' => $referral->id,
            'referrer_id' => $referral->referrer_id,
            'shift_id' => $shift->id,
            'shift_earnings' => $gross,
            'commission_rate' => $share / 100,
            'commission_amount' => $commission,
            'status' => 'pending',
            'created_at' => now(),
        ]);
        unset($payment);
    }
}
