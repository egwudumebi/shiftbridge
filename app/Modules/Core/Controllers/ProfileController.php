<?php

declare(strict_types=1);

namespace App\Modules\Core\Controllers;

use App\Modules\Core\Http\Responses\ApiResponse;
use App\Modules\Core\Models\Profile;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class ProfileController
{
    public function show(Request $request): JsonResponse
    {
        $profile = $request->user()?->profile;

        return ApiResponse::success($profile);
    }

    public function update(Request $request): JsonResponse
    {
        $user = $request->user();
        $validated = $request->validate([
            'first_name' => ['sometimes', 'string', 'max:50'],
            'last_name' => ['sometimes', 'string', 'max:50'],
            'phone' => ['nullable', 'string', 'max:40'],
            'bio' => ['nullable', 'string'],
            'company_name' => ['nullable', 'string', 'max:255'],
            'avatar_url' => ['nullable', 'string', 'max:2048'],
            'skills' => ['nullable', 'array'],
            'certifications' => ['nullable', 'array'],
            'availability' => ['nullable', 'array'],
            'hourly_rate_min' => ['nullable', 'numeric'],
            'hourly_rate_max' => ['nullable', 'numeric'],
            'location_address' => ['nullable', 'string', 'max:500'],
            'location_lat' => ['nullable', 'numeric'],
            'location_lng' => ['nullable', 'numeric'],
            'preferred_radius_miles' => ['nullable', 'integer'],
            'work_authorization' => ['nullable', 'string', 'max:100'],
        ]);

        $profile = Profile::query()->where('user_id', $user->id)->firstOrFail();
        $profile->fill($validated);
        $profile->save();

        return ApiResponse::success($profile);
    }
}
