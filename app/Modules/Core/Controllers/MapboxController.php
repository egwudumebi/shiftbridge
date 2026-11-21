<?php

declare(strict_types=1);

namespace App\Modules\Core\Controllers;

use App\Modules\Core\Http\Responses\ApiResponse;
use Illuminate\Http\JsonResponse;

final class MapboxController
{
    public function token(): JsonResponse
    {
        $token = (string) config('services.mapbox.token', '');

        if ($token === '') {
            return ApiResponse::error('NOT_CONFIGURED', 'Mapbox is not configured.', 503);
        }

        return ApiResponse::success(['token' => $token]);
    }
}
