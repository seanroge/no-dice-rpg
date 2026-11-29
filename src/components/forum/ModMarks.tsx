"use client";

import { useState } from "react";
import Modal, { inputClass, labelClass, primaryBtn, secondaryBtn } from "@/components/ui/Modal";
import { StorageFullError } from "@/lib/forum/localStore";
import type { ForumSection, ModMark } from "@/lib/forum/types";
import { formatWhen } from "./ForumBits";

export type MarkInput = Omit<ModMark, "by" | "at">;

const KINDS: { key: ModMark["kind"]; label: string; description: string }[] = [
  { key: "duplicate", label: "Duplicate", description: "It repeats something already posted." },
  { key: "wrong-place", label: "Wrong place", description: "It was posted somewhere it doesn't belong." },
];

const isLink = (v: string) => /^https?:\/\//i.test(v) || v.startsWith("/");
const linkProps = (url: string) => (url.startsWith("/") ? {} : { target: "_blank", rel: "noopener noreferrer nofollow ugc" });

/**
 * Banner on a marked thread or post. Everyone sees it; the author (or a
 * moderator) can clear it once the problem is fixed.
 */
export function MarkBanner({
  mark, what, boardName, nameOf, canClear, clearLabel, onClear, onEdit,
}: {
  mark: ModMark;
  what: "thread" | "post";
  boardName: (id: string) => string | undefined;
  nameOf: (id: string) => string;
  canClear: boolean;
  clearLabel: string;
  onClear: () => void;
  onEdit?: () => void;
}) {
  const place = mark.kind === "wrong-place" ? (mark.boardId ? boardName(mark.boardId) : undefined) : undefined;
  const target = mark.kind === "duplicate" ? mark.original : mark.where;
  return (
    <div role="note" className="border border-dashed border-rubric/60 bg-rubric/5 px-5 py-3 text-sm">
      <p className="text-fg">
        <span className="mr-2 font-caps text-[0.7rem] tracking-[0.12em] text-rubric">{mark.kind === "duplicate" ? "duplicate" : "wrong place"}</span>
        A moderator marked this {what} as {mark.kind === "duplicate" ? "a duplicate" : "being in the wrong place"}
        {place && <>; it belongs in <strong>{place}</strong></>}.
        {target && (
          <>
            {" "}
            <a href={target} {...linkProps(target)} className="text-accent underline underline-offset-2">
              {mark.kind === "duplicate" ? "See the original" : "See where it belongs"}
            </a>
            .
          </>
        )}
      </p>
      {mark.note && <p className="mt-1 whitespace-pre-line text-muted">{mark.note}</p>}
      <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
        <span>
          Marked by {nameOf(mark.by)} · {formatWhen(mark.at)}. The mark stays until the author fixes it.
        </span>
        {canClear && (
          <button type="button" onClick={onClear} className="text-accent hover:underline">{clearLabel}</button>
        )}
        {onEdit && (
          <button type="button" onClick={onEdit} className="text-accent hover:underline">Change mark</button>
        )}
      </p>
    </div>
  );
}

