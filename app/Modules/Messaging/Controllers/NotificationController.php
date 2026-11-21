<?php

declare(strict_types=1);

namespace App\Modules\Messaging\Controllers;

use App\Modules\Core\Http\Responses\ApiResponse;
use App\Modules\Messaging\Models\Notification;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class NotificationController
{
    public function index(Request $request): JsonResponse
    {
        $items = Notification::query()
            ->where('user_id', $request->user()->id)
            ->orderByDesc('created_at')
            ->limit(100)
            ->get();

        return ApiResponse::success($items);
    }

    public function markRead(Request $request, Notification $notification): JsonResponse
    {
        if ($notification->user_id !== $request->user()->id) {
            abort(403);
        }

        $notification->is_read = true;
        $notification->save();

        return ApiResponse::success($notification);
    }

    public function markAllRead(Request $request): JsonResponse
    {
        Notification::query()
            ->where('user_id', $request->user()->id)
            ->where('is_read', false)
            ->update(['is_read' => true]);

        return ApiResponse::success(['ok' => true]);
    }
}
