/*
 * Turns sanitized post HTML into its finished, readable form. Runs in the
 * browser after sanitizePostHtml(), so everything it adds (iframes, KaTeX,
 * highlighted code, tab buttons) is generated here from validated values,
 * not taken from the post.
 */
import hljs from "highlight.js/lib/common";
import katex from "katex";
import { CALLOUTS, formatLocalTime } from "./blocks";
import { embedHtml } from "./embeds";

/** Stable ids for headings, so links like #h-the-crossing work. Shared with the editor's link picker. */
export function headingSlugger() {
  const seen = new Map<string, number>();
  return (text: string) => {
    const base = "h-" + (text.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "").slice(0, 60) || "section");
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    return n ? `${base}-${n + 1}` : base;
  };
}

const ID = /^[\w-]{1,64}$/;

export function renderPostHtml(clean: string, opts: { idPrefix?: string } = {}): string {
  if (typeof window === "undefined" || !clean) return clean;
  const doc = new DOMParser().parseFromString(`<div id="root">${clean}</div>`, "text/html");
  const root = doc.getElementById("root")!;
  const prefix = opts.idPrefix ? `${opts.idPrefix}-` : "";

  // Heading anchors (+ table of contents)
  const slug = headingSlugger();
  const heads = [...root.querySelectorAll<HTMLElement>("h1, h2, h3, h4")].map((h) => {
    h.id = prefix + slug(h.textContent ?? "");
    return { id: h.id, level: Number(h.tagName[1]), text: h.textContent ?? "" };
  });
  root.querySelectorAll<HTMLElement>('div[data-type="toc"]').forEach((toc) => {
    toc.className = "toc-box";
    const title = doc.createElement("p");
    title.className = "toc-title";
    title.textContent = "Contents";
    const ol = doc.createElement("ol");
    for (const h of heads) {
      const li = doc.createElement("li");
      li.className = `toc-l${h.level}`;
      const a = doc.createElement("a");
      a.href = `#${h.id}`;
      a.textContent = h.text;
      li.append(a);
      ol.append(li);
    }
    toc.replaceChildren(title, ...(heads.length ? [ol] : []));
  });
  // Same-post anchor links point at the prefixed heading ids.
  if (prefix) {
    root.querySelectorAll<HTMLAnchorElement>('a[href^="#h-"]').forEach((a) => {
      a.setAttribute("href", `#${prefix}${a.getAttribute("href")!.slice(1)}`);
      a.removeAttribute("target");
    });
  } else {
    root.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((a) => a.removeAttribute("target"));
  }

  // Boxes: visible title
  root.querySelectorAll<HTMLElement>("div[data-callout]").forEach((box) => {
    const t = doc.createElement("div");
    t.className = "callout-title";
    t.textContent = box.getAttribute("data-title") || CALLOUTS.find((c) => c.key === box.getAttribute("data-callout"))?.label || "";
    if (t.textContent) box.prepend(t);
  });

  // Tabs: buttons + panels
  root.querySelectorAll<HTMLElement>('div[data-type="tabs"]').forEach((tabs, ti) => {
    const panels = [...tabs.children].filter((c) => c.getAttribute("data-type") === "tab") as HTMLElement[];
    const bar = doc.createElement("div");
    bar.setAttribute("role", "tablist");
    bar.className = "tab-bar";
    panels.forEach((p, i) => {
      const id = `${prefix}tab-${ti}-${i}`;
      p.id = id;
      p.setAttribute("role", "tabpanel");
      if (i) p.hidden = true;
      const b = doc.createElement("button");
      b.type = "button";
      b.setAttribute("role", "tab");
      b.setAttribute("aria-controls", id);
      b.setAttribute("aria-selected", String(i === 0));
      b.textContent = p.getAttribute("data-title") || `Tab ${i + 1}`;
      bar.append(b);
    });
    tabs.prepend(bar);
  });

  // Media embeds, rebuilt from validated values
  root.querySelectorAll<HTMLElement>("div[data-embed]").forEach((el) => {
    const html = embedHtml(el.getAttribute("data-embed") ?? "", el.getAttribute("data-src") ?? "");
    if (html) {
      el.className = "embed-frame";
      el.innerHTML = html;
    } else el.remove();
  });

  // Math
  root.querySelectorAll<HTMLElement>('[data-type="inline-math"], [data-type="block-math"]').forEach((el) => {
    const display = el.getAttribute("data-type") === "block-math";
    try {
      el.innerHTML = katex.renderToString(el.getAttribute("data-latex") ?? "", { throwOnError: false, displayMode: display, trust: false });
    } catch {
      el.textContent = el.getAttribute("data-latex");
    }
  });

  // Code highlighting
  root.querySelectorAll<HTMLElement>("pre > code").forEach((code) => {
    const lang = code.className.match(/language-([\w+#-]+)/)?.[1];
    const text = code.textContent ?? "";
    try {
      const res = lang && hljs.getLanguage(lang) ? hljs.highlight(text, { language: lang }) : null;
      if (res) {
        code.innerHTML = res.value;
        code.classList.add("hljs");
        code.parentElement?.setAttribute("data-lang", lang!);
      }
    } catch {}
  });

  // Times in the reader's own timezone
  root.querySelectorAll<HTMLTimeElement>("time[datetime]").forEach((t) => {
    t.textContent = formatLocalTime(t.getAttribute("datetime") ?? "");
    t.className = "local-time";
    t.title = "Shown in your timezone";
  });

  // Quote attribution header
  root.querySelectorAll<HTMLElement>("blockquote[data-author]").forEach((q) => {
    const by = doc.createElement("div");
    by.className = "quote-by";
    const post = q.getAttribute("data-post");
    const thread = q.getAttribute("data-thread");
    const name = q.getAttribute("data-author") ?? "";
    if (post && thread && ID.test(post) && ID.test(thread)) {
      const a = doc.createElement("a");
      a.href = `/forum/thread/${thread}#post-${post}`;
      a.textContent = `${name} said: ↑`;
      by.append(a);
    } else by.textContent = `${name} said:`;
    q.prepend(by);
  });

  return root.innerHTML;
}

/** Click handling for interactive bits of a rendered post (inline spoilers, tabs). */
export function onPostClick(e: React.MouseEvent<HTMLElement>) {
  const target = e.target as HTMLElement;
  const spoiler = target.closest<HTMLElement>("[data-spoiler]");
  if (spoiler && !spoiler.classList.contains("revealed")) {
    e.preventDefault();
    spoiler.classList.add("revealed");
    return;
  }
  const tab = target.closest<HTMLButtonElement>('[role="tab"]');
  if (tab) {
    const bar = tab.parentElement!;
    for (const b of bar.querySelectorAll<HTMLButtonElement>('[role="tab"]')) {
      const on = b === tab;
      b.setAttribute("aria-selected", String(on));
      const panel = bar.parentElement!.querySelector<HTMLElement>(`#${CSS.escape(b.getAttribute("aria-controls")!)}`);
      if (panel) panel.hidden = !on;
    }
  }
}