/** Moderator dialog: mark a thread or post as a duplicate or in the wrong place. */
export function MarkDialog({
  what, current, sections, currentBoardId, onSave, onClose,
}: {
  what: "thread" | "post";
  current?: ModMark;
  /** Threads pick the board they belong on; posts give a link instead. */
  sections?: ForumSection[];
  currentBoardId?: string;
  onSave: (mark: MarkInput) => void;
  onClose: () => void;
}) {
  const [kind, setKind] = useState<ModMark["kind"]>(current?.kind ?? "duplicate");
  const [original, setOriginal] = useState(current?.original ?? "");
  const [boardId, setBoardId] = useState(current?.boardId ?? "");
  const [where, setWhere] = useState(current?.where ?? "");
  const [note, setNote] = useState(current?.note ?? "");
  const [error, setError] = useState("");

  function save() {
    const o = original.trim();
    const w = where.trim();
    if (kind === "duplicate" && o && !isLink(o)) return setError("The original should be a full web address or a page on this site.");
    if (kind === "wrong-place" && w && !isLink(w)) return setError("Where it belongs should be a full web address or a page on this site.");
    try {
      onSave({
        kind,
        original: kind === "duplicate" ? o || undefined : undefined,
        boardId: kind === "wrong-place" && sections ? boardId || undefined : undefined,
        where: kind === "wrong-place" && !sections ? w || undefined : undefined,
        note: note.trim() || undefined,
      });
      onClose();
    } catch (e) {
      setError(e instanceof StorageFullError ? e.message : "Couldn't save the mark.");
    }
  }

  return (
    <Modal open onClose={onClose} labelledBy="mm-title" className="w-[min(94vw,34rem)]">
      <h2 id="mm-title" className="mb-1 font-display text-2xl">Mark {what}</h2>
      <p className="mb-5 text-sm text-muted">
        Everyone sees the mark on the {what}. It isn&apos;t a penalty, and it stays until the author fixes the problem.
      </p>
      <div className="space-y-5">
        <fieldset>
          <legend className={labelClass}>Problem</legend>
          <div className="space-y-2">
            {KINDS.map((k) => (
              <label key={k.key} className="flex cursor-pointer items-start gap-3">
                <input type="radio" name="mm-kind" checked={kind === k.key} onChange={() => setKind(k.key)} className="mt-1 accent-[var(--accent)]" />
                <span>
                  <span className="text-fg">{k.label}</span>
                  <span className="block text-sm text-muted">{k.description}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        {kind === "duplicate" && (
          <div>
            <label htmlFor="mm-original" className={labelClass}>Original (optional)</label>
            <input id="mm-original" value={original} onChange={(e) => setOriginal(e.target.value)} className={inputClass} />
            <p className="mt-1 text-xs text-muted">A link to the {what} this one repeats.</p>
          </div>
        )}

        {kind === "wrong-place" && sections && (
          <div>
            <label htmlFor="mm-board" className={labelClass}>Belongs in (optional)</label>
            <select id="mm-board" value={boardId} onChange={(e) => setBoardId(e.target.value)} className={inputClass}>
              <option value="">Not specified</option>
              {sections.map((s) =>
                s.boards.length === 1 ? (
                  s.boards[0].id !== currentBoardId && <option key={s.id} value={s.boards[0].id}>{s.name}</option>
                ) : (
                  <optgroup key={s.id} label={s.name}>
                    {s.boards.filter((b) => b.id !== currentBoardId).map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </optgroup>
                ),
              )}
            </select>
            <p className="mt-1 text-xs text-muted">Moving the thread clears the mark automatically.</p>
          </div>
        )}

        {kind === "wrong-place" && !sections && (
          <div>
            <label htmlFor="mm-where" className={labelClass}>Belongs in (optional)</label>
            <input id="mm-where" value={where} onChange={(e) => setWhere(e.target.value)} className={inputClass} />
            <p className="mt-1 text-xs text-muted">A link to the thread or page where this post should go.</p>
          </div>
        )}

        <div>
          <label htmlFor="mm-note" className={labelClass}>Note to the author (optional)</label>
          <textarea id="mm-note" value={note} onChange={(e) => setNote(e.target.value)} rows={3} maxLength={500} className={inputClass} />
          <p className="mt-1 text-xs text-muted">Shown under the mark. Explain what needs fixing if it isn&apos;t obvious.</p>
        </div>

        {error && <p role="alert" className="text-sm text-rubric">{error}</p>}
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={save} className={`${primaryBtn} sm:w-auto`}>{current ? "save mark" : "mark " + what}</button>
          <button type="button" onClick={onClose} className={secondaryBtn}>cancel</button>
        </div>
      </div>
    </Modal>
  );
}
