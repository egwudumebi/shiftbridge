<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Modules\Content\Models\BlogPost;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Support\CreatesUsers;
use Tests\TestCase;

final class SeoIndexingTest extends TestCase
{
    use CreatesUsers;
    use RefreshDatabase;

    public function test_homepage_renders_seo_meta_and_structured_data(): void
    {
        config(['app.url' => 'https://shiftbridge.io']);

        $response = $this->get('/');

        $response->assertOk()
            ->assertHeader('X-Robots-Tag', 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1')
            ->assertSee('<title>ShiftBridge — On-Demand Shift Staffing &amp; Workforce Platform</title>', false)
            ->assertSee('<link rel="canonical" href="https://shiftbridge.io/">', false)
            ->assertSee('<meta property="og:image" content="https://shiftbridge.io/og-image.png">', false)
            ->assertSee('"@type":"Organization"', false)
            ->assertSee('"@type":"WebSite"', false);
    }

    public function test_faq_renders_faqpage_json_ld_for_worker_and_employer(): void
    {
        config(['app.url' => 'https://shiftbridge.io']);

        $this->get('/faq')
            ->assertOk()
            ->assertSee('<link rel="canonical" href="https://shiftbridge.io/faq">', false)
            ->assertSee('"@type":"FAQPage"', false)
            ->assertSee('How do I sign up as a worker?', false);

        $this->get('/faq?type=employer')
            ->assertOk()
            ->assertSee('<link rel="canonical" href="https://shiftbridge.io/faq?type=employer">', false)
            ->assertSee('How do I post a shift?', false);
    }

    public function test_published_blog_post_renders_article_metadata_and_draft_returns_404(): void
    {
        config(['app.url' => 'https://shiftbridge.io']);
        $author = $this->makeUser('admin');

        BlogPost::query()->create([
            'author_id' => $author->id,
            'title' => 'How to Reduce Shift No-Shows',
            'slug' => 'reduce-shift-no-shows',
            'excerpt' => 'Practical strategies to boost shift attendance.',
            'content' => 'Detailed workforce guidance.',
            'author_name' => 'ShiftBridge Team',
            'category' => 'Operations',
            'status' => 'published',
            'published_at' => now()->subDay(),
        ]);

        BlogPost::query()->create([
            'author_id' => $author->id,
            'author_name' => 'ShiftBridge Team',
            'title' => 'Unpublished Draft Article',
            'slug' => 'unpublished-draft',
            'excerpt' => 'Should not appear in sitemap or index.',
            'content' => 'Draft content.',
            'status' => 'draft',
        ]);

        $this->get('/blog/reduce-shift-no-shows')
            ->assertOk()
            ->assertSee('<title>How to Reduce Shift No-Shows | ShiftBridge Blog</title>', false)
            ->assertSee('<meta property="og:type" content="article">', false)
            ->assertSee('"@type":"BlogPosting"', false)
            ->assertSee('"@type":"BreadcrumbList"', false);

        $this->get('/blog/unpublished-draft')
            ->assertNotFound()
            ->assertHeader('X-Robots-Tag', 'noindex, follow');

        $this->get('/blog/does-not-exist')
            ->assertNotFound()
            ->assertHeader('X-Robots-Tag', 'noindex, follow');
    }

    public function test_private_and_unknown_routes_return_noindex_and_appropriate_status(): void
    {
        $this->get('/auth')
            ->assertOk()
            ->assertHeader('X-Robots-Tag', 'noindex, nofollow')
            ->assertSee('<meta name="robots" content="noindex, nofollow">', false);

        $this->get('/worker/shifts')
            ->assertOk()
            ->assertHeader('X-Robots-Tag', 'noindex, nofollow');

        $this->get('/employer/post-shift')
            ->assertOk()
            ->assertHeader('X-Robots-Tag', 'noindex, nofollow');

        $this->get('/admin')
            ->assertOk()
            ->assertHeader('X-Robots-Tag', 'noindex, nofollow');

        $this->get('/definitely-not-a-real-route')
            ->assertNotFound()
            ->assertHeader('X-Robots-Tag', 'noindex, nofollow');
    }

    public function test_robots_txt_disallows_private_paths_and_links_sitemap(): void
    {
        config(['app.url' => 'https://shiftbridge.io']);

        $response = $this->get('/robots.txt');

        $response->assertOk();
        $this->assertStringStartsWith('text/plain', (string) $response->headers->get('Content-Type'));
        $response->assertSee('Disallow: /api/', false)
            ->assertSee('Disallow: /admin', false)
            ->assertSee('Disallow: /worker', false)
            ->assertSee('Disallow: /employer', false)
            ->assertSee('Sitemap: https://shiftbridge.io/sitemap.xml', false);
    }

    public function test_sitemap_xml_lists_public_pages_and_only_published_posts(): void
    {
        config(['app.url' => 'https://shiftbridge.io']);
        $author = $this->makeUser('admin');

        BlogPost::query()->create([
            'author_id' => $author->id,
            'author_name' => 'ShiftBridge Team',
            'title' => 'Published Post',
            'slug' => 'published-post',
            'content' => 'Body',
            'status' => 'published',
            'published_at' => now()->subDay(),
        ]);

        BlogPost::query()->create([
            'author_id' => $author->id,
            'author_name' => 'ShiftBridge Team',
            'title' => 'Draft Post',
            'slug' => 'draft-post',
            'content' => 'Body',
            'status' => 'draft',
        ]);

        $response = $this->get('/sitemap.xml');

        $response->assertOk();
        $this->assertStringStartsWith('application/xml', (string) $response->headers->get('Content-Type'));
        $response->assertSee('<loc>https://shiftbridge.io/</loc>', false)
            ->assertSee('<loc>https://shiftbridge.io/pricing</loc>', false)
            ->assertSee('<loc>https://shiftbridge.io/blog/published-post</loc>', false)
            ->assertDontSee('draft-post', false)
            ->assertDontSee('/worker', false)
            ->assertDontSee('/admin', false);
    }
}
