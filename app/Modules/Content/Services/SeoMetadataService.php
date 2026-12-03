<?php

declare(strict_types=1);

namespace App\Modules\Content\Services;

use App\Modules\Content\Models\BlogPost;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;
use Throwable;

/**
 * Resolves per-route SEO metadata, canonical URLs, JSON-LD schemas,
 * and sitemap entries for ShiftBridge's public and SPA routes.
 */
final class SeoMetadataService
{
    /**
     * Static indexable public pages ordered for sitemap generation.
     *
     * @var array<string, array{
     *     title: string,
     *     description: string,
     *     changefreq: string,
     *     priority: string
     * }>
     */
    private const INDEXABLE_PAGES = [
        '/' => [
            'title' => 'ShiftBridge — On-Demand Shift Staffing & Workforce Platform',
            'description' => 'ShiftBridge connects verified workers with employers for on-demand shifts, GPS attendance tracking, and fast payouts within 24 hours.',
            'changefreq' => 'daily',
            'priority' => '1.0',
        ],
        '/how-it-works' => [
            'title' => 'How ShiftBridge Works — For Workers & Employers | ShiftBridge',
            'description' => 'Learn how ShiftBridge matches verified shift workers with employers in minutes, tracks GPS check-in and check-out, and automates secure payouts.',
            'changefreq' => 'weekly',
            'priority' => '0.9',
        ],
        '/pricing' => [
            'title' => 'Pricing — Simple, Transparent Shift Staffing Fees | ShiftBridge',
            'description' => 'Free for workers. Transparent per-shift platform pricing for employers with verified talent, automated invoicing, and zero hidden fees.',
            'changefreq' => 'weekly',
            'priority' => '0.9',
        ],
        '/enterprise' => [
            'title' => 'Enterprise Workforce & Shift Management Solutions | ShiftBridge',
            'description' => 'Scale multi-location shift staffing with dedicated support, custom SLA, bulk scheduling, compliance tracking, and automated payroll workflows.',
            'changefreq' => 'monthly',
            'priority' => '0.8',
        ],
        '/about' => [
            'title' => 'About ShiftBridge — Building Bridges to Better Shift Work',
            'description' => 'Discover ShiftBridge\'s mission to empower flexible shift workers and help businesses fill critical shifts reliably.',
            'changefreq' => 'monthly',
            'priority' => '0.7',
        ],
        '/careers' => [
            'title' => 'Careers at ShiftBridge — Join Our Team',
            'description' => 'Explore open roles at ShiftBridge and help build the modern workforce marketplace connecting workers and employers.',
            'changefreq' => 'weekly',
            'priority' => '0.7',
        ],
        '/contact' => [
            'title' => 'Contact ShiftBridge — Support & Sales Inquiries',
            'description' => 'Get in touch with the ShiftBridge team for worker support, employer onboarding, or enterprise staffing inquiries.',
            'changefreq' => 'monthly',
            'priority' => '0.6',
        ],
        '/blog' => [
            'title' => 'ShiftBridge Blog — Workforce, Staffing & Shift Insights',
            'description' => 'Read guides, industry trends, and tips on flexible shift work, workforce scheduling, and retention from ShiftBridge.',
            'changefreq' => 'daily',
            'priority' => '0.8',
        ],
        '/faq' => [
            'title' => 'Frequently Asked Questions (FAQ) | ShiftBridge',
            'description' => 'Answers to common questions for workers and employers about ShiftBridge verification, shift matching, cancellations, and Stripe payouts.',
            'changefreq' => 'weekly',
            'priority' => '0.8',
        ],
        '/privacy' => [
            'title' => 'Privacy Policy | ShiftBridge',
            'description' => 'Read how ShiftBridge collects, uses, and protects personal data for workers, employers, and platform visitors.',
            'changefreq' => 'yearly',
            'priority' => '0.3',
        ],
        '/terms' => [
            'title' => 'Terms of Service | ShiftBridge',
            'description' => 'Review the ShiftBridge Terms of Service governing platform access, shift bookings, verification, and payments.',
            'changefreq' => 'yearly',
            'priority' => '0.3',
        ],
        '/cookies' => [
            'title' => 'Cookie Policy | ShiftBridge',
            'description' => 'Learn how ShiftBridge uses essential and functional cookies to keep the platform secure and responsive.',
            'changefreq' => 'yearly',
            'priority' => '0.3',
        ],
    ];

