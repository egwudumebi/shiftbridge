<?php

declare(strict_types=1);

namespace App\Modules\Content\Controllers;

use App\Modules\Content\Services\SeoMetadataService;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

/**
 * Serves dynamic SEO endpoints (sitemap.xml, robots.txt) and SPA HTML with
 * route-specific metadata and HTTP status codes for search engine crawlers.
 */
final class SeoController
{
    public function __construct(private readonly SeoMetadataService $seo) {}

    public function app(Request $request): Response
    {
        $metadata = $this->seo->resolveForRequest($request);
        $status = (int) ($metadata['status'] ?? 200);

        $response = response()
            ->view('app', ['seo' => $metadata], $status);

        $response->headers->set('X-Robots-Tag', (string) $metadata['robots']);

        return $response;
    }

    public function sitemap(Request $request): Response
    {
        $entries = $this->seo->sitemapEntries($request);

        return response()
            ->view('seo.sitemap', ['entries' => $entries], 200)
            ->header('Content-Type', 'application/xml; charset=UTF-8')
            ->header('Cache-Control', 'public, max-age=3600');
    }

    public function robots(Request $request): Response
    {
        $sitemapUrl = $this->seo->baseUrl($request).'/sitemap.xml';

        $lines = [
            'User-agent: *',
            'Allow: /',
            'Disallow: /api/',
            'Disallow: /admin',
            'Disallow: /worker',
            'Disallow: /employer',
            'Disallow: /auth',
            'Disallow: /forgot-password',
            'Disallow: /reset-password',
            'Disallow: /reset-mfa',
            '',
            'Sitemap: '.$sitemapUrl,
            '',
        ];

        return response(implode("\n", $lines), 200)
            ->header('Content-Type', 'text/plain; charset=UTF-8')
            ->header('Cache-Control', 'public, max-age=3600');
    }
}
