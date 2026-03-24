import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { cn } from '@/lib/utils';

interface MarkdownProps {
  content: string;
  className?: string;
}

export function Markdown({ content, className }: MarkdownProps) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      className={cn("prose prose-invert max-w-none break-words", className)}
      components={{
        a: ({ node, ...props }) => (
          <a target="_blank" rel="noopener noreferrer" className="text-primary hover:text-primary/80 underline underline-offset-4" {...props} />
        ),
      }}
    >
      {content}
    </ReactMarkdown>
  );
}
