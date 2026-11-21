<?php

declare(strict_types=1);

namespace App\Modules\Core\Controllers;

use App\Modules\Core\Http\Responses\ApiResponse;
use App\Modules\Core\Models\PlatformSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class PlatformSettingController
{
    public function index(): JsonResponse
    {
        $rows = PlatformSetting::query()->get(['key', 'value']);

        return ApiResponse::success($rows);
    }

    public function update(Request $request): JsonResponse
    {
        $user = $request->user();

        if (! $user || ! $user->hasAnyRole(['admin', 'super_admin'])) {
            abort(403);
        }

        $validated = $request->validate([
            'settings' => ['required', 'array'],
        ]);

        foreach ($validated['settings'] as $key => $value) {
            PlatformSetting::query()->updateOrCreate(
                ['key' => $key],
                ['value' => $value],
            );
        }

        return ApiResponse::success(PlatformSetting::query()->get(['key', 'value']));
    }
}
