<?php

declare(strict_types=1);

namespace App\Modules\Messaging\Controllers;

use App\Modules\Core\Http\Responses\ApiResponse;
use App\Modules\Messaging\Models\Conversation;
use App\Modules\Messaging\Models\Message;
use App\Modules\Messaging\Services\NotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

final class MessageController
{
    public function __construct(private readonly NotificationService $notifications)
    {
    }

    public function unreadCount(Request $request): JsonResponse
    {
        $count = Message::query()
            ->where('recipient_id', $request->user()->id)
            ->where('is_read', false)
            ->count();

        return ApiResponse::success(['count' => $count]);
    }

    public function conversations(Request $request): JsonResponse
    {
        $userId = $request->user()->id;

        $conversations = Conversation::query()
            ->with(['shift', 'participantOne.profile', 'participantTwo.profile'])
            ->where(function ($q) use ($userId) {
                $q->where('participant_one', $userId)->orWhere('participant_two', $userId);
            })
            ->orderByDesc('last_message_at')
            ->get()
            ->map(function (Conversation $conversation) use ($userId) {
                $otherId = $conversation->otherParticipantId($userId);
                $other = $conversation->participant_one === $otherId
                    ? $conversation->participantOne
                    : $conversation->participantTwo;
                $profile = $other?->profile;

                return [
                    'id' => (string) $conversation->id,
                    'participant_one' => (string) $conversation->participant_one,
                    'participant_two' => (string) $conversation->participant_two,
                    'shift_id' => $conversation->shift_id,
                    'last_message_at' => $conversation->last_message_at?->toIso8601String(),
                    'other_user_id' => $otherId,
                    'other_user_name' => trim(($profile?->first_name ?? '').' '.($profile?->last_name ?? '')) ?: 'Unknown User',
                    'shift_title' => $conversation->shift?->title,
                ];
            })
            ->values();

        return ApiResponse::success($conversations);
    }

    public function storeConversation(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'participant_id' => ['required', 'uuid', 'exists:users,id'],
            'shift_id' => ['nullable', 'uuid', 'exists:shifts,id'],
        ]);

        $userId = $request->user()->id;
        $otherId = $validated['participant_id'];

        if ($userId === $otherId) {
            return ApiResponse::error('INVALID_PARTICIPANT', 'You cannot message yourself.', 422);
        }

        $conversation = Conversation::query()
            ->where(function ($q) use ($userId, $otherId) {
                $q->where(function ($inner) use ($userId, $otherId) {
                    $inner->where('participant_one', $userId)->where('participant_two', $otherId);
                })->orWhere(function ($inner) use ($userId, $otherId) {
                    $inner->where('participant_one', $otherId)->where('participant_two', $userId);
                });
            })
            ->first();

        if (! $conversation) {
            $conversation = Conversation::query()->create([
                'participant_one' => $userId,
                'participant_two' => $otherId,
                'shift_id' => $validated['shift_id'] ?? null,
                'last_message_at' => now(),
                'created_at' => now(),
            ]);
        } elseif (! $conversation->shift_id && ! empty($validated['shift_id'])) {
            $conversation->shift_id = $validated['shift_id'];
            $conversation->save();
        }

        return ApiResponse::success($conversation, status: 201);
    }

    public function messages(Request $request, Conversation $conversation): JsonResponse
    {
        $userId = $request->user()->id;

        if (! $conversation->involves($userId)) {
            abort(403);
        }

        $otherId = $conversation->otherParticipantId($userId);

        $messages = Message::query()
            ->where(function ($q) use ($userId, $otherId) {
                $q->where(function ($inner) use ($userId, $otherId) {
                    $inner->where('sender_id', $userId)->where('recipient_id', $otherId);
                })->orWhere(function ($inner) use ($userId, $otherId) {
                    $inner->where('sender_id', $otherId)->where('recipient_id', $userId);
                });
            })
            ->orderBy('created_at')
            ->get();

        Message::query()
            ->where('recipient_id', $userId)
            ->where('sender_id', $otherId)
            ->where('is_read', false)
            ->update(['is_read' => true]);

        return ApiResponse::success($messages);
    }

    public function send(Request $request, Conversation $conversation): JsonResponse
    {
        $userId = $request->user()->id;

        if (! $conversation->involves($userId)) {
            abort(403);
        }

        $validated = $request->validate([
            'content' => ['required', 'string', 'max:5000'],
        ]);

        $otherId = $conversation->otherParticipantId($userId);

        $message = DB::transaction(function () use ($validated, $userId, $otherId, $conversation) {
            $message = Message::query()->create([
                'sender_id' => $userId,
                'recipient_id' => $otherId,
                'shift_id' => $conversation->shift_id,
                'content' => $validated['content'],
                'is_read' => false,
                'created_at' => now(),
            ]);

            $conversation->last_message_at = now();
            $conversation->save();

            return $message;
        });

        $sender = $request->user()->profile;
        $name = trim(($sender?->first_name ?? '').' '.($sender?->last_name ?? '')) ?: 'Someone';

        $this->notifications->notify(
            $otherId,
            'message',
            'New message',
            $name.': '.mb_strimwidth($validated['content'], 0, 80, '…'),
            ['conversationId' => $conversation->id],
        );

        return ApiResponse::success($message, status: 201);
    }
}
