<?php

declare(strict_types=1);

namespace App\Modules\Shifts\Controllers;

use App\Modules\Core\Http\Responses\ApiResponse;
use App\Modules\Shifts\Services\OpenAiShiftTemplateService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use RuntimeException;

final class ShiftTemplateController
{
    public function __construct(private readonly OpenAiShiftTemplateService $templates)
    {
    }

    public function generate(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'industry' => ['required', 'string', 'max:120'],
            'role_type' => ['nullable', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:500'],
        ]);

        if (! $this->templates->configured()) {
            return ApiResponse::error('NOT_CONFIGURED', 'OpenAI is not configured.', 503);
        }

        try {
            $templates = $this->templates->generate(
                (string) $validated['industry'],
                (string) ($validated['role_type'] ?? ''),
                (string) ($validated['description'] ?? ''),
            );
        } catch (RuntimeException $e) {
            $status = str_contains(strtolower($e->getMessage()), 'rate limit') ? 429 : 502;

            return ApiResponse::error('TEMPLATE_FAILED', $e->getMessage(), $status);
        }

        return ApiResponse::success(['templates' => $templates]);
    }
}
