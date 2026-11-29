/*
 * Sanitizes rich-text post HTML. Runs when a post is saved AND when it is
 * shown, so a post can never carry scripts, event handlers, frames, forms,
 * or layout-breaking CSS. Only the formatting the editor can produce is kept.
 *
 * Browser-only (DOMPurify needs a DOM). The real backend should run the same
 * allowlist on the server when it accepts a post.
 */

import DOMPurify from "dompurify";

const TAGS = [
  "p", "br", "h1", "h2", "h3", "h4", "strong", "b", "em", "i", "u", "s", "del", "sub", "sup", "code", "pre",
  "blockquote", "ul", "ol", "li", "hr", "a", "img", "span", "mark", "table", "colgroup", "col", "thead", "tbody",
  "tr", "th", "td", "details", "summary", "div", "label", "input", "ruby", "rt", "rp", "time",
];

const ATTRS = [
  "href", "src", "alt", "title", "width", "height", "style", "colspan", "rowspan", "colwidth", "start", "type",
  "checked", "data-type", "data-checked", "data-color", "class", "datetime",
  // editor blocks (see components/forum/editor/extensions.ts)
  "data-callout", "data-title", "data-float", "data-variant", "data-indent", "data-first-line", "data-spoiler",
  "data-embed", "data-src", "data-latex", "data-author", "data-post", "data-thread", "data-id", "data-label",
];

const COLOR = /^(#[0-9a-f]{3,8}|rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*(,\s*(0|1|0?\.\d+)\s*)?\))$/i;
const STYLES: Record<string, RegExp> = {
  color: COLOR,
  "background-color": COLOR,
  "text-align": /^(left|right|center|justify)$/,
  "font-size": /^\d{1,2}(\.\d{1,4})?em$/,
  // Family names (letters, digits, spaces, hyphens; optionally quoted) or
  // loaded post fonts. Nothing that could point at a URL.
  "font-family": /^(var\(--pf-[a-z0-9]+\)|"[\w -]{1,40}"|[\w -]{1,40})(,\s*(var\(--pf-[a-z0-9]+\)|"[\w -]{1,40}"|[\w -]{1,40})){0,5}$/i,
  width: /^\d{1,4}px$/,
  height: /^\d{1,4}px$/,
  "min-width": /^\d{1,5}px$/,
  "text-shadow": /^((rgba?\([\d\s.,]+\)|#[0-9a-f]{3,8}) 0px 0px [\d.]+em(, )?){1,2}$/i,
};

const SAFE_IMG = /^(https?:\/\/|data:image\/(png|jpe?g|webp|gif);base64,)/i;
const SAFE_HREF = /^(https?:\/\/|mailto:|#)/i;

let configured = false;
function setup() {
  if (configured) return;
  configured = true;
  DOMPurify.addHook("afterSanitizeAttributes", (node) => {
    const el = node as HTMLElement;
    // Keep only allowlisted CSS properties with allowlisted values.
    if (el.hasAttribute?.("style")) {
      const kept: string[] = [];
      for (const [prop, ok] of Object.entries(STYLES)) {
        const v = el.style.getPropertyValue(prop).trim();
        if (v && ok.test(v)) kept.push(`${prop}: ${v}`);
      }
      if (kept.length) el.setAttribute("style", kept.join("; "));
      else el.removeAttribute("style");
    }
    if (el.tagName === "A") {
      const href = el.getAttribute("href") ?? "";
      if (!SAFE_HREF.test(href)) el.removeAttribute("href");
      el.setAttribute("target", "_blank");
      el.setAttribute("rel", "noopener noreferrer nofollow ugc");
    }
    if (el.tagName === "IMG") {
      const src = el.getAttribute("src") ?? "";
      if (!SAFE_IMG.test(src)) el.removeAttribute("src");
      el.setAttribute("loading", "lazy");
    }
    // Classes: only a code block's language label survives.
    if (el.hasAttribute?.("class")) {
      const lang = el.tagName === "CODE" ? el.getAttribute("class")!.match(/(^|\s)(language-[\w+#-]{1,30})(\s|$)/)?.[2] : null;
      if (lang) el.setAttribute("class", lang);
      else el.removeAttribute("class");
    }
    if (el.hasAttribute?.("datetime") && (el.tagName !== "TIME" || Number.isNaN(Date.parse(el.getAttribute("datetime")!)))) {
      el.removeAttribute("datetime");
    }
    if (el.hasAttribute?.("data-indent") && !/^[1-8]$/.test(el.getAttribute("data-indent")!)) el.removeAttribute("data-indent");
    if (el.tagName === "INPUT") {
      el.setAttribute("type", "checkbox"); // task-list boxes are the only inputs
    }
  });
}

/** Clean post HTML. `forDisplay` also makes task-list checkboxes read-only. */
export function sanitizePostHtml(html: string, forDisplay = false): string {
  if (typeof window === "undefined") return "";
  setup();
  const clean = DOMPurify.sanitize(html, {
    ALLOWED_TAGS: TAGS,
    ALLOWED_ATTR: [...ATTRS, "target", "rel", "loading"],
    ALLOW_DATA_ATTR: false,
  });
  return forDisplay ? clean.replace(/<input /g, '<input disabled ') : clean;
}

/** Words in a rich-text post. */
export function countWordsHtml(html: string): number {
  const text = html
    .replace(/<(br|\/p|\/h\d|\/li|\/td|\/th|\/div|\/summary|\/blockquote)[^>]*>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&(#39|apos|rsquo);/g, "'")
    .replace(/&[a-z#0-9]+;/gi, " ");
  return (text.match(/[\p{L}\p{N}'’-]+/gu) ?? []).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
}

/** True when the HTML has no visible content (text or images). */
export function isEmptyHtml(html: string): boolean {
  return !/<(img|hr|table)\b/i.test(html) && !html.replace(/<[^>]+>/g, "").replace(/&nbsp;|\s/g, "");
}
