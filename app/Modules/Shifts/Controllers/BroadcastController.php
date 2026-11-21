<?php

declare(strict_types=1);

namespace App\Modules\Shifts\Controllers;

use App\Modules\Core\Http\Responses\ApiResponse;
use App\Modules\Shifts\Models\Shift;
use App\Modules\Shifts\Services\BroadcastService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use RuntimeException;

final class BroadcastController
{
    public function __construct(private readonly BroadcastService $broadcasts)
    {
    }

    public function summary(Request $request): JsonResponse
    {
        $user = $request->user();
        $query = \App\Modules\Shifts\Models\ShiftBroadcast::query()->with('notifications');

        if (! $user->hasAnyRole(['admin', 'super_admin'])) {
            $query->whereHas('shift', fn ($q) => $q->where('employer_id', $user->id));
        }

        $broadcasts = $query->get();
        $notifications = $broadcasts->flatMap->notifications;
        $completed = $broadcasts->where('status', 'completed');

        return ApiResponse::success([
            'totalBroadcasts' => $broadcasts->count(),
            'totalNotifications' => $notifications->count(),
            'averageWaveToFill' => $completed->count()
                ? round($completed->avg('current_wave'), 1)
                : 0,
            'conversionRate' => $notifications->count()
                ? round(($notifications->where('status', 'applied')->count() / $notifications->count()) * 100, 1)
                : 0,
            'waveBreakdown' => [
                'wave1' => $notifications->where('wave_number', 1)->count(),
                'wave2' => $notifications->where('wave_number', 2)->count(),
                'wave3' => $notifications->where('wave_number', 3)->count(),
            ],
        ]);
    }

    public function show(Request $request, Shift $shift): JsonResponse
    {
        $this->authorizeShift($request, $shift);

        return ApiResponse::success($this->broadcasts->forShift((string) $shift->id));
    }

    public function start(Request $request, Shift $shift): JsonResponse
    {
        $this->authorizeShift($request, $shift);

        $validated = $request->validate([
            'waveNumber' => ['nullable', 'integer', 'min:1', 'max:3'],
            'auto_progress' => ['nullable', 'boolean'],
        ]);

        try {
            $result = $this->broadcasts->start(
                $shift,
                (int) ($validated['waveNumber'] ?? 1),
                (bool) ($validated['auto_progress'] ?? true),
            );
        } catch (RuntimeException $e) {
            return ApiResponse::error('BROADCAST_FAILED', $e->getMessage(), 422);
        }

        return ApiResponse::success($result);
    }

    public function cancel(Request $request, Shift $shift): JsonResponse
    {
        $this->authorizeShift($request, $shift);

        try {
            return ApiResponse::success($this->broadcasts->cancel($shift));
        } catch (RuntimeException $e) {
            return ApiResponse::error('BROADCAST_FAILED', $e->getMessage(), 422);
        }
    }

    public function settings(Request $request, Shift $shift): JsonResponse
    {
        $this->authorizeShift($request, $shift);

        $validated = $request->validate([
            'auto_progress' => ['required', 'boolean'],
            'wave_interval_hours' => ['nullable', 'integer', 'min:1', 'max:48'],
        ]);

        return ApiResponse::success($this->broadcasts->updateSettings(
            $shift,
            (bool) $validated['auto_progress'],
            isset($validated['wave_interval_hours']) ? (int) $validated['wave_interval_hours'] : null,
        ));
    }

    public function analytics(Request $request, Shift $shift): JsonResponse
    {
        $this->authorizeShift($request, $shift);

        return ApiResponse::success($this->broadcasts->analytics($shift));
    }

    private function authorizeShift(Request $request, Shift $shift): void
    {
        $user = $request->user();
        if ($shift->employer_id !== $user->id && ! $user->hasAnyRole(['admin', 'super_admin'])) {
            abort(403);
        }
    }
}
