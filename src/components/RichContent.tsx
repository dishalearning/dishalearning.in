'use client';

import { useMemo } from 'react';
import { renderInlineMarkdownHtml, renderMarkdownHtml } from '@/lib/markdown';

interface RichContentProps {
  content: string;
  inline?: boolean;
  className?: string;
}

export function RichContent({
  content,
  inline = false,
  className = '',
}: RichContentProps) {
  const html = useMemo(
    () => (inline ? renderInlineMarkdownHtml(content) : renderMarkdownHtml(content)),
    [content, inline]
  );

  if (inline) {
    return (
      <span
        className={`md-inline ${className}`.trim()}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }

  return (
    <div
      className={`md-content ${className}`.trim()}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
