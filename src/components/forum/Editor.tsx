"use client";

import "katex/dist/katex.min.css";
import { CodeBlockLowlight } from "@tiptap/extension-code-block-lowlight";
import { Details, DetailsContent, DetailsSummary } from "@tiptap/extension-details";
import { Highlight } from "@tiptap/extension-highlight";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import { Mathematics } from "@tiptap/extension-mathematics";
import { Mention } from "@tiptap/extension-mention";
import { Subscript } from "@tiptap/extension-subscript";
import { Superscript } from "@tiptap/extension-superscript";
import { TableKit } from "@tiptap/extension-table";
import { TextAlign } from "@tiptap/extension-text-align";
import { Color, FontFamily, FontSize, TextStyle } from "@tiptap/extension-text-style";
import { CharacterCount, Placeholder } from "@tiptap/extensions";
import { EditorContent, useEditor, type Editor as TiptapEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import katex from "katex";
import { common, createLowlight } from "lowlight";
import {
  AlignCenter, AlignJustify, AlignLeft, AlignRight, ArrowDownToLine, ArrowLeftToLine, ArrowRightToLine, ArrowUpToLine,
  Baseline, Bold, Braces, ChevronDown, Code, Code2, Columns3, EyeOff, FileCode2, FileUp, Film, Highlighter,
  ImagePlus, Indent as IndentIcon, Italic, Keyboard, Link as LinkIcon, List, ListOrdered, ListTodo, Maximize2, Minimize2,
  Minus, Outdent, PanelTop, Pilcrow, Plus, Quote, Redo2, RemoveFormatting, Replace, Rows3, ScanEye, SquareStack,
  Strikethrough, Subscript as SubIcon, Superscript as SupIcon, Table as TableIcon, TableCellsMerge, TextQuote, Trash2,
  Underline as UnderlineIcon, Undo2, Unlink,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import Modal from "@/components/ui/Modal";
import { CALLOUTS, DIVIDERS } from "@/lib/forum/blocks";
import { parseMediaUrl, type EmbedKind } from "@/lib/forum/embeds";
import { FONT_GROUPS, HIGHLIGHT_COLORS, POST_FONTS, POST_FONT_SIZES, TEXT_COLORS } from "@/lib/forum/fonts";
import { sanitizePostHtml } from "@/lib/forum/html";
import { prepareImage } from "@/lib/forum/images";
import { IMPORT_ACCEPT, importDocument } from "@/lib/forum/importDoc";
import { headingSlugger } from "@/lib/forum/render";
import { CHAR_GROUPS, splitChars } from "./editor/chars";
import { AttributedQuote, Callout, Divider, Embed, FloatImage, Glow, Indent, InlineSpoiler, LocalTime, Ruby, Tab, Tabs, Toc } from "./editor/extensions";
import FindReplace from "./editor/FindReplace";
import { mentionSuggestion, type MentionUser } from "./editor/mention";

type Props = {
  id: string;
  /** Keeps unfinished writing in this browser under this key until it's posted or discarded. */
  draftKey?: string;
  /** Starting content (used when editing an existing post). Ignored if a draft exists. */
  initialHtml?: string;
  onChange: (html: string) => void;
  /** Gives the parent the editor, e.g. to insert quotes. */
  onReady?: (editor: TiptapEditor) => void;
  placeholder?: string;
  minHeight?: string;
  label?: string;
  /** Members that "@" can mention. */
  mentionUsers?: MentionUser[];
};

type Pop = "color" | "highlight" | "link" | "image" | "media" | "table" | "box" | "divider" | "insert" | "chars" | "math" | "ruby" | "time" | null;

const DRAFT_PREFIX = "ndr.draft.";
export function clearDraft(key: string) {
  try {
    localStorage.removeItem(DRAFT_PREFIX + key);
  } catch {}
}

const lowlight = createLowlight(common);
const CODE_LANGUAGES: [string, string][] = [
  ["", "Plain text"], ["javascript", "JavaScript"], ["typescript", "TypeScript"], ["python", "Python"], ["lua", "Lua"],
  ["json", "JSON"], ["yaml", "YAML"], ["xml", "HTML / XML"], ["css", "CSS"], ["markdown", "Markdown"], ["bash", "Shell"],
  ["c", "C"], ["cpp", "C++"], ["csharp", "C#"], ["java", "Java"], ["kotlin", "Kotlin"], ["go", "Go"], ["rust", "Rust"],
  ["ruby", "Ruby"], ["php", "PHP"], ["sql", "SQL"], ["ini", "INI"],
];

const normalizeUrl = (u: string) => (/^(https?:\/\/|mailto:|#|\/)/i.test(u) ? u : `https://${u}`);

/** Break the HTML onto lines so the source view is readable. */
const prettyHtml = (html: string) => html.replace(/(<\/(p|h\d|li|ul|ol|blockquote|pre|table|tr|div|details|summary)>|<hr[^>]*>|<br>)/g, "$1\n");

/**
 * The forum's writing surface: what you see while writing is exactly what
 * gets posted. Markdown-style shortcuts also work as you type.
 */
export default function Editor({ id, draftKey, initialHtml = "", onChange, onReady, placeholder, minHeight = "16rem", label = "Post", mentionUsers = [] }: Props) {
  const [initial] = useState(() => {
    if (!draftKey || typeof window === "undefined") return { html: initialHtml, draft: false };
    try {
      const d = localStorage.getItem(DRAFT_PREFIX + draftKey);
      return d ? { html: d, draft: true } : { html: initialHtml, draft: false };
    } catch {
      return { html: initialHtml, draft: false };
    }
  });
  const [draftState, setDraftState] = useState<"restored" | "saved" | "full" | null>(initial.draft ? "restored" : null);
  const [pop, setPop] = useState<Pop>(null);
  const [full, setFull] = useState(false);
  const [find, setFind] = useState(false);
  const [source, setSource] = useState<string | null>(null);
  const [plainPaste, setPlainPaste] = useState(false);
  const [help, setHelp] = useState(false);
  const [mathEdit, setMathEdit] = useState<{ pos: number; block: boolean; latex: string } | null>(null);
  const [notice, setNotice] = useState<{ text: string; error?: boolean } | null>(null);
  const [headerH, setHeaderH] = useState(0);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<TiptapEditor | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const plainRef = useRef(plainPaste);
  const usersRef = useRef(mentionUsers);
  useEffect(() => {
    plainRef.current = plainPaste;
    usersRef.current = mentionUsers;
  });

  async function insertImages(files: File[], at?: number) {
    const ed = editorRef.current;
    if (!ed) return;
    setNotice(null);
    for (const f of files) {
      try {
        const src = await prepareImage(f);
        const chain = ed.chain().focus();
        if (at !== undefined) chain.setTextSelection(at);
        chain.setImage({ src, alt: "" }).run();
      } catch (e) {
        setNotice({ text: e instanceof Error ? e.message : `Couldn't add ${f.name}.`, error: true });
      }
    }
  }

  const editor = useEditor({
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    content: initial.html,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3, 4] },
        link: { openOnClick: false, autolink: true, defaultProtocol: "https" },
        undoRedo: { depth: 1000 },
        blockquote: false,
        horizontalRule: false,
        codeBlock: false,
      }),
      AttributedQuote,
      Divider,
      CodeBlockLowlight.configure({ lowlight, defaultLanguage: null }),
      TextStyle,
      Color,
      FontFamily,
      FontSize,
      Glow,
      Highlight.configure({ multicolor: true }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Indent,
      Subscript,
      Superscript,
      TaskList,
      TaskItem.configure({ nested: true }),
      TableKit.configure({ table: { resizable: true } }),
      FloatImage.configure({
        inline: true,
        allowBase64: true,
        resize: { enabled: true, directions: ["bottom-right", "bottom-left", "top-right", "top-left"], minWidth: 40, minHeight: 40, alwaysPreserveAspectRatio: true },
      }),
      Details.configure({ persist: true }),
      DetailsSummary,
      DetailsContent,
      InlineSpoiler,
      Callout,
      Tabs,
      Tab,
      Ruby,
      Embed,
      Toc,
      LocalTime,
      Mathematics.configure({
        katexOptions: { throwOnError: false },
        inlineOptions: { onClick: (node, pos) => setMathEdit({ pos, block: false, latex: node.attrs.latex }) },
        blockOptions: { onClick: (node, pos) => setMathEdit({ pos, block: true, latex: node.attrs.latex }) },
      }),
      // The ref is only read when someone types "@", never during render.
      // eslint-disable-next-line react-hooks/refs
      Mention.configure({ suggestion: mentionSuggestion(() => usersRef.current) }),
      Placeholder.configure({ placeholder: placeholder ?? "" }),
      CharacterCount,
    ],
    editorProps: {
      attributes: {
        id,
        class: "post-body rich-editor px-5 py-4 focus:outline-none",
        style: `min-height: ${minHeight}`,
        "aria-label": label,
        role: "textbox",
        "aria-multiline": "true",
        spellcheck: "true",
      },
      handlePaste: (view, event) => {
        const files = [...(event.clipboardData?.files ?? [])].filter((f) => f.type.startsWith("image/"));
        if (files.length) {
          event.preventDefault();
          void insertImages(files);
          return true;
        }
        if (plainRef.current) {
          const text = event.clipboardData?.getData("text/plain") ?? "";
          event.preventDefault();
          view.dispatch(view.state.tr.insertText(text));
          return true;
        }
        return false;
      },
      handleDrop: (view, event, _slice, moved) => {
        if (moved) return false;
        const files = [...(event.dataTransfer?.files ?? [])].filter((f) => f.type.startsWith("image/"));
        if (!files.length) return false;
        event.preventDefault();
        void insertImages(files, view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos);
        return true;
      },
      handleKeyDown: (_view, event) => {
        if (!(event.ctrlKey || event.metaKey)) return false;
        const k = event.key.toLowerCase();
        if (k === "k") {
          event.preventDefault();
          setPop("link");
          return true;
        }
        if (k === "f" || k === "h") {
          event.preventDefault();
          setFind(true);
          return true;
        }
        return false;
      },
    },
    onCreate: ({ editor }) => {
      editorRef.current = editor;
      if (initial.html) onChange(editor.getHTML());
      onReady?.(editor);
    },
    onUpdate: ({ editor }) => {
      const html = editor.getHTML();
      onChange(html);
      if (!draftKey) return;
      clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => {
        try {
          if (editor.isEmpty) localStorage.removeItem(DRAFT_PREFIX + draftKey);
          else localStorage.setItem(DRAFT_PREFIX + draftKey, html);
          setDraftState(editor.isEmpty ? null : "saved");
        } catch {
          setDraftState("full");
        }
      }, 700);
    },
  });

  useEffect(() => () => clearTimeout(saveTimer.current), []);

  // Keep the toolbar just under the site's sticky header.
  useEffect(() => {
    const h = document.querySelector("header");
    if (!h) return;
    const ro = new ResizeObserver(() => setHeaderH(h.getBoundingClientRect().height));
    ro.observe(h);
    return () => ro.disconnect();
  }, []);

  // Close popovers on outside click / Escape; Escape also leaves full screen.
  useEffect(() => {
    const down = (e: MouseEvent) => {
      if (toolbarRef.current && !toolbarRef.current.contains(e.target as Node)) setPop(null);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (pop) setPop(null);
      else if (full) setFull(false);
    };
    document.addEventListener("mousedown", down);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("mousedown", down);
      document.removeEventListener("keydown", key);
    };
  }, [pop, full]);

  useEffect(() => {
    if (!full) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [full]);

  const shell = full ? "fixed inset-0 z-[60] flex flex-col bg-bg" : "relative border border-border bg-bg focus-within:border-accent";

  if (!editor) return <div className={shell} style={{ minHeight }} aria-busy="true" />;
  const ed = editor;

  const ts = ed.getAttributes("textStyle") as { fontFamily?: string; fontSize?: string; color?: string; glow?: string };
  const block = [1, 2, 3, 4].find((l) => ed.isActive("heading", { level: l }));
  const inList = ed.isActive("taskItem") ? "taskItem" : ed.isActive("listItem") ? "listItem" : null;
  const counts = (ed.storage as unknown as { characterCount: { words: () => number; characters: () => number } }).characterCount;
  const c = () => ed.chain().focus();
  const toggle = (p: Exclude<Pop, null>) => setPop(pop === p ? null : p);
  const srcMode = source !== null;

  async function importFile(file: File) {
    setNotice({ text: `Importing ${file.name}…` });
    try {
      const { html, notes } = await importDocument(file);
      ed.chain().focus().insertContent(sanitizePostHtml(html)).run();
      setNotice({ text: `Imported ${file.name}.${notes.length ? ` Some formatting couldn't be carried over: ${notes.join("; ")}` : ""}` });
    } catch (e) {
      setNotice({ text: e instanceof Error ? e.message : "Couldn't import that file.", error: true });
    }
  }

  const menuItem = "w-full px-2 py-1.5 text-left hover:bg-surface-2";

  return (
    <div className={shell}>
      <div ref={toolbarRef} className="sticky z-20 border-b border-border bg-surface" style={{ top: full ? 0 : headerH }}>
        <fieldset disabled={srcMode} className="flex min-w-0 flex-wrap items-center gap-x-1 gap-y-1 px-2 py-1.5 disabled:opacity-40" role="toolbar" aria-label="Formatting">
          <Group>
            <Btn title="Undo (Ctrl+Z)" onClick={() => c().undo().run()} disabled={!ed.can().undo()}><Undo2 /></Btn>
            <Btn title="Redo (Ctrl+Shift+Z)" onClick={() => c().redo().run()} disabled={!ed.can().redo()}><Redo2 /></Btn>
          </Group>

          <Group>
            <Select
              label="Text style"
              value={block ? `h${block}` : "p"}
              onChange={(v) => (v === "p" ? c().setParagraph().run() : c().setHeading({ level: Number(v[1]) as 1 | 2 | 3 | 4 }).run())}
              options={[["p", "Normal text"], ["h1", "Heading 1"], ["h2", "Heading 2"], ["h3", "Heading 3"], ["h4", "Heading 4"]]}
              width="w-32"
            />
            <FontSelect value={ts.fontFamily ?? ""} onChange={(v) => (v ? c().setFontFamily(v).run() : c().unsetFontFamily().run())} />
            <Select
              label="Size"
              value={ts.fontSize ?? ""}
              onChange={(v) => (v ? c().setFontSize(v).run() : c().unsetFontSize().run())}
              options={[["", "Size"], ...POST_FONT_SIZES.map((s) => [s.value, s.label] as [string, string])]}
              width="w-[4.5rem]"
            />
          </Group>

          <Group>
            <Btn title="Bold (Ctrl+B)" active={ed.isActive("bold")} onClick={() => c().toggleBold().run()}><Bold /></Btn>
            <Btn title="Italic (Ctrl+I)" active={ed.isActive("italic")} onClick={() => c().toggleItalic().run()}><Italic /></Btn>
            <Btn title="Underline (Ctrl+U)" active={ed.isActive("underline")} onClick={() => c().toggleUnderline().run()}><UnderlineIcon /></Btn>
            <Btn title="Strikethrough (Ctrl+Shift+S)" active={ed.isActive("strike")} onClick={() => c().toggleStrike().run()}><Strikethrough /></Btn>
            <Btn title="Subscript" active={ed.isActive("subscript")} onClick={() => c().toggleSubscript().run()}><SubIcon /></Btn>
            <Btn title="Superscript" active={ed.isActive("superscript")} onClick={() => c().toggleSuperscript().run()}><SupIcon /></Btn>
            <Btn title="Inline code (Ctrl+E)" active={ed.isActive("code")} onClick={() => c().toggleCode().run()}><Code /></Btn>
            <Btn title="Inline spoiler (hidden until clicked)" active={ed.isActive("inlineSpoiler")} onClick={() => c().toggleInlineSpoiler().run()}><ScanEye /></Btn>
          </Group>

          <Group>
            <PopBtn title="Text colour and glow" icon={<Baseline />} open={pop === "color"} onToggle={() => toggle("color")} swatch={ts.color}>
              <p className="mb-2 text-xs text-muted">Text colour</p>
              <Swatches colors={TEXT_COLORS} current={ts.color} onPick={(col) => (c().setColor(col).run(), setPop(null))} onClear={() => (c().unsetColor().run(), setPop(null))} clearLabel="Default colour" />
              <label className="mt-3 flex items-center justify-between gap-3 text-sm text-muted">
                Any colour
                <input type="color" value={ts.color && /^#[0-9a-f]{6}$/i.test(ts.color) ? ts.color : "#3b82f6"} onChange={(e) => c().setColor(e.target.value).run()} className="h-8 w-12 cursor-pointer border border-border bg-transparent" />
              </label>
              <p className="mb-2 mt-4 text-xs text-muted">Glow</p>
              <Swatches name="Glow" colors={TEXT_COLORS} current={ts.glow} onPick={(col) => (c().setGlow(col).run(), setPop(null))} onClear={() => (c().unsetGlow().run(), setPop(null))} clearLabel="No glow" />
            </PopBtn>
            <PopBtn title="Highlight" icon={<Highlighter />} open={pop === "highlight"} onToggle={() => toggle("highlight")} active={ed.isActive("highlight")}>
              <Swatches
                name="Highlight"
                colors={HIGHLIGHT_COLORS}
                current={(ed.getAttributes("highlight") as { color?: string }).color}
                onPick={(col) => (c().setHighlight({ color: col }).run(), setPop(null))}
                onClear={() => (c().unsetHighlight().run(), setPop(null))}
                clearLabel="No highlight"
              />
            </PopBtn>
          </Group>

          <Group>
            {(["left", "center", "right", "justify"] as const).map((a) => {
              const Icon = { left: AlignLeft, center: AlignCenter, right: AlignRight, justify: AlignJustify }[a];
              return (
                <Btn key={a} title={`Align ${a}`} active={ed.isActive({ textAlign: a })} onClick={() => c().setTextAlign(a).run()}>
                  <Icon />
                </Btn>
              );
            })}
          </Group>

          <Group>
            <Btn title="Bulleted list" active={ed.isActive("bulletList")} onClick={() => c().unsetTextAlign().toggleBulletList().run()}><List /></Btn>
            <Btn title="Numbered list" active={ed.isActive("orderedList")} onClick={() => c().unsetTextAlign().toggleOrderedList().run()}><ListOrdered /></Btn>
            <Btn title="Checklist" active={ed.isActive("taskList")} onClick={() => c().unsetTextAlign().toggleTaskList().run()}><ListTodo /></Btn>
            <Btn title="Indent (Tab in lists)" onClick={() => (inList ? c().sinkListItem(inList).run() : c().indent().run())}><IndentIcon /></Btn>
            <Btn title="Outdent (Shift+Tab in lists)" onClick={() => (inList ? c().liftListItem(inList).run() : c().outdent().run())}><Outdent /></Btn>
            <Btn title="First-line indent for paragraphs" active={!!ed.getAttributes("paragraph").firstLine} onClick={() => c().toggleFirstLineIndent().run()}><Pilcrow /></Btn>
          </Group>

          <Group>
            <Btn title="Quote" active={ed.isActive("blockquote")} onClick={() => c().toggleBlockquote().run()}><Quote /></Btn>
            <Btn title="Spoiler block (collapsible, with a title)" active={ed.isActive("details")} onClick={() => (ed.isActive("details") ? c().unsetDetails().run() : c().setDetails().run())}><EyeOff /></Btn>
            <PopBtn title="Box (read-aloud text, stat block, sidebar and more)" icon={<SquareStack />} open={pop === "box"} onToggle={() => toggle("box")} active={ed.isActive("callout")} wide>
              <ul className="space-y-1">
                {CALLOUTS.map((b) => (
                  <li key={b.key}>
                    <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => (c().setCallout(b.key).run(), setPop(null))} className={menuItem}>
                      <span className="block text-sm text-fg">{b.label}</span>
                      <span className="block text-xs text-muted">{b.description}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </PopBtn>
            <PopBtn title="Divider or scene break" icon={<Minus />} open={pop === "divider"} onToggle={() => toggle("divider")}>
              <ul className="space-y-1">
                {DIVIDERS.map((d) => (
                  <li key={d.key}>
                    <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => (c().setDivider(d.key).run(), setPop(null))} className={`${menuItem} text-sm`}>
                      {d.label}
                    </button>
                  </li>
                ))}
              </ul>
            </PopBtn>
            <Btn title="Code block" active={ed.isActive("codeBlock")} onClick={() => c().toggleCodeBlock().run()}><Code2 /></Btn>
          </Group>

          <Group>
            <PopBtn title="Link (Ctrl+K)" icon={<LinkIcon />} open={pop === "link"} onToggle={() => toggle("link")} active={ed.isActive("link")} wide>
              <LinkForm editor={ed} onDone={() => setPop(null)} />
            </PopBtn>
            <PopBtn title="Image" icon={<ImagePlus />} open={pop === "image"} onToggle={() => toggle("image")}>
              <ImageForm onFiles={(files) => (setPop(null), void insertImages(files))} onUrl={(url) => (c().setImage({ src: normalizeUrl(url), alt: "" }).run(), setPop(null))} />
            </PopBtn>
            <PopBtn title="Video, music or audio" icon={<Film />} open={pop === "media"} onToggle={() => toggle("media")} wide>
              <MediaForm onInsert={(kind, src) => (c().insertEmbed(kind, src).run(), setPop(null))} />
            </PopBtn>
            <PopBtn title="Table" icon={<TableIcon />} open={pop === "table"} onToggle={() => toggle("table")} active={ed.isActive("table")}>
              <TablePicker onPick={(rows, cols) => (c().insertTable({ rows, cols, withHeaderRow: true }).run(), setPop(null))} />
            </PopBtn>
            <PopBtn
              title="Insert more"
              icon={<span className="flex items-center gap-0.5"><Plus className="h-4 w-4" /><ChevronDown className="h-3 w-3" /></span>}
              open={["insert", "math", "ruby", "time", "chars"].includes(pop ?? "")}
              onToggle={() => setPop(pop ? null : "insert")}
              wide
            >
              {pop === "insert" && (
                <ul className="space-y-1 text-sm">
                  {(
                    [
                      ["Table of contents", "Lists this post's headings, with links.", () => (c().insertToc().run(), setPop(null))],
                      ["Tabs", "Content split into tabs readers switch between.", () => (c().insertTabs().run(), setPop(null))],
                      ["Maths (LaTeX)", "Formulas, in the line of text or on their own line.", () => setPop("math")],
                      ["Ruby text", "Small annotation text above a word.", () => setPop("ruby")],
                      ["Local time", "A date and time shown in each reader's own timezone.", () => setPop("time")],
                      ["Special characters and emoji", "Symbols, arrows, card suits, accented letters, emoji.", () => setPop("chars")],
                      ["Mention a member", "Type @ and a name to link to them.", () => (c().insertContent("@").run(), setPop(null))],
                    ] as [string, string, () => void][]
                  ).map(([l, d, fn]) => (
                    <li key={l}>
                      <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={fn} className={menuItem}>
                        <span className="block text-fg">{l}</span>
                        <span className="block text-xs text-muted">{d}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {pop === "math" && <MathForm onInsert={(latex, isBlock) => (isBlock ? c().insertBlockMath({ latex }).run() : c().insertInlineMath({ latex }).run(), setPop(null))} />}
              {pop === "ruby" && (
                <RubyForm
                  initialBase={ed.state.doc.textBetween(ed.state.selection.from, ed.state.selection.to)}
                  onInsert={(b, t) => (c().insertRuby(b, t).run(), setPop(null))}
                />
              )}
              {pop === "time" && <TimeForm onInsert={(iso) => (c().insertLocalTime(iso).run(), setPop(null))} />}
              {pop === "chars" && <CharPicker onPick={(ch) => c().insertContent(ch).run()} />}
            </PopBtn>
          </Group>

          <Group last>
            <Btn title="Clear formatting" onClick={() => c().unsetAllMarks().clearNodes().run()}><RemoveFormatting /></Btn>
          </Group>
        </fieldset>

        {/* Tools row */}
        <div className="flex flex-wrap items-center gap-x-1 gap-y-1 border-t border-border px-2 py-1 text-sm">
          <ToolBtn icon={<Replace />} active={find} disabled={srcMode} onClick={() => setFind(!find)} title="Find and replace (Ctrl+F)">Find</ToolBtn>
          <ToolBtn
            icon={<FileCode2 />}
            active={srcMode}
            onClick={() => {
              if (srcMode) {
                ed.commands.setContent(sanitizePostHtml(source!), { emitUpdate: true });
                setSource(null);
              } else setSource(prettyHtml(ed.getHTML()));
            }}
            title={srcMode ? "Apply the HTML and go back to the editor" : "Edit the post's HTML directly"}
          >
            {srcMode ? "Apply HTML" : "HTML"}
          </ToolBtn>
          {srcMode && (
            <button type="button" onClick={() => setSource(null)} className="px-2 text-muted hover:text-fg">Cancel</button>
          )}
          <ToolBtn icon={<TextQuote />} active={plainPaste} disabled={srcMode} onClick={() => setPlainPaste(!plainPaste)} title="When on, pasted text loses its formatting">
            Paste as plain text
          </ToolBtn>
          <label
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-sm px-2 py-1 text-muted hover:bg-surface-2 hover:text-fg [&>svg]:h-4 [&>svg]:w-4 ${srcMode ? "pointer-events-none opacity-40" : ""}`}
            title="Import a Word (.docx), HTML, Markdown or text file"
          >
            <FileUp /> Import
            <input
              type="file"
              accept={IMPORT_ACCEPT}
              hidden
              aria-label="Import a document"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (f) void importFile(f);
              }}
            />
          </label>
          <ToolBtn icon={<Keyboard />} onClick={() => setHelp(true)} title="Keyboard shortcuts">Shortcuts</ToolBtn>
          <div className="ml-auto">
            <Btn title={full ? "Exit full screen (Esc)" : "Full screen"} onClick={() => setFull(!full)}>{full ? <Minimize2 /> : <Maximize2 />}</Btn>
          </div>
        </div>

        {find && !srcMode && <FindReplace editor={ed} onClose={() => setFind(false)} />}
        {!srcMode && <ContextBars editor={ed} onEditLink={() => setPop("link")} pop={pop} />}
        {mathEdit && (
          <div className="border-t border-border px-3 py-2">
            <MathForm
              initial={mathEdit.latex}
              initialBlock={mathEdit.block}
              lockMode
              onInsert={(latex) => {
                if (mathEdit.block) ed.chain().focus().updateBlockMath({ latex, pos: mathEdit.pos }).run();
                else ed.chain().focus().updateInlineMath({ latex, pos: mathEdit.pos }).run();
                setMathEdit(null);
              }}
              onDelete={() => {
                if (mathEdit.block) ed.chain().focus().deleteBlockMath({ pos: mathEdit.pos }).run();
                else ed.chain().focus().deleteInlineMath({ pos: mathEdit.pos }).run();
                setMathEdit(null);
              }}
              onCancel={() => setMathEdit(null)}
            />
          </div>
        )}
      </div>

      <div className={full ? "flex-1 overflow-y-auto" : ""}>
        <div className={full ? "mx-auto w-full max-w-[72rem] py-6" : ""}>
          {srcMode ? (
            <textarea
              aria-label="Post HTML"
              value={source!}
              onChange={(e) => setSource(e.target.value)}
              spellCheck={false}
              className="block w-full resize-y bg-transparent px-5 py-4 font-mono text-sm text-fg focus:outline-none"
              style={{ minHeight }}
            />
          ) : (
            <EditorContent editor={ed} />
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-border bg-surface px-3 py-1.5 text-xs text-muted">
        <span>
          {notice ? (
            <span role={notice.error ? "alert" : "status"} className={notice.error ? "text-rubric" : ""}>
              {notice.text}{" "}
              <button type="button" className="text-accent hover:underline" onClick={() => setNotice(null)}>OK</button>
            </span>
          ) : srcMode ? (
            "Only formatting the forum supports is kept when you apply the HTML."
          ) : draftState === "restored" ? (
            <>
              Your unfinished draft was restored.{" "}
              <button
                type="button"
                className="text-accent hover:underline"
                onClick={() => {
                  ed.commands.setContent(initialHtml, { emitUpdate: true });
                  if (draftKey) clearDraft(draftKey);
                  setDraftState(null);
                }}
              >
                Discard it
              </button>
            </>
          ) : draftState === "saved" ? (
            "Draft saved in this browser."
          ) : draftState === "full" ? (
            <span className="text-rubric">Draft too large to save in this browser.</span>
          ) : (
            "Type @ to mention someone. Paste or drop images in."
          )}
        </span>
        <span>
          {counts.words().toLocaleString()} {counts.words() === 1 ? "word" : "words"} · {counts.characters().toLocaleString()} characters
        </span>
      </div>

      {help && <ShortcutsDialog onClose={() => setHelp(false)} />}
    </div>
  );
}

// ── Contextual bars (for whatever the cursor is in) ─────────────────────

function ContextBars({ editor, onEditLink, pop }: { editor: TiptapEditor; onEditLink: () => void; pop: Pop }) {
  const c = () => editor.chain().focus();
  const bar = "flex flex-wrap items-center gap-2 border-t border-border px-3 py-1.5 text-sm";
  const tag = "font-caps text-xs tracking-[0.1em] text-muted";
  const link = "text-muted hover:text-fg";
  const callout = editor.getAttributes("callout") as { variant?: string; title?: string; float?: string | null };
  const tab = editor.getAttributes("tab") as { title?: string };
  const img = editor.getAttributes("image") as { alt?: string; width?: number | null; float?: string | null };

  return (
    <>
      {editor.isActive("table") && (
        <div className={bar} role="toolbar" aria-label="Table">
          <span className={tag}>table</span>
          <Btn title="Add row above" onClick={() => c().addRowBefore().run()}><ArrowUpToLine /></Btn>
          <Btn title="Add row below" onClick={() => c().addRowAfter().run()}><ArrowDownToLine /></Btn>
          <Btn title="Add column left" onClick={() => c().addColumnBefore().run()}><ArrowLeftToLine /></Btn>
          <Btn title="Add column right" onClick={() => c().addColumnAfter().run()}><ArrowRightToLine /></Btn>
          <Btn title="Delete row" onClick={() => c().deleteRow().run()}><Rows3 /></Btn>
          <Btn title="Delete column" onClick={() => c().deleteColumn().run()}><Columns3 /></Btn>
          <Btn title="Header row on/off" onClick={() => c().toggleHeaderRow().run()}><PanelTop /></Btn>
          <Btn title="Header column on/off" onClick={() => c().toggleHeaderColumn().run()}><Braces /></Btn>
          <Btn title="Merge or split cells" disabled={!editor.can().mergeOrSplit()} onClick={() => c().mergeOrSplit().run()}><TableCellsMerge /></Btn>
          <Btn title="Delete table" onClick={() => c().deleteTable().run()}><Trash2 /></Btn>
        </div>
      )}

      {editor.isActive("callout") && (
        <div className={bar}>
          <span className={tag}>box</span>
          <select aria-label="Box style" value={callout.variant} onChange={(e) => c().updateCallout({ variant: e.target.value }).run()} className={`${field} w-auto`}>
            {CALLOUTS.map((b) => <option key={b.key} value={b.key}>{b.label}</option>)}
          </select>
          <label className="flex min-w-[12rem] flex-1 items-center gap-2 text-muted">
            Title
            <input
              value={callout.title ?? ""}
              onChange={(e) => editor.chain().updateCallout({ title: e.target.value }).run()}
              onKeyDown={enter(() => editor.commands.focus())}
              className={field}
              title="Shown at the top of the box. Leave blank to show the box style's name."
            />
          </label>
          <select aria-label="Box position" value={callout.float ?? ""} onChange={(e) => c().updateCallout({ float: e.target.value || null }).run()} className={`${field} w-auto`}>
            <option value="">Full width</option>
            <option value="right">Beside the text, right</option>
            <option value="left">Beside the text, left</option>
          </select>
          <button type="button" onClick={() => c().unsetCallout().run()} className={link}>Remove box</button>
        </div>
      )}

      {editor.isActive("tab") && (
        <div className={bar}>
          <span className={tag}>tab</span>
          <label className="flex min-w-[12rem] flex-1 items-center gap-2 text-muted">
            Tab name
            <input value={tab.title ?? ""} onChange={(e) => editor.chain().updateAttributes("tab", { title: e.target.value }).run()} onKeyDown={enter(() => editor.commands.focus())} className={field} />
          </label>
          <button type="button" onClick={() => c().addTab().run()} className={link}>+ Add tab</button>
          <button type="button" onClick={() => c().deleteNode("tab").run()} className={link}>Delete this tab</button>
          <button type="button" onClick={() => c().deleteNode("tabs").run()} className="text-muted hover:text-rubric">Delete all tabs</button>
        </div>
      )}

      {editor.isActive("codeBlock") && (
        <div className={bar}>
          <span className={tag}>code</span>
          <select
            aria-label="Code language"
            value={(editor.getAttributes("codeBlock") as { language?: string }).language ?? ""}
            onChange={(e) => c().updateAttributes("codeBlock", { language: e.target.value || null }).run()}
            className={`${field} w-auto`}
          >
            {CODE_LANGUAGES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          <span className="text-xs text-muted">Colours the code for that language.</span>
        </div>
      )}

      {editor.isActive("image") && (
        <div className={bar}>
          <span className={tag}>image</span>
          <label className="flex min-w-[14rem] flex-1 items-center gap-2 text-muted">
            Description
            <input
              value={img.alt ?? ""}
              onChange={(e) => editor.chain().updateAttributes("image", { alt: e.target.value }).run()}
              onKeyDown={enter(() => editor.commands.focus())}
              title="Read aloud by screen readers and shown if the image can't load"
              className={field}
            />
          </label>
          <select aria-label="Image position" value={img.float ?? ""} onChange={(e) => c().updateAttributes("image", { float: e.target.value || null }).run()} className={`${field} w-auto`}>
            <option value="">In the line of text</option>
            <option value="center">Centred on its own line</option>
            <option value="left">Text wraps, image left</option>
            <option value="right">Text wraps, image right</option>
          </select>
          {img.width ? <button type="button" onClick={() => c().updateAttributes("image", { width: null, height: null }).run()} className={link}>Original size</button> : null}
          <button type="button" onClick={() => c().deleteSelection().run()} className="text-muted hover:text-rubric">Remove</button>
        </div>
      )}

      {editor.isActive("link") && pop !== "link" && (
        <div className={bar}>
          <span className={tag}>link</span>
          <span className="max-w-[40ch] truncate text-accent">{(editor.getAttributes("link") as { href?: string }).href}</span>
          <button type="button" onClick={onEditLink} className={link}>Edit</button>
          <button type="button" onClick={() => c().extendMarkRange("link").unsetLink().run()} className="flex items-center gap-1 text-muted hover:text-rubric">
            <Unlink className="h-3.5 w-3.5" /> Remove
          </button>
        </div>
      )}
    </>
  );
}

// ── toolbar pieces ──────────────────────────────────────────────────────

const field = "w-full border border-border bg-bg px-2 py-1.5 text-sm text-fg focus:border-accent focus:outline-none";
const smallBtn = "rounded-sm bg-accent px-3 py-1.5 text-sm text-accent-fg hover:bg-accent-strong disabled:opacity-50";

/** Enter in a popover field runs its action instead of submitting the post. */
const enter = (fn: () => void) => (e: React.KeyboardEvent) => {
  if (e.key === "Enter") {
    e.preventDefault();
    fn();
  }
};

function Group({ children, last }: { children: React.ReactNode; last?: boolean }) {
  return <div className={`flex flex-wrap items-center gap-0.5 ${last ? "" : "border-r border-border pr-1"}`}>{children}</div>;
}

function Btn({ title, onClick, active, disabled, children }: { title: string; onClick: () => void; active?: boolean; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={`grid h-8 w-8 place-items-center rounded-sm transition [&>svg]:h-4 [&>svg]:w-4 disabled:opacity-30 ${active ? "bg-accent/20 text-accent" : "text-muted hover:bg-surface-2 hover:text-fg"}`}
    >
      {children}
    </button>
  );
}

function ToolBtn({ icon, children, title, onClick, active, disabled }: { icon: React.ReactNode; children: React.ReactNode; title: string; onClick: () => void; active?: boolean; disabled?: boolean }) {
  return (
    <button
      type="button"
      title={title}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-sm px-2 py-1 transition [&>svg]:h-4 [&>svg]:w-4 disabled:opacity-40 ${active ? "bg-accent/20 text-accent" : "text-muted hover:bg-surface-2 hover:text-fg"}`}
    >
      {icon}
      {children}
    </button>
  );
}

function Select({ label, value, onChange, options, width, optionStyle }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][]; width: string; optionStyle?: (v: string) => React.CSSProperties | undefined }) {
  const known = options.some(([v]) => v === value);
  return (
    <select aria-label={label} title={label} value={known ? value : "__other"} onChange={(e) => onChange(e.target.value)} className={`${width} h-8 border border-border bg-bg px-1.5 text-sm text-fg focus:border-accent focus:outline-none`}>
      {!known && <option value="__other" disabled>Mixed</option>}
      {options.map(([v, l]) => (
        <option key={v} value={v} style={optionStyle?.(v)}>{l}</option>
      ))}
    </select>
  );
}

/** Font picker, grouped by kind; each name is shown in its own font. */
function FontSelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const known = !value || POST_FONTS.some((f) => f.value === value);
  return (
    <select aria-label="Font" title="Font" value={known ? value : "__other"} onChange={(e) => onChange(e.target.value)} className="h-8 w-36 border border-border bg-bg px-1.5 text-sm text-fg focus:border-accent focus:outline-none">
      {!known && <option value="__other" disabled>Mixed</option>}
      <option value="">Default font</option>
      {FONT_GROUPS.map((g) => (
        <optgroup key={g.key} label={g.note ? `${g.key} (${g.note})` : g.key}>
          {POST_FONTS.filter((f) => f.group === g.key).map((f) => (
            // (Symbol fonts would turn their own names into pictures, so they're listed in plain text.)
            <option key={f.value} value={f.value} style={f.group === "Symbol fonts" ? undefined : { fontFamily: f.value }}>{f.label}</option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}

function PopBtn({ title, icon, open, onToggle, active, swatch, wide, children }: { title: string; icon: React.ReactNode; open: boolean; onToggle: () => void; active?: boolean; swatch?: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <div className="relative">
      <button
        type="button"
        title={title}
        aria-label={title}
        aria-expanded={open}
        onMouseDown={(e) => e.preventDefault()}
        onClick={onToggle}
        className={`relative grid h-8 min-w-8 place-items-center rounded-sm px-1 transition [&>svg]:h-4 [&>svg]:w-4 ${open || active ? "bg-accent/20 text-accent" : "text-muted hover:bg-surface-2 hover:text-fg"}`}
      >
        {icon}
        {swatch && <span className="absolute inset-x-1.5 bottom-1 h-0.5" style={{ background: swatch }} aria-hidden />}
      </button>
      {open && (
        <div className={`absolute left-0 top-full z-30 mt-1 ${wide ? "w-80" : "w-64"} max-w-[calc(100vw-2rem)] border border-border bg-surface p-3 shadow-2xl shadow-black/40`}>
          {children}
        </div>
      )}
    </div>
  );
}

function Swatches({ colors, current, onPick, onClear, clearLabel, name = "Colour" }: { colors: string[]; current?: string; onPick: (c: string) => void; onClear: () => void; clearLabel: string; name?: string }) {
  return (
    <div>
      <div className="grid grid-cols-5 gap-1.5">
        {colors.map((col) => (
          <button key={col} type="button" title={col} aria-label={`${name} ${col}`} onMouseDown={(e) => e.preventDefault()} onClick={() => onPick(col)} className={`h-7 border ${current === col ? "border-fg" : "border-border"}`} style={{ background: col }} />
        ))}
      </div>
      <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={onClear} className="mt-2 w-full border border-border py-1.5 text-sm text-muted hover:text-fg">{clearLabel}</button>
    </div>
  );
}

function LinkForm({ editor, onDone }: { editor: TiptapEditor; onDone: () => void }) {
  const [url, setUrl] = useState(() => (editor.getAttributes("link") as { href?: string }).href ?? "");
  const slug = headingSlugger();
  const heads: { id: string; text: string }[] = [];
  editor.state.doc.descendants((n) => {
    if (n.type.name === "heading") heads.push({ id: slug(n.textContent), text: n.textContent });
  });
  const named = heads.filter((h) => h.text);
  const apply = (raw = url) => {
    const href = raw.trim();
    const chain = editor.chain().focus().extendMarkRange("link");
    if (!href) chain.unsetLink().run();
    else if (editor.state.selection.empty && !editor.isActive("link")) {
      const text = href.startsWith("#") ? (heads.find((h) => `#${h.id}` === href)?.text ?? href) : href;
      chain.insertContent({ type: "text", text, marks: [{ type: "link", attrs: { href: normalizeUrl(href) } }] }).run();
    } else chain.setLink({ href: normalizeUrl(href) }).run();
    onDone();
  };
  return (
    <div className="space-y-2">
      <label className="block text-sm text-muted">
        Link address
        <input autoFocus value={url} onChange={(e) => setUrl(e.target.value)} onKeyDown={enter(() => apply())} className={`${field} mt-1`} />
      </label>
      <p className="text-xs text-muted">Select text first to turn it into a link; otherwise the address itself is inserted. Links to other posts and threads on the forum work too.</p>
      {named.length > 0 && (
        <div>
          <p className="mb-1 text-xs text-muted">Or link to a heading in this post:</p>
          <ul className="max-h-36 overflow-y-auto border border-border">
            {named.map((h) => (
              <li key={h.id}>
                <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => apply(`#${h.id}`)} className="w-full truncate px-2 py-1 text-left text-sm hover:bg-surface-2">{h.text}</button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="flex gap-2">
        <button type="button" onClick={() => apply()} className={smallBtn}>Apply</button>
        {editor.isActive("link") && (
          <button type="button" onClick={() => (editor.chain().focus().extendMarkRange("link").unsetLink().run(), onDone())} className="text-sm text-muted hover:text-rubric">Remove link</button>
        )}
      </div>
    </div>
  );
}

function ImageForm({ onFiles, onUrl }: { onFiles: (f: File[]) => void; onUrl: (u: string) => void }) {
  const [url, setUrl] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const insertUrl = () => url.trim() && onUrl(url.trim());
  return (
    <div className="space-y-3">
      <button type="button" onClick={() => fileRef.current?.click()} className={`${smallBtn} w-full`}>Upload from your device</button>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          const files = [...(e.target.files ?? [])];
          e.target.value = "";
          if (files.length) onFiles(files);
        }}
      />
      <div className="space-y-2">
        <label className="block text-sm text-muted">
          Or an image address
          <input value={url} onChange={(e) => setUrl(e.target.value)} onKeyDown={enter(insertUrl)} className={`${field} mt-1`} />
        </label>
        <button type="button" onClick={insertUrl} className={smallBtn}>Insert</button>
      </div>
      <p className="text-xs text-muted">You can also paste or drag images straight into the post. Drag a corner to resize; click an image to set how text wraps around it.</p>
    </div>
  );
}

function MediaForm({ onInsert }: { onInsert: (kind: EmbedKind, src: string) => void }) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const go = () => {
    const m = parseMediaUrl(url);
    if (!m) return setError("That link isn't from a supported site or file type.");
    onInsert(m.kind, m.src);
  };
  return (
    <div className="space-y-2">
      <label className="block text-sm text-muted">
        Link to the video or audio
        <input autoFocus value={url} onChange={(e) => (setUrl(e.target.value), setError(null))} onKeyDown={enter(go)} className={`${field} mt-1`} />
      </label>
      <p className="text-xs text-muted">Works with YouTube, Vimeo and Spotify links, and direct links to video (.mp4, .webm) or audio (.mp3, .ogg, .wav, .m4a, .flac) files.</p>
      {error && <p role="alert" className="text-xs text-rubric">{error}</p>}
      <button type="button" onClick={go} className={smallBtn}>Embed</button>
    </div>
  );
}

function TablePicker({ onPick }: { onPick: (rows: number, cols: number) => void }) {
  const [hover, setHover] = useState<[number, number]>([0, 0]);
  const N = 8;
  return (
    <div>
      <div className="grid gap-0.5" style={{ gridTemplateColumns: `repeat(${N}, 1fr)` }} onMouseLeave={() => setHover([0, 0])}>
        {Array.from({ length: N * N }, (_, i) => {
          const r = Math.floor(i / N) + 1;
          const col = (i % N) + 1;
          const on = r <= hover[0] && col <= hover[1];
          return (
            <button
              key={i}
              type="button"
              aria-label={`${r} by ${col} table`}
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => setHover([r, col])}
              onFocus={() => setHover([r, col])}
              onClick={() => onPick(r, col)}
              className={`aspect-square border ${on ? "border-accent bg-accent/30" : "border-border bg-bg"}`}
            />
          );
        })}
      </div>
      <p className="mt-2 text-center text-sm text-muted">{hover[0] ? `${hover[0]} × ${hover[1]}` : "Choose a size"}</p>
    </div>
  );
}

function MathForm({
  initial = "", initialBlock = false, lockMode, onInsert, onDelete, onCancel,
}: {
  initial?: string;
  initialBlock?: boolean;
  lockMode?: boolean;
  onInsert: (latex: string, block: boolean) => void;
  onDelete?: () => void;
  onCancel?: () => void;
}) {
  const [latex, setLatex] = useState(initial);
  const [block, setBlock] = useState(initialBlock);
  const preview = latex.trim() ? katex.renderToString(latex, { throwOnError: false, displayMode: block }) : "";
  return (
    <div className="space-y-2">
      <label className="block text-sm text-muted">
        LaTeX
        <textarea autoFocus value={latex} onChange={(e) => setLatex(e.target.value)} rows={3} spellCheck={false} className={`${field} mt-1 font-mono`} />
      </label>
      {!lockMode && (
        <div className="flex gap-4 text-sm">
          <label className="flex items-center gap-1.5"><input type="radio" checked={!block} onChange={() => setBlock(false)} className="accent-[var(--accent)]" /> In the line</label>
          <label className="flex items-center gap-1.5"><input type="radio" checked={block} onChange={() => setBlock(true)} className="accent-[var(--accent)]" /> On its own line</label>
        </div>
      )}
      <div className="min-h-8 overflow-x-auto border border-border bg-bg px-2 py-1 text-fg" aria-label="Preview" dangerouslySetInnerHTML={{ __html: preview }} />
      <div className="flex flex-wrap gap-3">
        <button type="button" disabled={!latex.trim()} onClick={() => onInsert(latex.trim(), block)} className={smallBtn}>{lockMode ? "Update" : "Insert"}</button>
        {onDelete && <button type="button" onClick={onDelete} className="text-sm text-muted hover:text-rubric">Delete</button>}
        {onCancel && <button type="button" onClick={onCancel} className="text-sm text-muted hover:text-fg">Cancel</button>}
      </div>
    </div>
  );
}

function RubyForm({ initialBase, onInsert }: { initialBase: string; onInsert: (base: string, text: string) => void }) {
  const [base, setBase] = useState(initialBase);
  const [text, setText] = useState("");
  const go = () => base.trim() && text.trim() && onInsert(base.trim(), text.trim());
  return (
    <div className="space-y-2">
      <label className="block text-sm text-muted">Main text<input autoFocus value={base} onChange={(e) => setBase(e.target.value)} onKeyDown={enter(go)} className={`${field} mt-1`} /></label>
      <label className="block text-sm text-muted">Annotation shown above it<input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={enter(go)} className={`${field} mt-1`} /></label>
      {base && text && <p className="text-lg"><ruby>{base}<rp>(</rp><rt>{text}</rt><rp>)</rp></ruby></p>}
      <button type="button" onClick={go} disabled={!base.trim() || !text.trim()} className={smallBtn}>Insert</button>
    </div>
  );
}

function TimeForm({ onInsert }: { onInsert: (iso: string) => void }) {
  const [v, setV] = useState("");
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return (
    <div className="space-y-2">
      <label className="block text-sm text-muted">
        Date and time ({zone})
        <input autoFocus type="datetime-local" value={v} onChange={(e) => setV(e.target.value)} className={`${field} mt-1 [color-scheme:inherit]`} />
      </label>
      <p className="text-xs text-muted">Every reader sees this converted to their own timezone.</p>
      <button type="button" disabled={!v} onClick={() => onInsert(new Date(v).toISOString())} className={smallBtn}>Insert</button>
    </div>
  );
}

function CharPicker({ onPick }: { onPick: (ch: string) => void }) {
  const [group, setGroup] = useState(0);
  return (
    <div>
      <select aria-label="Character group" value={group} onChange={(e) => setGroup(Number(e.target.value))} className={`${field} mb-2 w-auto`}>
        {CHAR_GROUPS.map((g, i) => <option key={g.name} value={i}>{g.name}</option>)}
      </select>
      <div className="grid max-h-56 grid-cols-8 gap-0.5 overflow-y-auto">
        {splitChars(CHAR_GROUPS[group].chars).map((ch, i) => (
          <button key={`${ch}${i}`} type="button" title={ch} aria-label={`Insert ${ch}`} onMouseDown={(e) => e.preventDefault()} onClick={() => onPick(ch)} className="grid h-8 place-items-center border border-transparent text-lg hover:border-accent hover:bg-surface-2">
            {ch}
          </button>
        ))}
      </div>
    </div>
  );
}

const SHORTCUTS: [string, string][] = [
  ["Ctrl+B / I / U", "Bold / italic / underline"],
  ["Ctrl+Shift+S", "Strikethrough"],
  ["Ctrl+E", "Inline code"],
  ["Ctrl+K", "Link"],
  ["Ctrl+F or Ctrl+H", "Find and replace"],
  ["Ctrl+Z / Ctrl+Shift+Z", "Undo / redo"],
  ["Ctrl+Alt+1 … 4", "Heading 1 … 4"],
  ["Ctrl+Alt+0", "Normal text"],
  ["Ctrl+Shift+7 / 8 / 9", "Numbered list / bulleted list / checklist"],
  ["Ctrl+Shift+B", "Quote"],
  ["Ctrl+Shift+L / E / R / J", "Align left / centre / right / justify"],
  ["Tab / Shift+Tab", "Indent / outdent a list item"],
  ["Shift+Enter", "Line break without starting a new paragraph"],
  ["# to ####", "At the start of a line: heading"],
  ["- or *", "At the start of a line: bulleted list"],
  ["1.", "At the start of a line: numbered list"],
  ["[ ]", "At the start of a line: checklist"],
  [">", "At the start of a line: quote"],
  ["```", "At the start of a line: code block"],
  ["---", "At the start of a line: divider"],
  ["**…** / *…* / ~~…~~ / `…`", "Bold / italic / strikethrough / code"],
  ["$$…$$", "Maths in the line of text"],
  ["@", "Mention a member"],
];

function ShortcutsDialog({ onClose }: { onClose: () => void }) {
  return (
    <Modal open onClose={onClose} labelledBy="kb-title" className="w-[min(94vw,40rem)]">
      <h2 id="kb-title" className="mb-4 font-display text-2xl">Keyboard shortcuts</h2>
      <p className="mb-3 text-sm text-muted">On a Mac, use Cmd instead of Ctrl.</p>
      <table className="w-full text-sm">
        <tbody>
          {SHORTCUTS.map(([k, d]) => (
            <tr key={k} className="border-t border-border">
              <td className="py-1.5 pr-4 font-mono text-accent">{k}</td>
              <td className="py-1.5 text-fg">{d}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Modal>
  );
}
