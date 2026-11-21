<?php

declare(strict_types=1);

namespace App\Modules\Payments\Controllers;

use App\Modules\Core\Http\Responses\ApiResponse;
use App\Modules\Payments\Models\Payment;
use App\Modules\Payments\Models\PaymentDispute;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class DisputeController
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $query = PaymentDispute::query()->with(['payment.shift'])->orderByDesc('created_at');

        if ($paymentId = $request->query('payment_id')) {
            $query->where('payment_id', $paymentId);
        }

        if (! $user->hasAnyRole(['admin', 'super_admin'])) {
            $query->where(function ($q) use ($user) {
                $q->where('initiated_by', $user->id)
                    ->orWhereHas('payment', function ($p) use ($user) {
                        $p->where('worker_id', $user->id)->orWhere('employer_id', $user->id);
                    });
            });
        }

        $items = $query->get()->map(function (PaymentDispute $dispute) {
            return [
                'id' => (string) $dispute->id,
                'payment_id' => (string) $dispute->payment_id,
                'initiated_by' => (string) $dispute->initiated_by,
                'dispute_type' => $dispute->dispute_type,
                'reason' => $dispute->reason,
                'status' => $dispute->status,
                'resolution_notes' => $dispute->resolution_notes,
                'evidence_urls' => $dispute->evidence_urls ?? [],
                'created_at' => $dispute->created_at?->toIso8601String(),
                'resolved_at' => $dispute->resolved_at?->toIso8601String(),
                'paymentAmount' => $dispute->payment?->amount,
                'shiftTitle' => $dispute->payment?->shift?->title,
            ];
        });

        return ApiResponse::success($items);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'payment_id' => ['required', 'uuid', 'exists:payments,id'],
            'dispute_type' => ['required', 'string', 'max:50'],
            'reason' => ['required', 'string'],
            'evidence_urls' => ['nullable', 'array'],
        ]);

        $payment = Payment::query()->findOrFail($validated['payment_id']);
        $user = $request->user();

        if ($payment->worker_id !== $user->id && $payment->employer_id !== $user->id && ! $user->hasAnyRole(['admin', 'super_admin'])) {
            abort(403);
        }

        $dispute = PaymentDispute::query()->create([
            'payment_id' => $payment->id,
            'initiated_by' => $user->id,
            'dispute_type' => $validated['dispute_type'],
            'reason' => $validated['reason'],
            'status' => 'open',
            'evidence_urls' => $validated['evidence_urls'] ?? [],
        ]);

        return ApiResponse::success($dispute, status: 201);
    }

    public function uploadEvidence(Request $request): JsonResponse
    {
        $request->validate([
            'file' => ['required', 'file', 'max:10240', 'mimes:jpg,jpeg,png,webp,pdf'],
        ]);

        $path = $request->file('file')->store('disputes/'.$request->user()->id, 'public');

        return ApiResponse::success([
            'url' => \Illuminate\Support\Facades\Storage::disk('public')->url($path),
        ]);
    }

    public function update(Request $request, PaymentDispute $dispute): JsonResponse
    {
        $user = $request->user();
        if (! $user->hasAnyRole(['admin', 'super_admin'])) {
            abort(403);
        }

        $validated = $request->validate([
            'status' => ['required', 'string'],
            'resolution_notes' => ['nullable', 'string'],
        ]);

        $dispute->status = $validated['status'];
        $dispute->resolution_notes = $validated['resolution_notes'] ?? $dispute->resolution_notes;
        if (str_starts_with($validated['status'], 'resolved') || $validated['status'] === 'dismissed') {
            $dispute->resolved_at = now();
            $dispute->resolved_by = $user->id;
        }
        $dispute->save();

        return ApiResponse::success($dispute);
    }
}
