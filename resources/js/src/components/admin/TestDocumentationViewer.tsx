import { useState, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Loader2 } from 'lucide-react';

// Import the markdown file as raw text
import testDocContent from '@/docs/TEST_DOCUMENTATION.md?raw';

export const TestDocumentationViewer = () => {
  const [content, setContent] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Use the imported content directly
    setContent(testDocContent);
    setIsLoading(false);
  }, []);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-2 text-muted-foreground">Loading documentation...</span>
      </div>
    );
  }

  return (
    <ScrollArea className="h-[calc(100vh-300px)]">
      <div className="prose prose-sm dark:prose-invert max-w-none p-4">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            // Custom table styling
            table: ({ children }) => (
              <div className="overflow-x-auto my-4">
                <table className="min-w-full text-sm border border-border">
                  {children}
                </table>
              </div>
            ),
            thead: ({ children }) => (
              <thead className="bg-secondary/50">{children}</thead>
            ),
            th: ({ children }) => (
              <th className="px-3 py-2 text-left font-semibold border-b border-border">
                {children}
              </th>
            ),
            td: ({ children }) => (
              <td className="px-3 py-2 border-t border-border">{children}</td>
            ),
            // Custom heading styling
            h1: ({ children }) => (
              <h1 className="text-2xl font-bold text-foreground mb-4 mt-6">
                {children}
              </h1>
            ),
            h2: ({ children }) => (
              <h2 className="text-xl font-bold text-foreground border-b border-border pb-2 mb-4 mt-8">
                {children}
              </h2>
            ),
            h3: ({ children }) => (
              <h3 className="text-lg font-semibold text-foreground mb-2 mt-6">
                {children}
              </h3>
            ),
            h4: ({ children }) => (
              <h4 className="text-base font-semibold text-foreground mb-2 mt-4">
                {children}
              </h4>
            ),
            // Custom code styling
            code: ({ children, className }) => {
              const isInline = !className;
              return isInline ? (
                <code className="bg-secondary/50 px-1.5 py-0.5 rounded text-sm font-mono">
                  {children}
                </code>
              ) : (
                <code className={className}>{children}</code>
              );
            },
            // Custom list styling
            ul: ({ children }) => (
              <ul className="list-disc list-inside space-y-1 my-2 text-muted-foreground">
                {children}
              </ul>
            ),
            ol: ({ children }) => (
              <ol className="list-decimal list-inside space-y-1 my-2 text-muted-foreground">
                {children}
              </ol>
            ),
            // Custom paragraph styling
            p: ({ children }) => (
              <p className="text-muted-foreground my-2">{children}</p>
            ),
            // Custom link styling
            a: ({ children, href }) => (
              <a
                href={href}
                className="text-primary hover:underline"
              >
                {children}
              </a>
            ),
            // Horizontal rule
            hr: () => <hr className="my-6 border-border" />,
            // Strong/bold text
            strong: ({ children }) => (
              <strong className="font-semibold text-foreground">{children}</strong>
            ),
          }}
        >
          {content}
        </ReactMarkdown>
      </div>
    </ScrollArea>
  );
};
