<?php

declare(strict_types=1);

namespace App\Modules\Core\Http\Responses;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;

final class ApiResponse
{
    public static function success(mixed $data, array $meta = [], int $status = 200): JsonResponse
    {
        $request = request();
        $metaOut = self::meta($request, $meta);

        $response = response()->json([
            'data' => self::normalizeData($data, $request),
            'meta' => $metaOut,
        ], $status);

        $response->headers->set('X-Request-Id', (string) $metaOut['request_id']);

        return $response;
    }

    public static function error(string $code, string $message, int $status, array $errors = null): JsonResponse
    {
        $request = request();
        $metaOut = self::meta($request, []);

        $response = response()->json([
            'success' => false,
            'message' => $message,
            'errors' => $errors,
            'error' => [
                'code' => $code,
                'message' => $message,
                'status' => $status,
            ],
            'meta' => $metaOut,
        ], $status);

        $response->headers->set('X-Request-Id', (string) $metaOut['request_id']);

        return $response;
    }

    private static function meta(Request $request, array $meta): array
    {
        $requestId = (string) ($request->attributes->get('request_id') ?? '');

        if ($requestId === '') {
            $requestId = (string) $request->headers->get('X-Request-Id', '');
        }

        if ($requestId === '') {
            $requestId = (string) Str::uuid();
        }

        $request->attributes->set('request_id', $requestId);

        return array_merge($meta, [
            'request_id' => $requestId,
            'timestamp' => now()->toIso8601String(),
        ]);
    }

    private static function normalizeData(mixed $data, Request $request): mixed
    {
        if ($data instanceof JsonResource) {
            return $data->resolve($request);
        }

        if (is_array($data)) {
            $normalized = [];
            foreach ($data as $key => $value) {
                $normalized[$key] = self::normalizeData($value, $request);
            }

            return $normalized;
        }

        if ($data instanceof Collection) {
            return $data->values()->all();
        }

        return $data;
    }
}
