<?php

declare(strict_types=1);

namespace App\Modules\Core\Auth\Services;

use App\Models\User;
use App\Modules\Core\Auth\Models\MfaBackupCode;
use App\Modules\Core\Auth\Models\MfaResetToken;
use App\Modules\Core\Auth\Support\Totp;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use RuntimeException;

final class MfaService
{
    public function isEnabled(User $user): bool
    {
        return $user->mfa_confirmed_at !== null && filled($user->mfa_secret);
    }

    public function createLoginChallenge(User $user, ?string $tokenName = null): string
    {
        $challenge = (string) Str::uuid();
        Cache::put('mfa_challenge:'.$challenge, [
            'user_id' => $user->id,
            'token_name' => $tokenName ?: 'api',
        ], now()->addMinutes(10));

        return $challenge;
    }

    public function completeLogin(string $challenge, ?string $code, ?string $backupCode): array
    {
        $payload = Cache::pull('mfa_challenge:'.$challenge);
        if (! is_array($payload) || empty($payload['user_id'])) {
            throw new RuntimeException('This verification session has expired. Please sign in again.');
        }

        $user = User::query()->find($payload['user_id']);
        if (! $user || ! $this->isEnabled($user)) {
            throw new RuntimeException('Two-factor authentication is not enabled for this account.');
        }

        $ok = false;
        if ($backupCode) {
            $ok = $this->consumeBackupCode($user, $backupCode);
        } elseif ($code) {
            $ok = Totp::verify($this->plainSecret($user), $code);
        }

        if (! $ok) {
            Cache::put('mfa_challenge:'.$challenge, $payload, now()->addMinutes(8));
            throw new RuntimeException('Invalid verification code.');
        }

        $token = $user->createToken((string) ($payload['token_name'] ?? 'api'), ['*'], now()->addDays(30))->plainTextToken;

        return ['token' => $token, 'user' => $user];
    }

    public function startEnrollment(User $user): array
    {
        if ($this->isEnabled($user)) {
            throw new RuntimeException('Two-factor authentication is already enabled.');
        }

        $secret = Totp::secret();
        Cache::put('mfa_enroll:'.$user->id, Crypt::encryptString($secret), now()->addMinutes(15));
        $otpauth = Totp::otpauthUrl($secret, (string) $user->email, (string) config('app.name', 'ShiftBridge'));

        return [
            'secret' => $secret,
            'otpauth_url' => $otpauth,
            'qr_code' => 'https://api.qrserver.com/v1/create-qr-code/?size=220x220&data='.rawurlencode($otpauth),
        ];
    }

    public function confirmEnrollment(User $user, string $code): array
    {
        $encrypted = Cache::get('mfa_enroll:'.$user->id);
        if (! is_string($encrypted) || $encrypted === '') {
            throw new RuntimeException('Enrollment expired. Start again.');
        }

        $secret = Crypt::decryptString($encrypted);
        if (! Totp::verify($secret, $code)) {
            throw new RuntimeException('Invalid verification code.');
        }

        $user->mfa_secret = Crypt::encryptString($secret);
        $user->mfa_confirmed_at = now();
        $user->save();
        Cache::forget('mfa_enroll:'.$user->id);

        $codes = $this->regenerateBackupCodes($user);

        return ['backup_codes' => $codes];
    }

    public function disable(User $user, string $password, ?string $code = null): void
    {
        if (! Hash::check($password, (string) $user->getAuthPassword())) {
            throw new RuntimeException('Current password is incorrect.');
        }

        if ($this->isEnabled($user) && $code && ! Totp::verify($this->plainSecret($user), $code)) {
            throw new RuntimeException('Invalid verification code.');
        }

        $user->mfa_secret = null;
        $user->mfa_confirmed_at = null;
        $user->save();
        MfaBackupCode::query()->where('user_id', $user->id)->delete();
        Cache::forget('mfa_enroll:'.$user->id);
    }

    public function status(User $user): array
    {
        return [
            'enabled' => $this->isEnabled($user),
            'backup_codes_remaining' => MfaBackupCode::query()
                ->where('user_id', $user->id)
                ->whereNull('used_at')
                ->count(),
        ];
    }

    public function rotateBackupCodes(User $user, string $code): array
    {
        if (! $this->isEnabled($user) || ! Totp::verify($this->plainSecret($user), $code)) {
            throw new RuntimeException('Invalid verification code.');
        }

        return ['backup_codes' => $this->regenerateBackupCodes($user)];
    }

    public function requestReset(string $email, ?string $ip): void
    {
        $user = User::query()->where('email', $email)->first();
        if (! $user || ! $this->isEnabled($user)) {
            return;
        }

        $plain = Str::random(48);
        MfaResetToken::query()->create([
            'user_id' => $user->id,
            'token_hash' => Hash::make($plain),
            'expires_at' => now()->addHours(2),
            'requested_ip' => $ip,
            'created_at' => now(),
        ]);

        $url = rtrim((string) config('app.url'), '/').'/reset-mfa?token='.$plain;
        Mail::raw(
            "Reset two-factor authentication for your ShiftBridge account:\n\n{$url}\n\nThis link expires in 2 hours.",
            function ($message) use ($user): void {
                $message->to($user->email)->subject('Reset two-factor authentication');
            },
        );
    }

    public function consumeResetToken(string $plainToken): void
    {
        $tokens = MfaResetToken::query()
            ->whereNull('used_at')
            ->where('expires_at', '>', now())
            ->orderByDesc('created_at')
            ->limit(50)
            ->get();

        $match = null;
        foreach ($tokens as $token) {
            if (Hash::check($plainToken, $token->token_hash)) {
                $match = $token;
                break;
            }
        }

        if (! $match) {
            throw new RuntimeException('This reset link is invalid or has expired.');
        }

        $user = User::query()->find($match->user_id);
        if ($user) {
            $user->mfa_secret = null;
            $user->mfa_confirmed_at = null;
            $user->save();
            MfaBackupCode::query()->where('user_id', $user->id)->delete();
        }

        $match->used_at = now();
        $match->save();
    }

    private function regenerateBackupCodes(User $user): array
    {
        MfaBackupCode::query()->where('user_id', $user->id)->delete();
        $codes = [];
        for ($i = 0; $i < 8; $i++) {
            $code = strtoupper(Str::random(8));
            $codes[] = $code;
            MfaBackupCode::query()->create([
                'user_id' => $user->id,
                'code_hash' => Hash::make($code),
                'created_at' => now(),
            ]);
        }

        return $codes;
    }

    private function consumeBackupCode(User $user, string $code): bool
    {
        $normalized = strtoupper(preg_replace('/\s+/', '', $code) ?? '');
        $rows = MfaBackupCode::query()
            ->where('user_id', $user->id)
            ->whereNull('used_at')
            ->get();

        foreach ($rows as $row) {
            if (Hash::check($normalized, $row->code_hash)) {
                $row->used_at = now();
                $row->save();

                return true;
            }
        }

        return false;
    }

    private function plainSecret(User $user): string
    {
        return Crypt::decryptString((string) $user->mfa_secret);
    }
}
