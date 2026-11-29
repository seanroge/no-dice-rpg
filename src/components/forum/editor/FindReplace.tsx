"use client";

import type { Editor } from "@tiptap/react";
import type { Node as PMNode } from "@tiptap/pm/model";
import { X } from "lucide-react";
import { useMemo, useState } from "react";

type Match = { from: number; to: number };

/** All matches of the query in the document, as document positions. */
export function findMatches(doc: PMNode, query: string, opts: { caseSensitive: boolean; wholeWord: boolean }): Match[] {
  if (!query) return [];
  const esc = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(opts.wholeWord ? `(?<![\\p{L}\\p{N}_])${esc}(?![\\p{L}\\p{N}_])` : esc, `gu${opts.caseSensitive ? "" : "i"}`);
  const out: Match[] = [];
  doc.descendants((node, pos) => {
    if (!node.isTextblock) return true;
    // Text of the block, with a map from string offset back to document position.
    let text = "";
    const map: number[] = [];
    node.forEach((child, offset) => {
      const start = pos + 1 + offset;
      const t = child.isText ? child.text! : "￼";
      for (let i = 0; i < t.length; i++) map.push(start + i);
      text += t;
    });
    for (const m of text.matchAll(re)) {
      if (!m[0].length) continue;
      out.push({ from: map[m.index!], to: map[m.index! + m[0].length - 1] + 1 });
    }
    return false;
  });
  return out;
}

export default function FindReplace({ editor, onClose }: { editor: Editor; onClose: () => void }) {
  const [query, setQuery] = useState("");
  const [replacement, setReplacement] = useState("");
  const [caseSensitive, setCase] = useState(false);
  const [wholeWord, setWhole] = useState(false);
  const [current, setCurrent] = useState(0);
  const [note, setNote] = useState<string | null>(null);

  // Recomputed whenever the document changes (the editor re-renders on every transaction).
  const matches = useMemo(
    () => findMatches(editor.state.doc, query, { caseSensitive, wholeWord }),
    [editor.state.doc, query, caseSensitive, wholeWord],
  );
  const idx = matches.length ? current % matches.length : 0;

  function go(i: number) {
    if (!matches.length) return;
    const n = (i + matches.length) % matches.length;
    setCurrent(n);
    const m = matches[n];
    editor.chain().setTextSelection(m).scrollIntoView().run();
  }

  function replaceOne() {
    const m = matches[idx];
    if (!m) return;
    editor.chain().focus().insertContentAt(m, replacement ? { type: "text", text: replacement } : []).run();
    setNote(null);
  }

  function replaceAll() {
    if (!matches.length) return;
    const { tr } = editor.state;
    for (const m of [...matches].reverse()) {
      if (replacement) tr.insertText(replacement, m.from, m.to);
      else tr.delete(m.from, m.to);
    }
    editor.view.dispatch(tr);
    setNote(`Replaced ${matches.length}.`);
  }

  const field = "min-w-0 flex-1 border border-border bg-bg px-2 py-1 text-sm text-fg focus:border-accent focus:outline-none";
  const btn = "rounded-sm border border-border px-2.5 py-1 text-sm text-muted hover:border-accent hover:text-fg disabled:opacity-40";

  return (
    <div className="flex flex-wrap items-center gap-2 border-t border-border px-3 py-2" role="search" aria-label="Find and replace">
      <input
        autoFocus
        aria-label="Find"
        title="Find"
        value={query}
        onChange={(e) => (setQuery(e.target.value), setCurrent(0), setNote(null))}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            go(e.shiftKey ? idx - 1 : idx + 1);
          }
        }}
        className={field}
      />
      <span className="w-20 text-center text-xs text-muted">{query ? (matches.length ? `${idx + 1} of ${matches.length}` : "no matches") : "find"}</span>
      <button type="button" className={btn} disabled={!matches.length} onClick={() => go(idx - 1)} title="Previous (Shift+Enter)">↑</button>
      <button type="button" className={btn} disabled={!matches.length} onClick={() => go(idx + 1)} title="Next (Enter)">↓</button>
      <input
        aria-label="Replace with"
        title="Replace with"
        value={replacement}
        onChange={(e) => setReplacement(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), replaceOne())}
        className={field}
      />
      <button type="button" className={btn} disabled={!matches.length} onClick={replaceOne}>Replace</button>
      <button type="button" className={btn} disabled={!matches.length} onClick={replaceAll}>Replace all</button>
      <label className="flex items-center gap-1 text-xs text-muted">
        <input type="checkbox" checked={caseSensitive} onChange={(e) => setCase(e.target.checked)} className="accent-[var(--accent)]" /> Match case
      </label>
      <label className="flex items-center gap-1 text-xs text-muted">
        <input type="checkbox" checked={wholeWord} onChange={(e) => setWhole(e.target.checked)} className="accent-[var(--accent)]" /> Whole words
      </label>
      {note && <span className="text-xs text-accent">{note}</span>}
      <button type="button" onClick={onClose} aria-label="Close find and replace" className="ml-auto text-muted hover:text-fg">
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
