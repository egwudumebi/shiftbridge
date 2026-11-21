<?php

declare(strict_types=1);

namespace App\Modules\Core\Auth\Controllers;

use App\Modules\Core\Auth\Services\MfaService;
use App\Modules\Core\Http\Resources\UserResource;
use App\Modules\Core\Http\Responses\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use RuntimeException;

final class MfaController
{
    public function __construct(private readonly MfaService $mfa)
    {
    }

    public function challenge(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'challenge' => ['required', 'string'],
            'code' => ['nullable', 'string'],
            'backup_code' => ['nullable', 'string'],
        ]);

        if (empty($validated['code']) && empty($validated['backup_code'])) {
            return ApiResponse::error('VALIDATION_FAILED', 'Enter an authenticator or backup code.', 422);
        }

        try {
            $result = $this->mfa->completeLogin(
                $validated['challenge'],
                $validated['code'] ?? null,
                $validated['backup_code'] ?? null,
            );
        } catch (RuntimeException $e) {
            return ApiResponse::error('MFA_FAILED', $e->getMessage(), 422);
        }

        $user = $result['user']->load(['userRoles', 'profile']);

        return ApiResponse::success([
            'token' => $result['token'],
            'user' => new UserResource($user),
        ]);
    }

    public function status(Request $request): JsonResponse
    {
        return ApiResponse::success($this->mfa->status($request->user()));
    }

    public function enroll(Request $request): JsonResponse
    {
        try {
            return ApiResponse::success($this->mfa->startEnrollment($request->user()));
        } catch (RuntimeException $e) {
            return ApiResponse::error('MFA_FAILED', $e->getMessage(), 422);
        }
    }

    public function confirm(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'size:6'],
        ]);

        try {
            return ApiResponse::success($this->mfa->confirmEnrollment($request->user(), $validated['code']));
        } catch (RuntimeException $e) {
            return ApiResponse::error('MFA_FAILED', $e->getMessage(), 422);
        }
    }

    public function disable(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'password' => ['required', 'string'],
            'code' => ['nullable', 'string'],
        ]);

        try {
            $this->mfa->disable($request->user(), $validated['password'], $validated['code'] ?? null);
        } catch (RuntimeException $e) {
            return ApiResponse::error('MFA_FAILED', $e->getMessage(), 422);
        }

        return ApiResponse::success(['ok' => true]);
    }

    public function rotateBackupCodes(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'size:6'],
        ]);

        try {
            return ApiResponse::success($this->mfa->rotateBackupCodes($request->user(), $validated['code']));
        } catch (RuntimeException $e) {
            return ApiResponse::error('MFA_FAILED', $e->getMessage(), 422);
        }
    }

    public function requestReset(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email'],
        ]);

        $this->mfa->requestReset($validated['email'], $request->ip());

        return ApiResponse::success([
            'message' => 'If this email is registered with MFA enabled, we sent a reset link.',
        ]);
    }

    public function reset(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'token' => ['required', 'string'],
        ]);

        try {
            $this->mfa->consumeResetToken($validated['token']);
        } catch (RuntimeException $e) {
            return ApiResponse::error('MFA_FAILED', $e->getMessage(), 422);
        }

        return ApiResponse::success([
            'message' => 'Two-factor authentication has been disabled. You can sign in with your password.',
        ]);
    }
}
