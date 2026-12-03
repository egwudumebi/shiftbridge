import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { apiClient, unwrapData } from '@/api/client';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Calendar, User, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { applyDocumentSeo } from '@/lib/seo';

interface BlogPostData {
  id: string;
  title: string;
  content: string;
  excerpt: string | null;
  featured_image_url: string | null;
  author_name: string;
  category: string;
  published_at: string;
}

const BlogPost = () => {
  const { slug } = useParams();
  const [post, setPost] = useState<BlogPostData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchPost = async () => {
      setIsLoading(true);
      try {
        const data = unwrapData<BlogPostData>(await apiClient.get(`/blog/${slug}`));
        setPost(data);
      } catch {
        setError('Post not found');
      } finally {
        setIsLoading(false);
      }
    };

    if (slug) {
      fetchPost();
    }
  }, [slug]);

  useEffect(() => {
    if (isLoading) {
      return;
    }

    const origin = window.location.origin;
    const canonical = `${origin}/blog/${slug ?? ''}`;

    if (error || !post) {
      applyDocumentSeo({
        title: 'Post Not Found | ShiftBridge Blog',
        description: 'The requested ShiftBridge blog article could not be found.',
        canonical,
        robots: 'noindex, follow',
      });
      return;
    }

    const plainContent = post.content ? post.content.replace(/[#*_`>\[\]]/g, ' ').replace(/\s+/g, ' ').trim() : '';
    const description = (post.excerpt && post.excerpt.trim()) || plainContent.slice(0, 160) || 'Read this article on the ShiftBridge Blog.';
    const image = post.featured_image_url
      ? post.featured_image_url.startsWith('http')
        ? post.featured_image_url
        : `${origin}/${post.featured_image_url.replace(/^\/+/, '')}`
      : `${origin}/og-image.png`;

    applyDocumentSeo({
      title: `${post.title} | ShiftBridge Blog`,
      description,
      canonical,
      robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
      image,
      ogType: 'article',
    });
  }, [isLoading, error, post, slug]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="w-10 h-10 animate-spin text-accent" />
        </div>
        <Footer />
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 py-20 text-center">
          <h1 className="text-3xl font-bold text-foreground mb-4">Post Not Found</h1>
          <p className="text-muted-foreground mb-8">The blog post you're looking for doesn't exist or has been removed.</p>
          <Button asChild>
            <Link to="/blog">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Blog
            </Link>
          </Button>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <article className="py-12 lg:py-20">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto">
            <Link to="/blog" className="inline-flex items-center text-accent hover:underline mb-8">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Blog
            </Link>

            <Badge className="mb-4 bg-accent/20 text-accent">{post.category}</Badge>
            
            <h1 className="font-display text-3xl md:text-4xl lg:text-5xl font-bold text-foreground mb-6">
              {post.title}
            </h1>

            <div className="flex items-center gap-6 text-muted-foreground mb-8">
              <span className="flex items-center gap-2">
                <User className="w-4 h-4" />
                {post.author_name}
              </span>
              <span className="flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                {format(new Date(post.published_at), 'MMMM d, yyyy')}
              </span>
            </div>

            {post.featured_image_url && (
              <img
                src={post.featured_image_url}
                alt={post.title}
                className="w-full rounded-2xl mb-10 object-cover aspect-video"
              />
            )}

            <div className="prose prose-lg max-w-none dark:prose-invert prose-headings:font-display prose-a:text-accent">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{post.content}</ReactMarkdown>
            </div>
          </div>
        </div>
      </article>

      <Footer />
    </div>
  );
};

export default BlogPost;
