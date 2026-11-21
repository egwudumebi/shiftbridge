<?php

declare(strict_types=1);

namespace App\Modules\Referrals\Controllers;

use App\Modules\Core\Http\Responses\ApiResponse;
use App\Modules\Referrals\Models\Commission;
use App\Modules\Referrals\Models\Referral;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

final class ReferralController
{
    public function index(Request $request): JsonResponse
    {
        $userId = $request->user()->id;

        $referrals = Referral::query()
            ->where('referrer_id', $userId)
            ->orderByDesc('created_at')
            ->get();

        $code = $referrals->first(fn ($r) => $r->referred_user_id === null)?->referral_code
            ?? $referrals->first()?->referral_code;

        $commissions = Commission::query()->where('referrer_id', $userId)->get();

        return ApiResponse::success([
            'referral_code' => $code,
            'referrals' => $referrals,
            'commissions' => $commissions,
            'total_commissions' => (float) $commissions->sum('commission_amount'),
        ]);
    }

    public function generate(Request $request): JsonResponse
    {
        $userId = $request->user()->id;

        $existing = Referral::query()
            ->where('referrer_id', $userId)
            ->whereNull('referred_user_id')
            ->first();

        if ($existing) {
            return ApiResponse::success($existing);
        }

        do {
            $code = strtoupper(Str::random(8));
        } while (Referral::query()->where('referral_code', $code)->exists());

        $referral = Referral::query()->create([
            'referrer_id' => $userId,
            'referral_code' => $code,
            'status' => 'active',
            'expires_at' => now()->addYear(),
            'created_at' => now(),
        ]);

        return ApiResponse::success($referral, status: 201);
    }

    public function adminIndex(): JsonResponse
    {
        $referrals = Referral::query()->orderByDesc('created_at')->limit(200)->get();
        $commissions = Commission::query()->orderByDesc('created_at')->limit(200)->get();

        return ApiResponse::success([
            'referrals' => $referrals,
            'commissions' => $commissions,
            'total_commissions' => (float) Commission::query()->sum('commission_amount'),
            'paid_commissions' => (float) Commission::query()->where('status', 'paid')->sum('commission_amount'),
        ]);
    }
}
