<?php

declare(strict_types=1);

namespace App\Modules\Core\Auth\Services;

use App\Models\User;
use App\Modules\Core\Models\Profile;
use App\Modules\Core\Models\UserRole;
use App\Modules\Referrals\Models\Referral;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

final class AuthService
{
    public function register(
        string $email,
        string $password,
        string $firstName,
        string $lastName,
        string $role,
        ?string $companyName = null,
        ?string $referralCode = null,
        ?string $tokenName = null,
    ): array {
        if (User::query()->where('email', $email)->exists()) {
            return ['ok' => false, 'reason' => 'ALREADY_EXISTS'];
        }

        $user = null;

        DB::transaction(function () use ($email, $password, $firstName, $lastName, $role, $companyName, $referralCode, &$user): void {
            $user = User::query()->create([
                'email' => $email,
                'password' => Hash::make($password),
                'email_verified_at' => now(),
            ]);

            Profile::query()->create([
                'user_id' => $user->id,
                'email' => $email,
                'first_name' => $firstName,
                'last_name' => $lastName,
                'company_name' => $companyName,
            ]);

            UserRole::query()->create([
                'user_id' => $user->id,
                'role' => $role,
            ]);

            if ($role === 'worker') {
                Referral::query()->create([
                    'referrer_id' => $user->id,
                    'referral_code' => $this->uniqueReferralCode(),
                    'status' => 'active',
                    'expires_at' => now()->addYear(),
                ]);
            }

            if ($referralCode) {
                $referral = Referral::query()
                    ->where('referral_code', $referralCode)
                    ->where('status', 'active')
                    ->whereNull('referred_user_id')
                    ->first();

                if ($referral) {
                    $referral->referred_user_id = $user->id;
                    $referral->used_at = now();
                    $referral->save();
                }
            }
        });

        if (! $user) {
            return ['ok' => false];
        }

        $token = $user->createToken($tokenName ?: 'api', ['*'], now()->addDays(30))->plainTextToken;

        return [
            'ok' => true,
            'token' => $token,
            'user' => $user,
        ];
    }

    public function login(string $email, string $password, ?string $tokenName = null): array
    {
        $user = User::query()->where('email', $email)->first();

        if (! $user || ! Hash::check($password, (string) $user->getAuthPassword())) {
            return ['ok' => false];
        }

        if ($user->mfa_confirmed_at && filled($user->mfa_secret)) {
            return [
                'ok' => true,
                'mfa_required' => true,
                'challenge' => app(MfaService::class)->createLoginChallenge($user, $tokenName),
            ];
        }

        $token = $user->createToken($tokenName ?: 'api', ['*'], now()->addDays(30))->plainTextToken;

        return [
            'ok' => true,
            'token' => $token,
            'user' => $user,
        ];
    }

    private function uniqueReferralCode(): string
    {
        do {
            $code = strtoupper(Str::random(8));
        } while (Referral::query()->where('referral_code', $code)->exists());

        return $code;
    }
}
