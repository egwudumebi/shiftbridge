<?php

declare(strict_types=1);

namespace App\Modules\Core\Auth\Controllers;

use App\Models\User;
use App\Modules\Core\Auth\Requests\ChangePasswordRequest;
use App\Modules\Core\Auth\Requests\ForgotPasswordRequest;
use App\Modules\Core\Auth\Requests\LoginRequest;
use App\Modules\Core\Auth\Requests\RegisterRequest;
use App\Modules\Core\Auth\Requests\ResetPasswordRequest;
use App\Modules\Core\Auth\Services\AuthService;
use App\Modules\Core\Http\Resources\UserResource;
use App\Modules\Core\Http\Responses\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;

final class AuthController
{
    public function __construct(private readonly AuthService $authService)
    {
    }

    public function register(RegisterRequest $request): JsonResponse
    {
        $result = $this->authService->register(
            email: $request->validated('email'),
            password: $request->validated('password'),
            firstName: $request->validated('first_name'),
            lastName: $request->validated('last_name'),
            role: $request->validated('role'),
            companyName: $request->validated('company_name'),
            referralCode: $request->validated('referral_code'),
            tokenName: $request->validated('token_name'),
        );

        if (! $result['ok']) {
            if (($result['reason'] ?? null) === 'ALREADY_EXISTS') {
                return ApiResponse::error('ALREADY_EXISTS', 'A user with this email address has already been registered.', 422);
            }

            return ApiResponse::error('REGISTRATION_FAILED', 'Unable to create account.', 422);
        }

        $user = $result['user']->load(['userRoles', 'profile']);

        return ApiResponse::success([
            'token' => $result['token'],
            'user' => new UserResource($user),
        ], status: 201);
    }

    public function login(LoginRequest $request): JsonResponse
    {
        $result = $this->authService->login(
            email: $request->validated('email'),
            password: $request->validated('password'),
            tokenName: $request->validated('token_name'),
        );

        if (! $result['ok']) {
            return ApiResponse::error('UNAUTHENTICATED', 'Invalid credentials.', 401);
        }

        if (! empty($result['mfa_required'])) {
            return ApiResponse::success([
                'mfa_required' => true,
                'challenge' => $result['challenge'],
            ]);
        }

        $user = $result['user']->load(['userRoles', 'profile']);

        return ApiResponse::success([
            'token' => $result['token'],
            'user' => new UserResource($user),
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $user = $request->user();

        if (! $user) {
            return ApiResponse::error('UNAUTHENTICATED', 'Unauthenticated.', 401);
        }

        $token = $user->currentAccessToken();

        if ($token) {
            $token->delete();
        }

        return ApiResponse::success(null);
    }

    public function changePassword(ChangePasswordRequest $request): JsonResponse
    {
        $user = $request->user();

        if (! $user) {
            return ApiResponse::error('UNAUTHENTICATED', 'Unauthenticated.', 401);
        }

        $currentPassword = $request->validated('current_password');

        if ($currentPassword !== null && $currentPassword !== ''
            && ! Hash::check((string) $currentPassword, (string) $user->getAuthPassword())) {
            return ApiResponse::error('INVALID_PASSWORD', 'Current password is incorrect.', 422);
        }

        $user->password = Hash::make((string) $request->validated('password'));
        $user->save();

        return ApiResponse::success(new UserResource($user->loadMissing(['userRoles', 'profile'])));
    }

    public function me(Request $request): JsonResponse
    {
        $user = $request->user();

        if (! $user) {
            return ApiResponse::error('UNAUTHENTICATED', 'Unauthenticated.', 401);
        }

        return ApiResponse::success(new UserResource($user->loadMissing(['userRoles', 'profile'])));
    }

    public function forgotPassword(ForgotPasswordRequest $request): JsonResponse
    {
        $status = Password::sendResetLink($request->only('email'));

        if ($status === Password::RESET_THROTTLED) {
            return ApiResponse::error('THROTTLED', 'Please wait before requesting another reset link.', 429);
        }

        return ApiResponse::success([
            'message' => 'If an account exists for that email, we have sent a password reset link.',
        ]);
    }

    public function resetPassword(ResetPasswordRequest $request): JsonResponse
    {
        $status = Password::reset(
            $request->only('email', 'token', 'password', 'password_confirmation'),
            function (User $user, string $password): void {
                $user->password = Hash::make($password);
                $user->save();
            },
        );

        if ($status === Password::PASSWORD_RESET) {
            return ApiResponse::success([
                'message' => 'Your password has been reset. You can now sign in.',
            ]);
        }

        if ($status === Password::INVALID_TOKEN) {
            return ApiResponse::error('INVALID_TOKEN', 'This reset link is invalid or has expired. Please request a new one.', 422);
        }

        return ApiResponse::error('RESET_FAILED', 'Unable to reset password. Please try again.', 422);
    }
}
