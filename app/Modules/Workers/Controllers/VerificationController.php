<?php

declare(strict_types=1);

namespace App\Modules\Workers\Controllers;

use App\Modules\Core\Http\Responses\ApiResponse;
use App\Modules\Workers\Models\WorkerVerification;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

final class VerificationController
{
    public function show(Request $request): JsonResponse
    {
        $record = WorkerVerification::query()->where('worker_id', $request->user()->id)->first();

        return ApiResponse::success($record);
    }

    public function upsert(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'id_type' => ['nullable', 'string', 'max:50'],
            'consent_given' => ['nullable', 'boolean'],
        ]);

        $record = WorkerVerification::query()->firstOrNew(['worker_id' => $request->user()->id]);
        $record->fill($validated);
        if (! empty($validated['consent_given'])) {
            $record->consent_given_at = now();
        }
        if (! $record->verification_status) {
            $record->verification_status = 'pending';
        }
        $record->save();

        return ApiResponse::success($record);
    }

    public function upload(Request $request): JsonResponse
    {
        $request->validate([
            'file' => ['required', 'file', 'max:10240', 'mimes:jpg,jpeg,png,webp,pdf'],
            'kind' => ['required', 'in:id_document,id_selfie'],
        ]);

        $path = $request->file('file')->store('verification/'.$request->user()->id, 'public');
        $url = Storage::disk('public')->url($path);

        $record = WorkerVerification::query()->firstOrCreate(
            ['worker_id' => $request->user()->id],
            ['verification_status' => 'pending'],
        );

        if ($request->string('kind')->toString() === 'id_document') {
            $record->id_document_url = $url;
            $record->id_status = 'submitted';
        } else {
            $record->id_selfie_url = $url;
        }
        $record->save();

        return ApiResponse::success($record);
    }

    public function adminIndex(Request $request): JsonResponse
    {
        $items = WorkerVerification::query()->with('worker.profile')->orderByDesc('created_at')->get();

        return ApiResponse::success($items);
    }

    public function adminUpdate(Request $request, WorkerVerification $verification): JsonResponse
    {
        $validated = $request->validate([
            'verification_status' => ['required', 'string'],
            'id_status' => ['nullable', 'string'],
            'id_rejection_reason' => ['nullable', 'string'],
            'background_check_status' => ['nullable', 'string'],
            'background_check_notes' => ['nullable', 'string'],
        ]);

        $verification->fill($validated);
        if ($validated['verification_status'] === 'verified') {
            $verification->verified_at = now();
            $verification->verified_by = $request->user()->id;
            $verification->worker?->profile?->update([
                'is_verified' => true,
                'verification_status' => 'verified',
            ]);
        }
        $verification->save();

        return ApiResponse::success($verification);
    }
}
