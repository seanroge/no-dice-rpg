"use client";

import "katex/dist/katex.min.css";
import { useMemo } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { sanitizePostHtml } from "@/lib/forum/html";
import { onPostClick, renderPostHtml } from "@/lib/forum/render";

/**
 * Renders a post. Rich-text (HTML) posts are run through the sanitizer's
 * allowlist and then given their interactive form (tabs, embeds, maths…).
 * Older markdown posts never render raw HTML. Both use the same .post-body
 * styles as the editor, so a post looks exactly as it did while written.
 */
export default function PostBody({ body, format, idPrefix }: { body: string; format?: "html" | "markdown"; idPrefix?: string }) {
  const html = useMemo(() => (format === "html" ? renderPostHtml(sanitizePostHtml(body, true), { idPrefix }) : null), [body, format, idPrefix]);

  if (html !== null) return <div className="post-body" onClick={onPostClick} dangerouslySetInnerHTML={{ __html: html }} />;

  return (
    <div className="post-body">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children }) => (
            <a href={href} target="_blank" rel="noopener noreferrer nofollow ugc">
              {children}
            </a>
          ),
          img: ({ src, alt }) => (
            <a href={typeof src === "string" ? src : undefined} target="_blank" rel="noopener noreferrer nofollow ugc">
              [image: {alt || "link"}]
            </a>
          ),
        }}
      >
        {body}
      </ReactMarkdown>
    </div>
  );
}
