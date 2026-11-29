/*
 * Custom building blocks for the forum editor. Each one stores itself as
 * plain, sanitizer-friendly HTML (data-* attributes, no scripts, no inline
 * event handlers). Anything interactive (tabs, spoilers, embeds, local
 * times, the table of contents) is turned into its live form only when a
 * post is displayed, by lib/forum/render.ts.
 */
import { Blockquote } from "@tiptap/extension-blockquote";
import { HorizontalRule } from "@tiptap/extension-horizontal-rule";
import { Image } from "@tiptap/extension-image";
import { Extension, Mark, mergeAttributes, Node, type CommandProps } from "@tiptap/core";
import { escapeHtml, formatLocalTime } from "@/lib/forum/blocks";
import { embedHtml, type EmbedKind } from "@/lib/forum/embeds";

export { CALLOUTS, DIVIDERS } from "@/lib/forum/blocks";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    forumBlocks: {
      setCallout: (variant: string) => ReturnType;
      updateCallout: (attrs: { variant?: string; title?: string; float?: string | null }) => ReturnType;
      unsetCallout: () => ReturnType;
      insertTabs: () => ReturnType;
      addTab: () => ReturnType;
      setDivider: (variant: string) => ReturnType;
      indent: () => ReturnType;
      outdent: () => ReturnType;
      toggleFirstLineIndent: () => ReturnType;
      toggleInlineSpoiler: () => ReturnType;
      setGlow: (color: string) => ReturnType;
      unsetGlow: () => ReturnType;
      insertRuby: (base: string, text: string) => ReturnType;
      insertEmbed: (kind: EmbedKind, src: string) => ReturnType;
      insertToc: () => ReturnType;
      insertLocalTime: (iso: string) => ReturnType;
    };
  }
}

// ── Boxes (callouts) ────────────────────────────────────────────────────


export const Callout = Node.create({
  name: "callout",
  group: "block",
  content: "block+",
  defining: true,
  addAttributes() {
    return {
      variant: { default: "note", parseHTML: (el) => el.getAttribute("data-callout") || "note", renderHTML: (a) => ({ "data-callout": a.variant }) },
      title: { default: "", parseHTML: (el) => el.getAttribute("data-title") ?? "", renderHTML: (a) => (a.title ? { "data-title": a.title } : {}) },
      float: { default: null, parseHTML: (el) => el.getAttribute("data-float"), renderHTML: (a) => (a.float ? { "data-float": a.float } : {}) },
    };
  },
  parseHTML: () => [{ tag: "div[data-callout]" }],
  renderHTML: ({ HTMLAttributes }) => ["div", HTMLAttributes, 0],
  addCommands() {
    return {
      setCallout: (variant) => ({ commands }) => commands.wrapIn(this.name, { variant }),
      updateCallout: (attrs) => ({ commands }) => commands.updateAttributes(this.name, attrs),
      unsetCallout: () => ({ commands }) => commands.lift(this.name),
    };
  },
});

// ── Tabs ────────────────────────────────────────────────────────────────

export const Tab = Node.create({
  name: "tab",
  content: "block+",
  defining: true,
  addAttributes() {
    return { title: { default: "Tab", parseHTML: (el) => el.getAttribute("data-title") || "Tab", renderHTML: (a) => ({ "data-title": a.title }) } };
  },
  parseHTML: () => [{ tag: "div[data-type=tab]" }],
  renderHTML: ({ HTMLAttributes }) => ["div", mergeAttributes(HTMLAttributes, { "data-type": "tab" }), 0],
});

export const Tabs = Node.create({
  name: "tabs",
  group: "block",
  content: "tab+",
  defining: true,
  parseHTML: () => [{ tag: "div[data-type=tabs]" }],
  renderHTML: ({ HTMLAttributes }) => ["div", mergeAttributes(HTMLAttributes, { "data-type": "tabs" }), 0],
  addCommands() {
    return {
      insertTabs: () => ({ commands }) =>
        commands.insertContent({
          type: this.name,
          content: [1, 2].map((n) => ({ type: "tab", attrs: { title: `Tab ${n}` }, content: [{ type: "paragraph" }] })),
        }),
      addTab: () => ({ state, chain }) => {
        const { $from } = state.selection;
        for (let d = $from.depth; d > 0; d--) {
          if ($from.node(d).type.name === "tab") {
            const count = $from.node(d - 1).childCount;
            return chain()
              .insertContentAt($from.after(d), { type: "tab", attrs: { title: `Tab ${count + 1}` }, content: [{ type: "paragraph" }] })
              .run();
          }
        }
        return false;
      },
    };
  },
});

// ── Dividers / scene breaks ─────────────────────────────────────────────


