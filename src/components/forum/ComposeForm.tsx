"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import Avatar from "@/components/auth/Avatar";
import { inputClass, labelClass } from "@/components/ui/Modal";
import { isEmptyHtml, sanitizePostHtml } from "@/lib/forum/html";
import { createThread, StorageFullError } from "@/lib/forum/localStore";
import type { BoardKind, ForumUser, GameDetails } from "@/lib/forum/types";
import { newThreadBtn } from "./AuthGatedButton";
import Editor, { clearDraft } from "./Editor";
import PostOptions, { postOptionsError, type PostOptionValues } from "./PostOptions";
import ThreadDetailsFields, { detailsError, type DetailsValue } from "./ThreadDetailsFields";
import { useMembers } from "./useMembers";

export type ComposeBoard = { id: string; label: string; group: string; description: string; kind: BoardKind };

const DRAFT = "new-thread";
const slug = (t: string) => t.trim().toLowerCase().replace(/^#/, "").replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
const singular = (t: string) => t.replace(/s$/, "");

/**
 * New-thread page. Two separate steps: the thread itself (where it goes,
 * title, tags), then the first post in it. Polls and threadmarks are not
 * here: they're thread tools on the thread's own page.
 */
export default function ComposeForm({ boards, users }: { boards: ComposeBoard[]; users: Pick<ForumUser, "id" | "displayName">[] }) {
  const params = useSearchParams();
  const router = useRouter();
  const { user, openAuth } = useAuth();

  const [boardId, setBoardId] = useState(() => boards.find((b) => b.id === params.get("board"))?.id ?? boards[0]?.id);
  const [title, setTitle] = useState("");
  const [html, setHtml] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [tagDraft, setTagDraft] = useState("");
  const [tagNote, setTagNote] = useState<string | null>(null);
  const [game, setGame] = useState<GameDetails>({ format: "online" });
  const [details, setDetails] = useState<DetailsValue>({});
  const [options, setOptions] = useState<PostOptionValues>({});
  const [error, setError] = useState<string | null>(null);
  const members = useMembers(users);
  const board = boards.find((b) => b.id === boardId);
  const groups = [...new Set(boards.map((b) => b.group))];

  if (!user) {
    return (
      <div className="border border-border bg-surface/70 p-8 text-center">
        <p className="text-lg text-fg">Sign in to start a thread.</p>
        <div className="mt-5 flex justify-center gap-3">
          <button type="button" onClick={() => openAuth("signin", "to start a thread")} className={newThreadBtn}>
            sign in
          </button>
          <button
            type="button"
            onClick={() => openAuth("signup", "to start a thread")}
            className="rounded-sm border border-border px-5 py-2.5 font-caps text-sm tracking-[0.12em] hover:border-accent hover:text-accent"
          >
            create account
          </button>
        </div>
      </div>
    );
  }

  // Where a thread is posted already decides which list it's in, so a tag
  // repeating it (any section or list name) adds nothing.
  const placeNames = new Set(boards.flatMap((b) => [b.label, b.group]).flatMap((n) => [slug(n), singular(slug(n))]));

  function addTag() {
    const t = slug(tagDraft);
    setTagDraft("");
    if (!t) return;
    if (placeNames.has(t) || placeNames.has(singular(t))) {
      setTagNote(`"${t}" is a place on the forum, not a tag. Choose where the thread goes with "Post in" above.`);
      return;
    }
    setTagNote(null);
    if (!tags.includes(t) && tags.length < 10) setTags([...tags, t]);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !boardId) return;
    const body = sanitizePostHtml(html);
    const err =
      (!title.trim() && "Give the thread a title.") || (isEmptyHtml(body) && "Write the first post.") || detailsError(details) || postOptionsError(options);
    if (err) return setError(err);
    const note = (h?: string) => (h && !isEmptyHtml(h) ? sanitizePostHtml(h) : undefined);
    try {
      const id = createThread(
        {
          boardId,
          title,
          tags,
          game: board?.kind === "open-games" ? game : undefined,
          ...details,
          summary: details.summary?.trim() || undefined,
          inspiredBy: details.inspiredBy && { ...details.inspiredBy, url: details.inspiredBy.url.trim() },
          post: { body, summary: options.summary?.trim() || undefined, noteTop: note(options.noteTop), noteBottom: note(options.noteBottom) },
        },
        user,
      );
      for (const k of [DRAFT, `${DRAFT}.top`, `${DRAFT}.bottom`]) clearDraft(k);
      router.push(`/forum/thread/${id}`);
    } catch (e) {
      setError(e instanceof StorageFullError ? e.message : "Couldn't create the thread.");
    }
  }

  const setG = (patch: Partial<GameDetails>) => setGame((g) => ({ ...g, ...patch }));

  return (
    <form onSubmit={submit} className="space-y-8" noValidate>
      {/* ── Step 1: the thread ── */}
      <fieldset className="min-w-0 border border-border bg-surface/70">
        <legend className="ml-4 px-2">
          <Step n={1} title="The thread" />
        </legend>
        <div className="space-y-5 p-6 pt-3">
          <div className="fill-row gap-5 [--item-min:16rem]">
            <div>
              <label htmlFor="board" className={labelClass}>Post in</label>
              <select id="board" value={boardId} onChange={(e) => setBoardId(e.target.value)} className={inputClass}>
                {groups.map((g) => {
                  const inGroup = boards.filter((b) => b.group === g);
                  return inGroup.length === 1 && inGroup[0].label === g ? (
                    <option key={g} value={inGroup[0].id}>{g}</option>
                  ) : (
                    <optgroup key={g} label={g}>
                      {inGroup.map((b) => (
                        <option key={b.id} value={b.id}>{b.label}</option>
                      ))}
                    </optgroup>
                  );
                })}
              </select>
              {board && <p className="mt-1.5 text-sm text-muted">{board.description}</p>}
            </div>
            <div className="[flex-grow:3]">
              <label htmlFor="title" className={labelClass}>Thread title</label>
              <input id="title" value={title} onChange={(e) => (setTitle(e.target.value), setError(null))} maxLength={140} className={inputClass} />
              <p className="mt-1.5 text-sm text-muted">Shown in the thread list and at the top of the thread.</p>
            </div>
          </div>

          {board?.kind === "open-games" && (
            <fieldset className="fill-row gap-5 border border-rubric/40 p-4 [--item-min:12rem]">
              <legend className="px-2 font-caps text-xs tracking-[0.12em] text-rubric">game details</legend>
              <div>
                <label htmlFor="format" className={labelClass}>Format</label>
                <select id="format" value={game.format} onChange={(e) => setG({ format: e.target.value as GameDetails["format"] })} className={inputClass}>
                  <option value="online">Online</option>
                  <option value="in-person">In person</option>
                  <option value="either">Either</option>
                </select>
              </div>
              <div>
                <label htmlFor="schedule" className={labelClass}>Schedule</label>
                <input id="schedule" value={game.schedule ?? ""} onChange={(e) => setG({ schedule: e.target.value })} className={inputClass} />
              </div>
              <div>
                <label htmlFor="where" className={labelClass}>{game.format === "online" ? "Timezone" : "Location"}</label>
                <input
                  id="where"
                  value={(game.format === "online" ? game.timezone : game.location) ?? ""}
                  onChange={(e) => setG(game.format === "online" ? { timezone: e.target.value } : { location: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="seats" className={labelClass}>Seats (open / total)</label>
                <div className="flex items-center gap-2">
                  <input id="seats" type="number" min={0} max={12} value={game.seatsOpen ?? ""} onChange={(e) => setG({ seatsOpen: e.target.value ? Number(e.target.value) : undefined })} className={inputClass} aria-label="Open seats" />
                  <span className="text-muted">/</span>
                  <input type="number" min={1} max={12} value={game.seatsTotal ?? ""} onChange={(e) => setG({ seatsTotal: e.target.value ? Number(e.target.value) : undefined })} className={inputClass} aria-label="Total seats" />
                </div>
              </div>
            </fieldset>
          )}

          <div>
            <label htmlFor="tag" className={labelClass}>Tags</label>
            <div className="flex flex-wrap items-center gap-2 border border-border bg-bg p-2">
              {tags.map((t) => (
                <button key={t} type="button" onClick={() => setTags(tags.filter((x) => x !== t))} className="rounded-full bg-accent px-3 py-1 text-sm text-accent-fg" aria-label={`Remove tag ${t}`}>
                  #{t} ✕
                </button>
              ))}
              <input
                id="tag"
                value={tagDraft}
                onChange={(e) => setTagDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === ",") {
                    e.preventDefault();
                    addTag();
                  }
                }}
                onBlur={addTag}
                className="min-w-[12rem] flex-1 bg-transparent px-1 py-1 text-fg focus:outline-none"
              />
            </div>
            <p className="mt-1.5 text-sm text-muted">
              {tagNote ?? "Type a tag and press Enter. Tags are what people search by; where the thread is posted is already covered by “Post in”. Up to 10."}
            </p>
          </div>

          <ThreadDetailsFields value={details} onChange={setDetails} idPrefix="new" people={members.filter((m) => m.id !== user.id)} />
        </div>
      </fieldset>

      {/* ── Step 2: the first post ── */}
      <fieldset className="min-w-0 border border-border bg-surface/70">
        <legend className="ml-4 px-2">
          <Step n={2} title="The first post" />
        </legend>
        <div className="space-y-4 p-6 pt-3">
          <div className="flex items-center gap-3 text-sm text-muted">
            <Avatar name={user.displayName} url={user.avatarUrl} color={user.avatarColor} size={28} />
            <span>
              Posting as <span className="text-fg">{user.displayName}</span>. This is the first post of the thread; replies follow it.
            </span>
          </div>
          <Editor id="body" label="First post" draftKey={DRAFT} onChange={(v) => (setHtml(v), setError(null))} minHeight="26rem" mentionUsers={members} />
          <PostOptions value={options} onChange={setOptions} idPrefix="first" draftKey={DRAFT} mentionUsers={members} />
        </div>
      </fieldset>

      <div className="space-y-3">
        <p className="text-sm text-muted">
          Polls and threadmarks are made from the thread&apos;s own page once it&apos;s posted, under <span className="text-fg">thread tools</span>.
        </p>
        {error && <p role="alert" className="text-sm text-rubric">{error}</p>}
        <button type="submit" className={newThreadBtn}>
          post thread
        </button>
      </div>
    </form>
  );
}

function Step({ n, title }: { n: number; title: string }) {
  return (
    <span className="flex items-center gap-2">
      <span className="grid h-6 w-6 place-items-center rounded-full bg-accent text-xs font-bold text-accent-fg">{n}</span>
      <span className="font-display text-lg text-fg">{title}</span>
    </span>
  );
}