    /**
     * Auth/utility routes that should render with HTTP 200 but stay out of search results.
     *
     * @var array<string, string>
     */
    private const NOINDEX_ROUTES = [
        '/auth' => 'Sign In or Create Account | ShiftBridge',
        '/forgot-password' => 'Forgot Password | ShiftBridge',
        '/reset-password' => 'Reset Password | ShiftBridge',
        '/reset-mfa' => 'Reset Multi-Factor Authentication | ShiftBridge',
        '/admin/login' => 'Admin Sign In | ShiftBridge',
        '/admin/forgot-password' => 'Admin Password Recovery | ShiftBridge',
    ];

    /**
     * Route prefixes belonging to authenticated dashboards.
     *
     * @var list<string>
     */
    private const PRIVATE_PREFIXES = [
        '/worker',
        '/employer',
        '/admin',
    ];

    /**
     * Resolve complete SEO metadata for the incoming HTTP request.
     *
     * @return array<string, mixed>
     */
    public function resolveForRequest(Request $request): array
    {
        $baseUrl = $this->baseUrl($request);
        $path = $this->normalizePath($request->getPathInfo());
        $defaultImage = $baseUrl.'/og-image.png';

        if (isset(self::INDEXABLE_PAGES[$path])) {
            return $this->buildIndexableMetadata($request, $baseUrl, $path, $defaultImage);
        }

        if (str_starts_with($path, '/blog/')) {
            return $this->resolveBlogPost($baseUrl, substr($path, strlen('/blog/')), $defaultImage);
        }

        if (isset(self::NOINDEX_ROUTES[$path])) {
            return $this->baseMetadata(
                title: self::NOINDEX_ROUTES[$path],
                description: 'Access your ShiftBridge account.',
                canonical: $baseUrl.$path,
                robots: 'noindex, nofollow',
                image: $defaultImage,
                status: 200,
            );
        }

        if ($this->isPrivateAppPath($path)) {
            return $this->baseMetadata(
                title: 'ShiftBridge Portal',
                description: 'Manage shifts, attendance, and payouts on ShiftBridge.',
                canonical: $baseUrl.$path,
                robots: 'noindex, nofollow',
                image: $defaultImage,
                status: 200,
            );
        }

        return $this->baseMetadata(
            title: 'Page Not Found | ShiftBridge',
            description: 'The requested page could not be found on ShiftBridge.',
            canonical: $baseUrl.$path,
            robots: 'noindex, nofollow',
            image: $defaultImage,
            status: 404,
        );
    }

    /**
     * Return all static and published-blog URLs for sitemap.xml generation.
     *
     * @return Collection<int, array{loc: string, lastmod: ?string, changefreq: string, priority: string}>
     */
    public function sitemapEntries(Request $request): Collection
    {
        $baseUrl = $this->baseUrl($request);

        $entries = collect(self::INDEXABLE_PAGES)->map(
            static fn (array $meta, string $path): array => [
                'loc' => $path === '/' ? $baseUrl.'/' : $baseUrl.$path,
                'lastmod' => null,
                'changefreq' => $meta['changefreq'],
                'priority' => $meta['priority'],
            ]
        )->values();

        foreach ($this->publishedBlogPosts() as $post) {
            $lastmod = $post->updated_at ?? $post->published_at;
            $entries->push([
                'loc' => $baseUrl.'/blog/'.$post->slug,
                'lastmod' => $lastmod?->toAtomString(),
                'changefreq' => 'monthly',
                'priority' => '0.7',
            ]);
        }

        return $entries;
    }

    public function baseUrl(Request $request): string
    {
        $configured = rtrim((string) config('app.url', ''), '/');
        if ($configured !== '' && ! str_contains($configured, '127.0.0.1') && ! str_contains($configured, 'localhost')) {
            return $configured;
        }

        return rtrim($request->getSchemeAndHttpHost(), '/') ?: $configured;
    }

    /**
     * @return array<string, mixed>
     */
    private function buildIndexableMetadata(
        Request $request,
        string $baseUrl,
        string $path,
        string $defaultImage,
    ): array {
        $page = self::INDEXABLE_PAGES[$path];
        $canonical = $path === '/' ? $baseUrl.'/' : $baseUrl.$path;

        if ($path === '/faq' && $request->query('type') === 'employer') {
            $canonical .= '?type=employer';
        }

        $schemas = [];
        if ($path === '/') {
            $schemas[] = $this->organizationSchema($baseUrl);
            $schemas[] = $this->websiteSchema($baseUrl);
        } elseif ($path === '/blog') {
            $schemas[] = [
                '@context' => 'https://schema.org',
                '@type' => 'Blog',
                'name' => 'ShiftBridge Blog',
                'url' => $canonical,
                'description' => $page['description'],
                'publisher' => $this->organizationRef($baseUrl),
            ];
        } elseif ($path === '/faq') {
            $schemas[] = $this->faqSchema($request->query('type') === 'employer');
        }

        return $this->baseMetadata(
            title: $page['title'],
            description: $page['description'],
            canonical: $canonical,
            robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
            image: $defaultImage,
            status: 200,
            schemas: $schemas,
        );
    }