export const Divider = HorizontalRule.extend({
  addAttributes() {
    return {
      variant: { default: "line", parseHTML: (el) => el.getAttribute("data-variant") || "line", renderHTML: (a) => (a.variant && a.variant !== "line" ? { "data-variant": a.variant } : {}) },
    };
  },
  addCommands() {
    return {
      ...this.parent?.(),
      setDivider: (variant: string) => ({ commands }: { commands: { insertContent: (c: unknown) => boolean } }) =>
        commands.insertContent({ type: this.name, attrs: { variant } }),
    } as never;
  },
});

// ── Paragraph indent (nestable) and first-line indent ───────────────────

const MAX_INDENT = 8;
export const Indent = Extension.create({
  name: "indent",
  addGlobalAttributes() {
    return [
      {
        types: ["paragraph", "heading"],
        attributes: {
          indent: {
            default: 0,
            parseHTML: (el) => Math.min(MAX_INDENT, Number(el.getAttribute("data-indent")) || 0),
            renderHTML: (a) => (a.indent ? { "data-indent": a.indent } : {}),
          },
          firstLine: {
            default: false,
            parseHTML: (el) => el.hasAttribute("data-first-line"),
            renderHTML: (a) => (a.firstLine ? { "data-first-line": "" } : {}),
          },
        },
      },
    ];
  },
  addCommands() {
    const step = (delta: number) => () => ({ state, tr, dispatch }: CommandProps) => {
      let changed = false;
      state.doc.nodesBetween(state.selection.from, state.selection.to, (node, pos) => {
        if (node.type.name !== "paragraph" && node.type.name !== "heading") return;
        const next = Math.max(0, Math.min(MAX_INDENT, (node.attrs.indent ?? 0) + delta));
        if (next !== node.attrs.indent) {
          tr.setNodeMarkup(pos, undefined, { ...node.attrs, indent: next });
          changed = true;
        }
      });
      if (changed && dispatch) dispatch(tr);
      return changed;
    };
    return {
      indent: step(1),
      outdent: step(-1),
      toggleFirstLineIndent: () => ({ state, tr, dispatch }: CommandProps) => {
        const { $from } = state.selection;
        const on = !$from.parent.attrs.firstLine;
        state.doc.nodesBetween(state.selection.from, state.selection.to, (node, pos) => {
          if (node.type.name === "paragraph") tr.setNodeMarkup(pos, undefined, { ...node.attrs, firstLine: on });
        });
        dispatch?.(tr);
        return true;
      },
    } as never;
  },
});

// ── Inline spoiler ──────────────────────────────────────────────────────

export const InlineSpoiler = Mark.create({
  name: "inlineSpoiler",
  parseHTML: () => [{ tag: "span[data-spoiler]" }],
  renderHTML: () => ["span", { "data-spoiler": "" }, 0],
  addCommands() {
    return { toggleInlineSpoiler: () => ({ commands }) => commands.toggleMark(this.name) };
  },
});

// ── Glow (adds to the textStyle mark) ───────────────────────────────────

