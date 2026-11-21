import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { apiClient, getApiErrorMessage, unwrapData } from '@/api/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Save, Upload, Eye, Calendar, Loader2, Image as ImageIcon } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface BlogPost {
  id?: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  featured_image_url: string | null;
  category: string;
  status: 'draft' | 'published' | 'scheduled';
  scheduled_for: string | null;
}

const CATEGORIES = [
  'Industry Trends',
  'Worker Tips',
  'Employer Tips',
  'Product Updates',
  'Company News',
  'General'
];

export const BlogEditor = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [post, setPost] = useState<BlogPost>({
    title: '',
    slug: '',
    excerpt: '',
    content: '',
    featured_image_url: null,
    category: 'General',
    status: 'draft',
    scheduled_for: null
  });

  useEffect(() => {
    if (id) {
      fetchPost();
    }
  }, [id]);

  const fetchPost = async () => {
    setIsLoading(true);
    try {
      const data = unwrapData<BlogPost[]>(await apiClient.get('/admin/blog')) || [];
      const found = data.find((p) => p.id === id);
      if (!found) {
        toast({ title: 'Error loading post', description: 'Post not found', variant: 'destructive' });
        navigate('/admin/blog');
      } else {
        setPost({
          id: found.id,
          title: found.title,
          slug: found.slug,
          excerpt: found.excerpt || '',
          content: found.content,
          featured_image_url: found.featured_image_url,
          category: found.category,
          status: found.status as 'draft' | 'published' | 'scheduled',
          scheduled_for: found.scheduled_for
        });
      }
    } catch (error) {
      toast({ title: 'Error loading post', description: getApiErrorMessage(error), variant: 'destructive' });
      navigate('/admin/blog');
    }
    setIsLoading(false);
  };

  const generateSlug = (title: string) => {
    return title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  };

  const handleTitleChange = (title: string) => {
    setPost(prev => ({
      ...prev,
      title,
      slug: prev.id ? prev.slug : generateSlug(title)
    }));
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
      });
      setPost(prev => ({ ...prev, featured_image_url: dataUrl }));
      toast({ title: 'Image uploaded successfully' });
    } catch (error) {
      toast({ title: 'Upload failed', description: getApiErrorMessage(error), variant: 'destructive' });
    }
    setIsUploading(false);
  };

  const handleSave = async (publishNow = false) => {
    if (!post.title.trim() || !post.content.trim()) {
      toast({ title: 'Missing fields', description: 'Title and content are required', variant: 'destructive' });
      return;
    }

    setIsSaving(true);
    const authorName = profile ? `${profile.first_name} ${profile.last_name}` : 'Admin';

    const postData = {
      title: post.title,
      slug: post.slug,
      excerpt: post.excerpt,
      content: post.content,
      featured_image_url: post.featured_image_url,
      category: post.category,
      status: publishNow ? 'published' : post.status,
      scheduled_for: post.status === 'scheduled' ? post.scheduled_for : null,
      published_at: publishNow ? new Date().toISOString() : null,
      author_id: user?.id,
      author_name: authorName
    };

    try {
      if (post.id) {
        unwrapData(await apiClient.put(`/admin/blog/${post.id}`, postData));
      } else {
        unwrapData(await apiClient.post('/admin/blog', postData));
      }
      toast({ title: publishNow ? 'Post published!' : 'Post saved!' });
      navigate('/admin/blog');
    } catch (error) {
      toast({ title: 'Save failed', description: getApiErrorMessage(error), variant: 'destructive' });
    }
    setIsSaving(false);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-accent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Button variant="ghost" onClick={() => navigate('/admin/blog')}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Blog Posts
        </Button>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setShowPreview(!showPreview)}>
            <Eye className="w-4 h-4 mr-2" />
            {showPreview ? 'Edit' : 'Preview'}
          </Button>
          <Button variant="outline" onClick={() => handleSave(false)} disabled={isSaving}>
            <Save className="w-4 h-4 mr-2" />
            Save Draft
          </Button>
          <Button onClick={() => handleSave(true)} disabled={isSaving}>
            {isSaving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            Publish Now
          </Button>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          {showPreview ? (
            <Card>
              <CardContent className="pt-6">
                <article className="prose prose-lg max-w-none dark:prose-invert">
                  <h1>{post.title || 'Untitled Post'}</h1>
                  {post.featured_image_url && (
                    <img src={post.featured_image_url} alt={post.title} className="rounded-lg" />
                  )}
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{post.content}</ReactMarkdown>
                </article>
              </CardContent>
            </Card>
          ) : (
            <>
              <div className="space-y-2">
                <Label htmlFor="title">Title</Label>
                <Input
                  id="title"
                  placeholder="Enter post title..."
                  value={post.title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  className="text-lg font-semibold"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="slug">URL Slug</Label>
                <Input
                  id="slug"
                  placeholder="post-url-slug"
                  value={post.slug}
                  onChange={(e) => setPost(prev => ({ ...prev, slug: e.target.value }))}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="excerpt">Excerpt</Label>
                <Textarea
                  id="excerpt"
                  placeholder="Brief summary for previews..."
                  value={post.excerpt}
                  onChange={(e) => setPost(prev => ({ ...prev, excerpt: e.target.value }))}
                  rows={2}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="content">Content (Markdown supported)</Label>
                <Textarea
                  id="content"
                  placeholder="Write your blog post content here... (supports **bold**, *italic*, # headings, - lists, and more)"
                  value={post.content}
                  onChange={(e) => setPost(prev => ({ ...prev, content: e.target.value }))}
                  rows={20}
                  className="font-mono"
                />
              </div>
            </>
          )}
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Featured Image</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {post.featured_image_url ? (
                <div className="relative">
                  <img
                    src={post.featured_image_url}
                    alt="Featured"
                    className="w-full rounded-lg object-cover aspect-video"
                  />
                  <Button
                    variant="destructive"
                    size="sm"
                    className="absolute top-2 right-2"
                    onClick={() => setPost(prev => ({ ...prev, featured_image_url: null }))}
                  >
                    Remove
                  </Button>
                </div>
              ) : (
                <div className="border-2 border-dashed border-border rounded-lg p-8 text-center">
                  <ImageIcon className="w-10 h-10 mx-auto text-muted-foreground mb-2" />
                  <p className="text-sm text-muted-foreground mb-4">No image selected</p>
                </div>
              )}
              <Label htmlFor="image-upload" className="cursor-pointer">
                <div className="flex items-center justify-center gap-2 px-4 py-2 border border-input rounded-md hover:bg-accent/10 transition-colors">
                  {isUploading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Upload className="w-4 h-4" />
                  )}
                  <span>{isUploading ? 'Uploading...' : 'Upload Image'}</span>
                </div>
                <input
                  id="image-upload"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleImageUpload}
                  disabled={isUploading}
                />
              </Label>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Post Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Category</Label>
                <Select
                  value={post.category}
                  onValueChange={(value) => setPost(prev => ({ ...prev, category: value }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map(cat => (
                      <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Status</Label>
                <Select
                  value={post.status}
                  onValueChange={(value: 'draft' | 'published' | 'scheduled') => 
                    setPost(prev => ({ ...prev, status: value }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="scheduled">Scheduled</SelectItem>
                    <SelectItem value="published">Published</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {post.status === 'scheduled' && (
                <div className="space-y-2">
                  <Label htmlFor="schedule-date">Schedule For</Label>
                  <Input
                    id="schedule-date"
                    type="datetime-local"
                    value={post.scheduled_for?.slice(0, 16) || ''}
                    onChange={(e) => setPost(prev => ({ 
                      ...prev, 
                      scheduled_for: new Date(e.target.value).toISOString() 
                    }))}
                  />
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};