    /**
     * @return array<string, mixed>
     */
    private function resolveBlogPost(string $baseUrl, string $slug, string $defaultImage): array
    {
        $post = null;

        if ($slug !== '' && ! str_contains($slug, '/')) {
            try {
                $post = BlogPost::query()
                    ->where('slug', $slug)
                    ->where('status', 'published')
                    ->first();
            } catch (Throwable) {
                $post = null;
            }
        }

        if (! $post) {
            return $this->baseMetadata(
                title: 'Post Not Found | ShiftBridge Blog',
                description: 'The requested ShiftBridge blog article could not be found.',
                canonical: $baseUrl.'/blog/'.$slug,
                robots: 'noindex, follow',
                image: $defaultImage,
                status: 404,
            );
        }

        $canonical = $baseUrl.'/blog/'.$post->slug;
        $description = trim((string) $post->excerpt) !== ''
            ? Str::limit(strip_tags((string) $post->excerpt), 160)
            : Str::limit(preg_replace('/\s+/', ' ', strip_tags((string) $post->content)) ?: 'Read this article on the ShiftBridge Blog.', 160);
        $image = $this->absoluteImageUrl($post->featured_image_url, $baseUrl, $defaultImage);
        $publishedAt = $post->published_at?->toAtomString();
        $modifiedAt = ($post->updated_at ?? $post->published_at)?->toAtomString();
        $authorName = $post->author_name ?: 'ShiftBridge Editorial Team';

        $articleSchema = array_filter([
            '@context' => 'https://schema.org',
            '@type' => 'BlogPosting',
            'headline' => $post->title,
            'description' => $description,
            'image' => [$image],
            'datePublished' => $publishedAt,
            'dateModified' => $modifiedAt,
            'author' => [
                '@type' => 'Person',
                'name' => $authorName,
            ],
            'publisher' => $this->organizationRef($baseUrl),
            'mainEntityOfPage' => [
                '@type' => 'WebPage',
                '@id' => $canonical,
            ],
        ], static fn (mixed $value): bool => $value !== null);

        $breadcrumbSchema = [
            '@context' => 'https://schema.org',
            '@type' => 'BreadcrumbList',
            'itemListElement' => [
                ['@type' => 'ListItem', 'position' => 1, 'name' => 'Home', 'item' => $baseUrl.'/'],
                ['@type' => 'ListItem', 'position' => 2, 'name' => 'Blog', 'item' => $baseUrl.'/blog'],
                ['@type' => 'ListItem', 'position' => 3, 'name' => $post->title, 'item' => $canonical],
            ],
        ];

        return $this->baseMetadata(
            title: $post->title.' | ShiftBridge Blog',
            description: $description,
            canonical: $canonical,
            robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
            image: $image,
            status: 200,
            ogType: 'article',
            article: [
                'published_time' => $publishedAt,
                'modified_time' => $modifiedAt,
                'author' => $authorName,
                'section' => $post->category ?: 'Workforce',
            ],
            schemas: [$articleSchema, $breadcrumbSchema],
        );
    }

    /**
     * @param  list<array<string, mixed>>  $schemas
     * @param  array<string, ?string>  $article
     * @return array<string, mixed>
     */
    private function baseMetadata(
        string $title,
        string $description,
        string $canonical,
        string $robots,
        string $image,
        int $status,
        string $ogType = 'website',
        array $article = [],
        array $schemas = [],
    ): array {
        return [
            'title' => $title,
            'description' => $description,
            'canonical' => $canonical,
            'robots' => $robots,
            'image' => $image,
            'og_type' => $ogType,
            'article' => $article,
            'schemas' => $schemas,
            'status' => $status,
        ];
    }

    private function normalizePath(string $path): string
    {
        $trimmed = '/'.trim($path, '/');

        return $trimmed === '/' ? '/' : rtrim($trimmed, '/');
    }

    private function isPrivateAppPath(string $path): bool
    {
        foreach (self::PRIVATE_PREFIXES as $prefix) {
            if ($path === $prefix || str_starts_with($path, $prefix.'/')) {
                return true;
            }
        }

        return false;
    }

