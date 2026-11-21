<?php

declare(strict_types=1);

namespace App\Modules\Payments\Services;

use RuntimeException;
use Stripe\Checkout\Session;
use Stripe\Event;
use Stripe\Exception\SignatureVerificationException;
use Stripe\StripeClient;
use Stripe\Webhook;
use UnexpectedValueException;

final class StripeGateway
{
    public function enabled(): bool
    {
        return $this->secret() !== '';
    }

    public function secret(): string
    {
        return trim((string) config('services.stripe.secret', ''));
    }

    public function webhookSecret(): string
    {
        return trim((string) config('services.stripe.webhook_secret', ''));
    }

    public function webhookSecretLooksPlaceholder(): bool
    {
        $secret = $this->webhookSecret();

        return $secret === '' || str_contains($secret, '1234567890') || $secret === 'whsec_test';
    }

    public function client(): StripeClient
    {
        if (! $this->enabled()) {
            throw new RuntimeException('Stripe is not configured.');
        }

        return new StripeClient($this->secret());
    }

    public function origin(): string
    {
        return rtrim((string) (config('app.frontend_url') ?: config('app.url')), '/');
    }

    public function constructEvent(string $payload, string $signature): Event
    {
        $secret = $this->webhookSecret();

        if ($secret === '') {
            throw new RuntimeException('Stripe webhook secret is not configured.');
        }

        try {
            return Webhook::constructEvent($payload, $signature, $secret);
        } catch (UnexpectedValueException $e) {
            throw new RuntimeException('Invalid Stripe payload.', 0, $e);
        } catch (SignatureVerificationException $e) {
            throw new RuntimeException('Invalid Stripe signature.', 0, $e);
        }
    }

    public function retrieveCheckoutSession(string $sessionId): Session
    {
        return $this->client()->checkout->sessions->retrieve($sessionId);
    }
}
