export interface SeoPayload {
  title: string;
  description: string;
  canonical: string;
  robots: string;
  image?: string;
  ogType?: 'website' | 'article';
}

const DEFAULT_DESCRIPTION =
  'ShiftBridge connects verified workers with employers for on-demand shifts, GPS attendance tracking, and fast payouts within 24 hours.';

const PUBLIC_SEO: Record<string, { title: string; description: string }> = {
  '/': {
    title: 'ShiftBridge — On-Demand Shift Staffing & Workforce Platform',
    description: DEFAULT_DESCRIPTION,
  },
  '/how-it-works': {
    title: 'How ShiftBridge Works — For Workers & Employers | ShiftBridge',
    description:
      'Learn how ShiftBridge matches verified shift workers with employers in minutes, tracks GPS check-in and check-out, and automates secure payouts.',
  },
  '/pricing': {
    title: 'Pricing — Simple, Transparent Shift Staffing Fees | ShiftBridge',
    description:
      'Free for workers. Transparent per-shift platform pricing for employers with verified talent, automated invoicing, and zero hidden fees.',
  },
  '/enterprise': {
    title: 'Enterprise Workforce & Shift Management Solutions | ShiftBridge',
    description:
      'Scale multi-location shift staffing with dedicated support, custom SLA, bulk scheduling, compliance tracking, and automated payroll workflows.',
  },
  '/about': {
    title: 'About ShiftBridge — Building Bridges to Better Shift Work',
    description:
      "Discover ShiftBridge's mission to empower flexible shift workers and help businesses fill critical shifts reliably.",
  },
  '/careers': {
    title: 'Careers at ShiftBridge — Join Our Team',
    description:
      'Explore open roles at ShiftBridge and help build the modern workforce marketplace connecting workers and employers.',
  },
  '/contact': {
    title: 'Contact ShiftBridge — Support & Sales Inquiries',
    description:
      'Get in touch with the ShiftBridge team for worker support, employer onboarding, or enterprise staffing inquiries.',
  },
  '/blog': {
    title: 'ShiftBridge Blog — Workforce, Staffing & Shift Insights',
    description:
      'Read guides, industry trends, and tips on flexible shift work, workforce scheduling, and retention from ShiftBridge.',
  },
  '/faq': {
    title: 'Frequently Asked Questions (FAQ) | ShiftBridge',
    description:
      'Answers to common questions for workers and employers about ShiftBridge verification, shift matching, cancellations, and Stripe payouts.',
  },
  '/privacy': {
    title: 'Privacy Policy | ShiftBridge',
    description:
      'Read how ShiftBridge collects, uses, and protects personal data for workers, employers, and platform visitors.',
  },
  '/terms': {
    title: 'Terms of Service | ShiftBridge',
    description:
      'Review the ShiftBridge Terms of Service governing platform access, shift bookings, verification, and payments.',
  },
  '/cookies': {
    title: 'Cookie Policy | ShiftBridge',
    description:
      'Learn how ShiftBridge uses essential and functional cookies to keep the platform secure and responsive.',
  },
};

const NOINDEX_TITLES: Record<string, string> = {
  '/auth': 'Sign In or Create Account | ShiftBridge',
  '/forgot-password': 'Forgot Password | ShiftBridge',
  '/reset-password': 'Reset Password | ShiftBridge',
  '/reset-mfa': 'Reset Multi-Factor Authentication | ShiftBridge',
  '/admin/login': 'Admin Sign In | ShiftBridge',
  '/admin/forgot-password': 'Admin Password Recovery | ShiftBridge',
};

function normalizePath(pathname: string): string {
  if (!pathname || pathname === '/') {
    return '/';
  }
  return pathname.replace(/\/+$/, '') || '/';
}

function setMetaTag(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setCanonical(url: string): void {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', url);
}

/**
 * Resolve route SEO metadata for client-side React Router navigation.
 */
export function resolveClientSeo(pathname: string, search = ''): SeoPayload {
  const origin = window.location.origin;
  const path = normalizePath(pathname);
  const defaultImage = `${origin}/og-image.png`;

  const publicEntry = PUBLIC_SEO[path];
  if (publicEntry) {
    const params = new URLSearchParams(search);
    const canonical =
      path === '/faq' && params.get('type') === 'employer'
        ? `${origin}/faq?type=employer`
        : `${origin}${path}`;

    return {
      title: publicEntry.title,
      description: publicEntry.description,
      canonical,
      robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
      image: defaultImage,
      ogType: 'website',
    };
  }

  if (path.startsWith('/blog/')) {
    return {
      title: 'ShiftBridge Blog',
      description: PUBLIC_SEO['/blog'].description,
      canonical: `${origin}${path}`,
      robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
      image: defaultImage,
      ogType: 'article',
    };
  }

  if (NOINDEX_TITLES[path]) {
    return {
      title: NOINDEX_TITLES[path],
      description: 'Access your ShiftBridge account.',
      canonical: `${origin}${path}`,
      robots: 'noindex, nofollow',
      image: defaultImage,
      ogType: 'website',
    };
  }

  if (
    path === '/worker' ||
    path.startsWith('/worker/') ||
    path === '/employer' ||
    path.startsWith('/employer/') ||
    path === '/admin' ||
    path.startsWith('/admin/')
  ) {
    return {
      title: 'ShiftBridge Portal',
      description: 'Manage shifts, attendance, and payouts on ShiftBridge.',
      canonical: `${origin}${path}`,
      robots: 'noindex, nofollow',
      image: defaultImage,
      ogType: 'website',
    };
  }

  return {
    title: 'Page Not Found | ShiftBridge',
    description: 'The requested page could not be found on ShiftBridge.',
    canonical: `${origin}${path}`,
    robots: 'noindex, nofollow',
    image: defaultImage,
    ogType: 'website',
  };
}

/**
 * Apply document title, canonical URL, robots directive, and Open Graph/Twitter tags.
 */
export function applyDocumentSeo(payload: SeoPayload): void {
  const image = payload.image || `${window.location.origin}/og-image.png`;
  const ogType = payload.ogType || 'website';

  document.title = payload.title;
  setCanonical(payload.canonical);
  setMetaTag('name', 'description', payload.description);
  setMetaTag('name', 'robots', payload.robots);

  setMetaTag('property', 'og:type', ogType);
  setMetaTag('property', 'og:title', payload.title);
  setMetaTag('property', 'og:description', payload.description);
  setMetaTag('property', 'og:url', payload.canonical);
  setMetaTag('property', 'og:image', image);

  setMetaTag('name', 'twitter:title', payload.title);
  setMetaTag('name', 'twitter:description', payload.description);
  setMetaTag('name', 'twitter:image', image);
}