    private function absoluteImageUrl(?string $url, string $baseUrl, string $fallback): string
    {
        $candidate = trim((string) $url);
        if ($candidate === '') {
            return $fallback;
        }

        if (str_starts_with($candidate, 'http://') || str_starts_with($candidate, 'https://')) {
            return $candidate;
        }

        return $baseUrl.'/'.ltrim($candidate, '/');
    }

    /**
     * @return Collection<int, BlogPost>
     */
    private function publishedBlogPosts(): Collection
    {
        try {
            return BlogPost::query()
                ->where('status', 'published')
                ->whereNotNull('slug')
                ->orderByDesc('published_at')
                ->get(['slug', 'published_at', 'updated_at']);
        } catch (Throwable) {
            return collect();
        }
    }

    /**
     * @return array<string, mixed>
     */
    private function organizationSchema(string $baseUrl): array
    {
        return [
            '@context' => 'https://schema.org',
            '@type' => 'Organization',
            'name' => 'ShiftBridge',
            'url' => $baseUrl.'/',
            'logo' => $baseUrl.'/og-image.png',
            'description' => 'On-demand shift staffing marketplace connecting verified workers and employers.',
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function websiteSchema(string $baseUrl): array
    {
        return [
            '@context' => 'https://schema.org',
            '@type' => 'WebSite',
            'name' => 'ShiftBridge',
            'url' => $baseUrl.'/',
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function organizationRef(string $baseUrl): array
    {
        return [
            '@type' => 'Organization',
            'name' => 'ShiftBridge',
            'logo' => [
                '@type' => 'ImageObject',
                'url' => $baseUrl.'/og-image.png',
            ],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function faqSchema(bool $employer): array
    {
        $items = $employer ? [
            ['How do I post a shift?', 'Create an employer account, then click "Post a Shift." Fill in details like role, hours, location, pay rate, and any requirements. Your shift will be live within minutes.'],
            ['How much does it cost to post shifts?', 'Posting shifts is free. We charge a platform fee (12-15% depending on your plan) only when a worker completes a shift. No hidden fees.'],
            ['How are workers verified?', 'All workers undergo identity verification and background checks. We also verify certifications and track ratings from previous employers.'],
            ['Can I request specific workers?', 'Yes! You can build a favorites list and request specific workers for future shifts. They\'ll be notified first when you post matching shifts.'],
            ['What if a worker doesn\'t show up?', 'No-shows affect worker ratings significantly. You\'re only charged for completed shifts. We can also help you find a last-minute replacement.'],
            ['How do I pay for shifts?', 'Add your payment method to your account. After a shift is completed, we\'ll charge your card and handle payment to the worker automatically.'],
            ['Can I cancel a shift?', 'Yes, you can cancel shifts. To avoid fees, cancel at least 24 hours before the shift starts. Workers who accepted will be notified immediately.'],
        ] : [
            ['How do I sign up as a worker?', 'Simply click "Find Work" on our homepage and create your free account. You\'ll need to provide basic information, upload your ID for verification, and list your skills and availability.'],
            ['How much does it cost to use ShiftBridge?', 'ShiftBridge is completely free for workers. You keep 100% of your earnings minus standard payment processing fees (around 2-3%).'],
            ['How quickly do I get paid?', 'Once your shift is completed and confirmed, payment is processed within 24 hours directly to your connected bank account via Stripe.'],
            ['What types of shifts are available?', 'We have shifts across various industries including hospitality, events, warehousing, retail, healthcare, and more. Use filters to find shifts that match your skills and preferences.'],
            ['Can I cancel a shift I\'ve accepted?', 'Yes, but please provide as much notice as possible. Frequent last-minute cancellations may affect your rating and future opportunities.'],
            ['How does the rating system work?', 'After each shift, employers rate workers on reliability, professionalism, and skill. Higher ratings lead to priority matching and more shift opportunities.'],
            ['What is the referral program?', 'Earn money by referring friends! When someone signs up using your referral code and completes their first shift, you both receive a bonus.'],
        ];

        return [
            '@context' => 'https://schema.org',
            '@type' => 'FAQPage',
            'mainEntity' => array_map(
                static fn (array $pair): array => [
                    '@type' => 'Question',
                    'name' => $pair[0],
                    'acceptedAnswer' => [
                        '@type' => 'Answer',
                        'text' => $pair[1],
                    ],
                ],
                $items
            ),
        ];
    }
}
