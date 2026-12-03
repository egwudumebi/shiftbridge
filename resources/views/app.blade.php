@php
    $appName = config('app.name', 'ShiftBridge');
    $baseUrl = rtrim((string) config('app.url', request()->getSchemeAndHttpHost()), '/');
    $seo = $seo ?? [];
    $seoTitle = $seo['title'] ?? $appName.' — On-Demand Shift Staffing & Workforce Platform';
    $seoDescription = $seo['description'] ?? 'ShiftBridge connects verified workers with employers for on-demand shifts, attendance, and secure payouts.';
    $seoCanonical = $seo['canonical'] ?? $baseUrl.'/';
    $seoRobots = $seo['robots'] ?? 'index, follow';
    $seoImage = $seo['image'] ?? $baseUrl.'/og-image.png';
    $seoOgType = $seo['og_type'] ?? 'website';
    $seoArticle = $seo['article'] ?? [];
    $seoSchemas = $seo['schemas'] ?? [];
@endphp
<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <meta name="csrf-token" content="{{ csrf_token() }}">
        <title>{{ $seoTitle }}</title>
        <meta name="description" content="{{ $seoDescription }}">
        <meta name="robots" content="{{ $seoRobots }}">
        <meta name="theme-color" content="#0f172a">
        <link rel="canonical" href="{{ $seoCanonical }}">

        <meta property="og:site_name" content="{{ $appName }}">
        <meta property="og:locale" content="en_US">
        <meta property="og:type" content="{{ $seoOgType }}">
        <meta property="og:title" content="{{ $seoTitle }}">
        <meta property="og:description" content="{{ $seoDescription }}">
        <meta property="og:url" content="{{ $seoCanonical }}">
        <meta property="og:image" content="{{ $seoImage }}">
        <meta property="og:image:width" content="1200">
        <meta property="og:image:height" content="630">
        <meta property="og:image:alt" content="{{ $seoTitle }}">
@if ($seoOgType === 'article')
@if (!empty($seoArticle['published_time']))
        <meta property="article:published_time" content="{{ $seoArticle['published_time'] }}">
@endif
@if (!empty($seoArticle['modified_time']))
        <meta property="article:modified_time" content="{{ $seoArticle['modified_time'] }}">
@endif
@if (!empty($seoArticle['author']))
        <meta property="article:author" content="{{ $seoArticle['author'] }}">
@endif
@if (!empty($seoArticle['section']))
        <meta property="article:section" content="{{ $seoArticle['section'] }}">
@endif
@endif

        <meta name="twitter:card" content="summary_large_image">
        <meta name="twitter:title" content="{{ $seoTitle }}">
        <meta name="twitter:description" content="{{ $seoDescription }}">
        <meta name="twitter:image" content="{{ $seoImage }}">

        <link rel="icon" type="image/svg+xml" href="/favicon.svg">
        <link rel="alternate icon" href="/favicon.ico">
        <link rel="preconnect" href="https://fonts.googleapis.com">
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet">
@foreach ($seoSchemas as $schema)
        <script type="application/ld+json">{!! json_encode($schema, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) !!}</script>
@endforeach
        @viteReactRefresh
        @vite(['resources/js/src/main.tsx'])
    </head>
    <body class="antialiased">
        <div id="root"></div>
    </body>
</html>