export const Glow = Extension.create({
  name: "glow",
  addGlobalAttributes() {
    return [
      {
        types: ["textStyle"],
        attributes: {
          glow: {
            default: null,
            parseHTML: (el) => el.style.textShadow.match(/(rgba?\([^)]*\)|#[0-9a-f]{3,8})/i)?.[1] ?? null,
            renderHTML: (a) => (a.glow ? { style: `text-shadow: 0 0 0.35em ${a.glow}, 0 0 0.7em ${a.glow}` } : {}),
          },
        },
      },
    ];
  },
  addCommands() {
    return {
      setGlow: (color: string) => ({ chain }: { chain: () => import("@tiptap/core").ChainedCommands }) => chain().setMark("textStyle", { glow: color }).run(),
      unsetGlow: () => ({ chain }: { chain: () => import("@tiptap/core").ChainedCommands }) =>
        chain().setMark("textStyle", { glow: null }).removeEmptyTextStyle().run(),
    } as never;
  },
});

// ── Ruby annotation (small text above characters) ───────────────────────

export const Ruby = Node.create({
  name: "ruby",
  group: "inline",
  inline: true,
  atom: true,
  selectable: true,
  addAttributes() {
    return { base: { default: "" }, text: { default: "" } };
  },
  parseHTML: () => [
    {
      tag: "ruby",
      getAttrs: (el) => {
        const e = el as HTMLElement;
        const rt = e.querySelector("rt")?.textContent ?? "";
        const clone = e.cloneNode(true) as HTMLElement;
        clone.querySelectorAll("rt, rp").forEach((x) => x.remove());
        return { base: clone.textContent ?? "", text: rt };
      },
    },
  ],
  renderHTML: ({ node }) => ["ruby", {}, node.attrs.base, ["rp", {}, "("], ["rt", {}, node.attrs.text], ["rp", {}, ")"]],
  addCommands() {
    return { insertRuby: (base, text) => ({ commands }) => commands.insertContent({ type: this.name, attrs: { base, text } }) };
  },
});

// ── Media embeds (YouTube, Vimeo, Spotify, video/audio files) ───────────

export const Embed = Node.create({
  name: "embed",
  group: "block",
  atom: true,
  draggable: true,
  addAttributes() {
    return {
      kind: { default: "youtube", parseHTML: (el) => el.getAttribute("data-embed"), renderHTML: (a) => ({ "data-embed": a.kind }) },
      src: { default: "", parseHTML: (el) => el.getAttribute("data-src"), renderHTML: (a) => ({ "data-src": a.src }) },
    };
  },
  parseHTML: () => [{ tag: "div[data-embed]" }],
  renderHTML: ({ HTMLAttributes }) => ["div", HTMLAttributes],
  addNodeView() {
    return ({ node }) => {
      const dom = document.createElement("div");
      dom.className = "embed-frame";
      dom.contentEditable = "false";
      dom.innerHTML = embedHtml(node.attrs.kind, node.attrs.src) ?? `<p>Unsupported media link.</p>`;
      return { dom };
    };
  },
  addCommands() {
    return { insertEmbed: (kind, src) => ({ commands }) => commands.insertContent({ type: this.name, attrs: { kind, src } }) };
  },
});

// ── Table of contents (built from the post's headings when shown) ───────

export const Toc = Node.create({
  name: "toc",
  group: "block",
  atom: true,
  parseHTML: () => [{ tag: "div[data-type=toc]" }],
  renderHTML: () => ["div", { "data-type": "toc" }],
  addNodeView() {
    return ({ editor }) => {
      const dom = document.createElement("div");
      dom.className = "toc-box";
      dom.contentEditable = "false";
      const draw = () => {
        const heads: string[] = [];
        editor.state.doc.descendants((n) => {
          if (n.type.name === "heading") heads.push(`<li class="toc-l${n.attrs.level}">${escapeHtml(n.textContent) || "&nbsp;"}</li>`);
        });
        dom.innerHTML = `<p class="toc-title">Contents</p>${heads.length ? `<ol>${heads.join("")}</ol>` : `<p class="toc-empty">Headings in this post will be listed here.</p>`}`;
      };
      draw();
      editor.on("update", draw);
      return { dom, destroy: () => editor.off("update", draw) };
    };
  },
  addCommands() {
    return { insertToc: () => ({ commands }) => commands.insertContent({ type: this.name }) };
  },
});

// ── Local time (shown in each reader's own timezone) ────────────────────

export const LocalTime = Node.create({
  name: "localTime",
  group: "inline",
  inline: true,
  atom: true,
  addAttributes() {
    return { datetime: { default: "", parseHTML: (el) => el.getAttribute("datetime") ?? "", renderHTML: (a) => ({ datetime: a.datetime }) } };
  },
  parseHTML: () => [{ tag: "time[datetime]" }],
  renderHTML: ({ node, HTMLAttributes }) => ["time", HTMLAttributes, formatLocalTime(node.attrs.datetime)],
  addNodeView() {
    return ({ node }) => {
      const dom = document.createElement("time");
      dom.className = "local-time";
      dom.textContent = `🕑 ${formatLocalTime(node.attrs.datetime)}`;
      return { dom };
    };
  },
  addCommands() {
    return { insertLocalTime: (iso) => ({ commands }) => commands.insertContent({ type: this.name, attrs: { datetime: iso } }) };
  },
});


// ── Quotes with attribution ─────────────────────────────────────────────

export const AttributedQuote = Blockquote.extend({
  addAttributes() {
    return {
      author: { default: null, parseHTML: (el) => el.getAttribute("data-author"), renderHTML: (a) => (a.author ? { "data-author": a.author } : {}) },
      post: { default: null, parseHTML: (el) => el.getAttribute("data-post"), renderHTML: (a) => (a.post ? { "data-post": a.post } : {}) },
      thread: { default: null, parseHTML: (el) => el.getAttribute("data-thread"), renderHTML: (a) => (a.thread ? { "data-thread": a.thread } : {}) },
    };
  },
});

// ── Images that can float beside text or sit centred on their own line ──

export const FloatImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      float: { default: null, parseHTML: (el) => el.getAttribute("data-float"), renderHTML: (a) => (a.float ? { "data-float": a.float } : {}) },
    };
  },
});

