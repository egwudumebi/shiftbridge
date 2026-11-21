<?php

declare(strict_types=1);

namespace App\Modules\Content\Controllers;

use App\Modules\Content\Models\BlogPost;
use App\Modules\Core\Http\Responses\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

final class BlogController
{
    public function index(): JsonResponse
    {
        $posts = BlogPost::query()
            ->where('status', 'published')
            ->orderByDesc('published_at')
            ->get();

        return ApiResponse::success($posts);
    }

    public function show(string $slug): JsonResponse
    {
        $post = BlogPost::query()
            ->where('slug', $slug)
            ->where('status', 'published')
            ->firstOrFail();

        return ApiResponse::success($post);
    }

    public function adminIndex(): JsonResponse
    {
        return ApiResponse::success(BlogPost::query()->orderByDesc('created_at')->get());
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $this->rules($request);
        $validated['slug'] = $validated['slug'] ?? Str::slug($validated['title']).'-'.Str::random(4);
        $validated['author_id'] = $request->user()?->id;
        $validated['author_name'] = $validated['author_name']
            ?? trim(($request->user()?->profile?->first_name ?? '').' '.($request->user()?->profile?->last_name ?? ''))
            ?: 'Admin';
        if (($validated['status'] ?? null) === 'published' && empty($validated['published_at'])) {
            $validated['published_at'] = now();
        }
        $post = BlogPost::query()->create($validated);

        return ApiResponse::success($post, status: 201);
    }

    public function update(Request $request, BlogPost $blogPost): JsonResponse
    {
        $validated = $this->rules($request, true);
        $blogPost->fill($validated);
        if (($validated['status'] ?? $blogPost->status) === 'published' && ! $blogPost->published_at) {
            $blogPost->published_at = now();
        }
        $blogPost->save();

        return ApiResponse::success($blogPost);
    }

    public function destroy(BlogPost $blogPost): JsonResponse
    {
        $blogPost->delete();

        return ApiResponse::success(null);
    }

    private function rules(Request $request, bool $partial = false): array
    {
        $required = $partial ? 'sometimes' : 'required';

        return $request->validate([
            'title' => [$required, 'string', 'max:255'],
            'slug' => ['nullable', 'string', 'max:255'],
            'excerpt' => ['nullable', 'string'],
            'content' => ['nullable', 'string'],
            'featured_image_url' => ['nullable', 'string'],
            'author_name' => ['nullable', 'string', 'max:255'],
            'category' => ['nullable', 'string', 'max:100'],
            'status' => ['nullable', 'in:draft,published,scheduled'],
            'published_at' => ['nullable', 'date'],
            'scheduled_for' => ['nullable', 'date'],
        ]);
    }
}
