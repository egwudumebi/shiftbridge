<?php

declare(strict_types=1);

namespace App\Modules\Messaging\Services;

use App\Modules\Messaging\Models\Notification;

final class NotificationService
{
    public function notify(string $userId, string $type, string $title, string $message, array $data = []): Notification
    {
        return Notification::query()->create([
            'user_id' => $userId,
            'type' => $type,
            'title' => $title,
            'message' => $message,
            'data' => $data,
            'is_read' => false,
            'created_at' => now(),
        ]);
    }
}
