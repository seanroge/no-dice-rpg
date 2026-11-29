"use client";

import { useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import Modal, { inputClass, labelClass, primaryBtn, secondaryBtn } from "@/components/ui/Modal";
import { buildEpub, buildHtml, download, fileName, printThread, type ExportEntry, type ExportMeta } from "@/lib/forum/exportThread";
import { READING_FONTS } from "@/lib/forum/fonts";
import { createPoll, setThreadmark, StorageFullError, updateThread } from "@/lib/forum/localStore";
import type { ForumPost, ForumSection, ForumThread, GameDetails, PollDraft, Threadmark } from "@/lib/forum/types";
import { formatWhen } from "./ForumBits";
import PollComposer, { emptyPoll, pollError } from "./PollComposer";
import ThreadDetailsFields, { detailsError, type DetailsValue } from "./ThreadDetailsFields";
import ThreadmarkPicker, { threadmarkError } from "./ThreadmarkPicker";
import { DEFAULT_READING, setReadingSettings, useReadingSettings, type ReadingSettings } from "./useReadingSettings";

const errText = (e: unknown, fallback: string) => (e instanceof StorageFullError ? e.message : fallback);

export function ThreadmarkDialog({ thread, post, onClose }: { thread: ForumThread; post: ForumPost; onClose: () => void }) {
  const { user } = useAuth();
  const [mark, setMark] = useState<Threadmark>(post.threadmark ?? { category: "Chapter", title: "" });
  const [error, setError] = useState<string | null>(null);
  const save = (m: Threadmark | null) => {
    if (!user) return;
    try {
      setThreadmark(thread, post, m, user);
      onClose();
    } catch (e) {
      setError(errText(e, "Couldn't save the threadmark."));
    }
  };
  return (
    <Modal open onClose={onClose} labelledBy="tm-title" className="w-[min(92vw,38rem)]">
      <h2 id="tm-title" className="mb-1 font-display text-2xl">{post.threadmark ? "Edit threadmark" : "Threadmark this post"}</h2>
      <p className="mb-5 text-sm text-muted">Post from {formatWhen(post.createdAt)}.</p>
      <ThreadmarkPicker value={mark} onChange={(m) => (setMark(m), setError(null))} idPrefix="tm-edit" />
      {error && <p role="alert" className="mt-3 text-sm text-rubric">{error}</p>}
      <div className="mt-5 flex flex-wrap gap-3">
        <button
          type="button"
          className={`${primaryBtn} w-auto`}
          onClick={() => {
            const err = threadmarkError(mark);
            if (err) return setError(err);
            save({ category: mark.category.trim(), title: mark.title.trim() });
          }}
        >
          save
        </button>
        {post.threadmark && (
          <button type="button" className={secondaryBtn} onClick={() => save(null)}>remove threadmark</button>
        )}
      </div>
    </Modal>
  );
}

export function PollDialog({ thread, onClose }: { thread: ForumThread; onClose: () => void }) {
  const { user } = useAuth();
  const [draft, setDraft] = useState<PollDraft>(emptyPoll);
  const [error, setError] = useState<string | null>(null);
  function start() {
    const err = pollError(draft);
    if (err) return setError(err);
    if (!user) return;
    try {
      const id = createPoll(thread, draft, user);
      onClose();
      requestAnimationFrame(() => document.getElementById(`poll-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }));
    } catch (e) {
      setError(errText(e, "Couldn't start the poll."));
    }
  }
  return (
    <Modal open onClose={onClose} labelledBy="poll-title" className="w-[min(94vw,46rem)]">
      <h2 id="poll-title" className="mb-1 font-display text-2xl">Start a poll</h2>
      <p className="mb-5 text-sm text-muted">The poll goes into the thread as its own entry, after the latest post. No post is needed.</p>
      <PollComposer value={draft} onChange={(d) => (setDraft(d), setError(null))} idPrefix="new-poll" />
      {error && <p role="alert" className="mt-3 text-sm text-rubric">{error}</p>}
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" className={`${primaryBtn} w-auto`} onClick={start}>start poll</button>
        <button type="button" className={secondaryBtn} onClick={onClose}>cancel</button>
      </div>
    </Modal>
  );
}

/** Edit a thread after it's posted: title, tags, details, game details, and where it lives. */
export function EditDetailsDialog({
  thread, sections, people, onClose,
}: {
  thread: ForumThread;
  sections: ForumSection[];
  people: { id: string; name: string }[];
  onClose: () => void;
}) {
  const { user } = useAuth();
  const owner = !!user && (user.id === thread.authorId || user.role === "moderator" || user.role === "admin");
  const [title, setTitle] = useState(thread.title);
  const [tags, setTags] = useState(thread.tags.join(", "));
  const [boardId, setBoardId] = useState(thread.boardId);
  const [game, setGame] = useState<GameDetails | undefined>(thread.game);
  const [details, setDetails] = useState<DetailsValue>({
    summary: thread.summary, rating: thread.rating, warnings: thread.warnings, storyStatus: thread.storyStatus, plannedChapters: thread.plannedChapters,
    coAuthorIds: thread.coAuthorIds, series: thread.series, inspiredBy: thread.inspiredBy, membersOnly: thread.membersOnly,
  });
  const [error, setError] = useState<string | null>(null);

  function save() {
    if (!user) return;
    const err = (!title.trim() && "The thread needs a title.") || detailsError(details);
    if (err) return setError(err);
    const tagList = [...new Set(tags.split(",").map((t) => t.trim().toLowerCase().replace(/^#/, "").replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "")).filter(Boolean))].slice(0, 10);
    const patch: Parameters<typeof updateThread>[1] = { title: title.trim(), tags: tagList, game, ...details, summary: details.summary?.trim() || undefined };
    // Only the author or a moderator may move the thread or change its co-authors.
    if (owner) patch.boardId = boardId;
    else delete patch.coAuthorIds;
    try {
      updateThread(thread, patch, user);
      onClose();
    } catch (e) {
      setError(errText(e, "Couldn't save the changes."));
    }
  }

  const boards = sections.flatMap((s) => s.boards.map((b) => ({ ...b, group: s.name, solo: s.boards.length === 1 })));
  const setG = (patch: Partial<GameDetails>) => setGame((g) => ({ format: "online", ...g, ...patch }));

  return (
    <Modal open onClose={onClose} labelledBy="ed-title" className="w-[min(96vw,56rem)]">
      <h2 id="ed-title" className="mb-5 font-display text-2xl">Thread details</h2>
      <div className="space-y-5">
        <div className="fill-row gap-5 [--item-min:16rem]">
          <div className="[flex-grow:2]">
            <label htmlFor="ed-name" className={labelClass}>Thread title</label>
            <input id="ed-name" value={title} maxLength={140} onChange={(e) => setTitle(e.target.value)} className={inputClass} />
          </div>
          {owner && (
            <div>
              <label htmlFor="ed-board" className={labelClass}>Posted in</label>
              <select id="ed-board" value={boardId} onChange={(e) => setBoardId(e.target.value)} className={inputClass}>
                {sections.map((s) =>
                  s.boards.length === 1 ? (
                    <option key={s.id} value={s.boards[0].id}>{s.name}</option>
                  ) : (
                    <optgroup key={s.id} label={s.name}>
                      {s.boards.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                    </optgroup>
                  ),
                )}
              </select>
              <p className="mt-1 text-xs text-muted">Moves the thread, for example to Full Games or Completed.</p>
            </div>
          )}
        </div>
        <div>
          <label htmlFor="ed-tags" className={labelClass}>Tags</label>
          <input id="ed-tags" value={tags} onChange={(e) => setTags(e.target.value)} className={inputClass} />
          <p className="mt-1 text-xs text-muted">Separate tags with commas. Up to 10.</p>
        </div>
        {(game || boards.find((b) => b.id === boardId)?.kind.endsWith("games")) && (
          <fieldset className="fill-row gap-4 border border-rubric/40 p-4 [--item-min:11rem]">
            <legend className="px-2 font-caps text-xs tracking-[0.12em] text-rubric">game details</legend>
            <div>
              <label htmlFor="ed-format" className={labelClass}>Format</label>
              <select id="ed-format" value={game?.format ?? "online"} onChange={(e) => setG({ format: e.target.value as GameDetails["format"] })} className={inputClass}>
                <option value="online">Online</option>
                <option value="in-person">In person</option>
                <option value="either">Either</option>
              </select>
            </div>
            <div>
              <label htmlFor="ed-sched" className={labelClass}>Schedule</label>
              <input id="ed-sched" value={game?.schedule ?? ""} onChange={(e) => setG({ schedule: e.target.value })} className={inputClass} />
            </div>
            <div>
              <label htmlFor="ed-where" className={labelClass}>Timezone or location</label>
              <input id="ed-where" value={game?.timezone ?? game?.location ?? ""} onChange={(e) => setG(game?.format === "online" ? { timezone: e.target.value } : { location: e.target.value })} className={inputClass} />
            </div>
            <div>
              <label htmlFor="ed-seats" className={labelClass}>Seats (open / total)</label>
              <div className="flex items-center gap-2">
                <input id="ed-seats" type="number" min={0} value={game?.seatsOpen ?? ""} onChange={(e) => setG({ seatsOpen: e.target.value ? Number(e.target.value) : undefined })} className={inputClass} aria-label="Open seats" />
                <span className="text-muted">/</span>
                <input type="number" min={1} value={game?.seatsTotal ?? ""} onChange={(e) => setG({ seatsTotal: e.target.value ? Number(e.target.value) : undefined })} className={inputClass} aria-label="Total seats" />
              </div>
            </div>
          </fieldset>
        )}
        <ThreadDetailsFields value={details} onChange={setDetails} idPrefix="ed" people={people.filter((p) => p.id !== thread.authorId)} canSetCoAuthors={owner} />
      </div>
      {error && <p role="alert" className="mt-4 text-sm text-rubric">{error}</p>}
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" className={`${primaryBtn} w-auto`} onClick={save}>save details</button>
        <button type="button" className={secondaryBtn} onClick={onClose}>cancel</button>
      </div>
    </Modal>
  );
}

/** Download the thread (or its threadmarks) as HTML or EPUB, or print / save as PDF. */
export function DownloadDialog({
  meta, categories, entriesFor, onClose,
}: {
  meta: ExportMeta;
  categories: string[];
  /** scope: a threadmark category, "author" (posts by the author and co-authors) or "all". */
  entriesFor: (scope: string) => ExportEntry[];
  onClose: () => void;
}) {
  const [scope, setScope] = useState(categories[0] ?? "author");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const entries = entriesFor(scope);
  const title = categories.includes(scope) && scope !== categories[0] ? `${meta.title} (${scope})` : meta.title;

  async function go(kind: "html" | "epub" | "print") {
    if (!entries.length) return setNote("Nothing to download in that selection.");
    setBusy(true);
    try {
      if (kind === "html") download(fileName(title, "html"), new Blob([buildHtml({ ...meta, title }, entries)], { type: "text/html" }));
      if (kind === "epub") download(fileName(title, "epub"), await buildEpub({ ...meta, title }, entries));
      if (kind === "print" && !printThread({ ...meta, title }, entries)) setNote("Your browser blocked the print window. Allow pop-ups for this site and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open onClose={onClose} labelledBy="dl-title" className="w-[min(94vw,36rem)]">
      <h2 id="dl-title" className="mb-4 font-display text-2xl">Download</h2>
      <fieldset className="space-y-2">
        <legend className={labelClass}>What to include</legend>
        {categories.map((c) => (
          <label key={c} className="flex items-center gap-2">
            <input type="radio" name="dl-scope" checked={scope === c} onChange={() => setScope(c)} className="accent-[var(--accent)]" />
            Threadmarks: {c} <span className="text-sm text-muted">({entriesFor(c).length})</span>
          </label>
        ))}
        <label className="flex items-center gap-2">
          <input type="radio" name="dl-scope" checked={scope === "author"} onChange={() => setScope("author")} className="accent-[var(--accent)]" />
          Every post by the author{meta.author.includes(",") ? "s" : ""} <span className="text-sm text-muted">({entriesFor("author").length})</span>
        </label>
        <label className="flex items-center gap-2">
          <input type="radio" name="dl-scope" checked={scope === "all"} onChange={() => setScope("all")} className="accent-[var(--accent)]" />
          The whole thread, replies included <span className="text-sm text-muted">({entriesFor("all").length})</span>
        </label>
      </fieldset>
      {note && <p role="alert" className="mt-3 text-sm text-rubric">{note}</p>}
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" disabled={busy} className={`${primaryBtn} w-auto`} onClick={() => go("epub")}>EPUB (e-readers)</button>
        <button type="button" disabled={busy} className={secondaryBtn} onClick={() => go("html")}>HTML file</button>
        <button type="button" disabled={busy} className={secondaryBtn} onClick={() => go("print")}>Print or save as PDF</button>
      </div>
    </Modal>
  );
}

/** Font, size, spacing and width for reading posts. Saved in this browser. */
export function ReadingSettingsDialog({ onClose }: { onClose: () => void }) {
  const s = useReadingSettings();
  const set = (patch: Partial<ReadingSettings>) => setReadingSettings({ ...s, ...patch });
  return (
    <Modal open onClose={onClose} labelledBy="rs-title" className="w-[min(94vw,32rem)]">
      <h2 id="rs-title" className="mb-1 font-display text-2xl">Reading settings</h2>
      <p className="mb-5 text-sm text-muted">Changes how posts look to you, on every thread. Saved in this browser.</p>
      <div className="space-y-5">
        <div>
          <label htmlFor="rs-font" className={labelClass}>Font</label>
          <select id="rs-font" value={s.font} onChange={(e) => set({ font: e.target.value })} className={inputClass}>
            <option value="">As the writer chose</option>
            {READING_FONTS.map((f) => <option key={f.value} value={f.value} style={{ fontFamily: f.value }}>{f.label}</option>)}
          </select>
        </div>
        <Range label="Text size" value={s.size} min={0.8} max={1.6} step={0.05} show={(v) => `${Math.round(v * 100)}%`} onChange={(v) => set({ size: v })} />
        <Range label="Line spacing" value={s.leading} min={1.3} max={2.4} step={0.1} show={(v) => v.toFixed(1)} onChange={(v) => set({ leading: v })} />
        <div>
          <p className={labelClass}>Text width</p>
          <div className="flex flex-wrap gap-2">
            {(["full", "comfortable", "narrow"] as const).map((w) => (
              <button key={w} type="button" aria-pressed={s.width === w} onClick={() => set({ width: w })} className={`rounded-sm border px-3 py-1.5 text-sm ${s.width === w ? "border-accent bg-accent/15 text-accent" : "border-border text-muted hover:text-fg"}`}>
                {w === "full" ? "Full width" : w === "comfortable" ? "Comfortable" : "Narrow"}
              </button>
            ))}
          </div>
        </div>
        <button type="button" onClick={() => setReadingSettings(DEFAULT_READING)} className="text-sm text-muted hover:text-fg">Reset to defaults</button>
      </div>
    </Modal>
  );
}

function Range({ label, value, min, max, step, show, onChange }: { label: string; value: number; min: number; max: number; step: number; show: (v: number) => string; onChange: (v: number) => void }) {
  return (
    <label className="block">
      <span className={`${labelClass} flex justify-between`}>
        {label} <span className="normal-case tracking-normal text-fg">{show(value)}</span>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
    </label>
  );
}
