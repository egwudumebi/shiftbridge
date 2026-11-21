<?php

declare(strict_types=1);

namespace App\Modules\Payments\Controllers;

use App\Modules\Core\Http\Responses\ApiResponse;
use App\Modules\Payments\Services\PaymentService;
use App\Modules\Payments\Services\StripeGateway;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use RuntimeException;
use Symfony\Component\HttpFoundation\Response;
use Throwable;

final class StripeWebhookController
{
    public function __construct(
        private readonly StripeGateway $stripe,
        private readonly PaymentService $payments,
    ) {
    }

    public function handle(Request $request): JsonResponse
    {
        if (! $this->stripe->enabled()) {
            return ApiResponse::error('STRIPE_NOT_CONFIGURED', 'Stripe is not configured.', 503);
        }

        if ($this->stripe->webhookSecret() === '') {
            return ApiResponse::error('WEBHOOK_SECRET_MISSING', 'Stripe webhook secret is not configured.', 500);
        }

        $signature = (string) $request->header('Stripe-Signature', '');
        if ($signature === '') {
            return ApiResponse::error('NO_SIGNATURE', 'No signature provided.', 400);
        }

        try {
            $event = $this->stripe->constructEvent($request->getContent(), $signature);
        } catch (RuntimeException $e) {
            Log::warning('Stripe webhook rejected', ['message' => $e->getMessage()]);

            return ApiResponse::error('WEBHOOK_INVALID', $e->getMessage(), 400);
        }

        try {
            $this->payments->handleStripeEvent($event);
        } catch (Throwable $e) {
            Log::error('Stripe webhook handler failed', [
                'type' => $event->type,
                'id' => $event->id,
                'message' => $e->getMessage(),
            ]);

            return ApiResponse::error('WEBHOOK_HANDLER_FAILED', $e->getMessage(), 500);
        }

        return response()->json(['received' => true], Response::HTTP_OK);
    }
}
