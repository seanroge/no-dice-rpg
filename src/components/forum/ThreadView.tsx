"use client";

import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { secondaryBtn } from "@/components/ui/Modal";
import { CONTENT_WARNINGS, ratingOf, STORY_STATUSES } from "@/config/forum";
import type { ExportEntry } from "@/lib/forum/exportThread";
import { sanitizePostHtml } from "@/lib/forum/html";
import { canEditPost, canManageThread, deletePoll, isMod, isPostVisible, mergePost, mergeThread, setThreadMark, updateThread } from "@/lib/forum/localStore";
import type { ForumPoll, ForumPost, ForumSection, ForumThread, ForumUser } from "@/lib/forum/types";
import { escapeHtml } from "@/lib/forum/blocks";
import { Breadcrumbs, forumTrail, formatCount, formatWhen, TagList, ThreadBadges } from "./ForumBits";
import PollCard from "./PollCard";
import PostItem, { postHtml } from "./PostItem";
import ReplyBox from "./ReplyBox";
import { DownloadDialog, EditDetailsDialog, PollDialog, ReadingSettingsDialog, ThreadmarkDialog } from "./ThreadDialogs";
import { useForumStore, useHydrated } from "./useForumStore";
import { MarkBanner, MarkDialog } from "./ModMarks";
import StarRating from "./StarRating";
import { useMembers } from "./useMembers";
import { readingStyle, useReadingSettings } from "./useReadingSettings";

export type SeriesThread = Pick<ForumThread, "id" | "title" | "authorId" | "series">;

type Props = {
  threadId: string;
  /** Sample/server thread, if it exists there. Otherwise it's looked up locally. */
  thread?: ForumThread;
  posts: ForumPost[];
  polls: ForumPoll[];
  users: Record<string, ForumUser>;
  sections: ForumSection[];
  /** Other server threads in a series (for "part N of" links). */
  seriesThreads?: SeriesThread[];
};

const ROLE_LABEL: Record<ForumUser["role"], string | null> = { admin: "admin", moderator: "moderator", "quest-master": "quest master", member: null };
const READER_PAGE = 10;

export default function ThreadView({ threadId, thread: serverThread, posts: serverPosts, polls: serverPolls, users, sections, seriesThreads = [] }: Props) {
  const store = useForumStore();
  const hydrated = useHydrated();
  const { user, openAuth } = useAuth();
  const members = useMembers(useMemo(() => Object.values(users), [users]));
  const reading = useReadingSettings();

  const [marking, setMarking] = useState<ForumPost | null>(null);
  const [dialog, setDialog] = useState<"poll" | "details" | "download" | "reading" | "mark" | null>(null);
  const [markFilter, setMarkFilter] = useState<string | null>(null);
  const [reader, setReader] = useState<{ cat: string; page: number } | null>(null);
  const [quoteIds, setQuoteIds] = useState<string[]>([]);
  const [pendingQuotes, setPendingQuotes] = useState<string[]>([]);
  const clearQuotes = useCallback(() => setPendingQuotes([]), []);

  const base = serverThread ?? store.threads.find((t) => t.id === threadId);
  const thread = base && mergeThread(base, store);

  const allPosts = useMemo(
    () =>
      [...serverPosts.map((p) => mergePost(p, store)), ...store.posts.filter((p) => p.threadId === threadId)].sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    [serverPosts, store, threadId],
  );
  const posts = useMemo(() => allPosts.filter((p) => isPostVisible(p, user)), [allPosts, user]);
  const polls = useMemo(() => [...serverPolls, ...store.polls.filter((p) => p.threadId === threadId)], [serverPolls, store.polls, threadId]);
  const timeline = useMemo(
    () =>
      [...posts.map((p) => ({ kind: "post" as const, at: p.createdAt, post: p })), ...polls.map((p) => ({ kind: "poll" as const, at: p.createdAt, poll: p }))].sort(
        (a, b) => a.at.localeCompare(b.at) || (a.kind === "post" ? -1 : 1),
      ),
    [posts, polls],
  );
  const marks = posts.filter((p) => p.threadmark && !p.deleted);
  const categories = [...new Set(marks.map((p) => p.threadmark!.category))];
  const localPollIds = new Set(store.polls.map((p) => p.id));

  const nameOf = (id: string) =>
    user && id === user.id ? user.displayName : users[id]?.displayName ?? store.users[id]?.displayName ?? members.find((m) => m.id === id)?.name ?? "unknown";
  const userFor = (id: string): Partial<ForumUser> | undefined => (user && id === user.id ? { ...user } : users[id] ?? store.users[id]);

  if (!thread) {
    return (
      <section className="page-wrap pb-14 pt-16 text-center">
        <p className="text-muted">{hydrated ? "This thread doesn't exist, or was created in another browser." : "Loading…"}</p>
      </section>
    );
  }

  const found = sections.flatMap((s) => s.boards.map((b) => ({ section: s, board: b }))).find((x) => x.board.id === thread.boardId);
  const trail = forumTrail(found?.section, found?.board, { label: thread.title });

  if (thread.membersOnly && !user) {
    return (
      <section className="page-wrap pb-14 pt-10">
        <Breadcrumbs trail={trail} />
        <div className="mt-6 border border-border bg-surface/70 p-8 text-center">
          <p className="text-lg text-fg">The author has made this thread visible to signed-in members only.</p>
          <button type="button" onClick={() => openAuth("signin", "to read this thread")} className={`${secondaryBtn} mt-5`}>sign in</button>
        </div>
      </section>
    );
  }

  const writers = [thread.authorId, ...(thread.coAuthorIds ?? [])];
  const isAuthor = !!user && user.id === thread.authorId;
  const tools = canManageThread(user, thread);
  const mod = isMod(user);
  const boardName = (id: string) => {
    const s = sections.find((x) => x.boards.some((b) => b.id === id));
    const b = s?.boards.find((x) => x.id === id);
    return s && b ? (s.boards.length === 1 ? s.name : `${s.name} › ${b.name}`) : undefined;
  };
  const rating = ratingOf(thread.rating);
  const warnings = (thread.warnings ?? []).map((k) => CONTENT_WARNINGS.find((w) => w.key === k)?.label ?? k);
  const chapterCount = marks.filter((m) => m.threadmark!.category === "Chapter").length;
  const series = thread.series
    ? [...seriesThreads, ...store.threads.map((t) => mergeThread(t, store))]
        .filter((t) => t.series?.name.toLowerCase() === thread.series!.name.toLowerCase() && t.authorId === thread.authorId)
        .filter((t, i, arr) => arr.findIndex((x) => x.id === t.id) === i)
        .sort((a, b) => (a.series?.part ?? 999) - (b.series?.part ?? 999) || a.title.localeCompare(b.title))
    : [];

  const quoteHtml = (p: ForumPost) =>
    `<blockquote data-author="${escapeHtml(nameOf(p.authorId))}" data-post="${p.id}" data-thread="${thread.id}">${postHtml(p)}</blockquote>`;
  const insertQuotes = (ps: ForumPost[]) => {
    setPendingQuotes(ps.map(quoteHtml));
    setQuoteIds([]);
  };

  const exportEntries = (scope: string): ExportEntry[] => {
    const pick =
      scope === "all" ? posts : scope === "author" ? posts.filter((p) => writers.includes(p.authorId)) : marks.filter((m) => m.threadmark!.category === scope);
    return pick
      .filter((p) => !p.deleted && (!p.publishAt || Date.parse(p.publishAt) <= Date.now()))
      .map((p) => ({ title: p.threadmark?.title, author: nameOf(p.authorId), date: p.createdAt, html: sanitizePostHtml(postHtml(p)), summary: p.summary, noteTop: p.noteTop, noteBottom: p.noteBottom }));
  };

  const postItem = (p: ForumPost, number: number, readingMode = false) => {
    const a = userFor(p.authorId);
    const markIndex = p.threadmark ? marks.findIndex((m) => m.id === p.id) : -1;
    return (
      <PostItem
        key={p.id}
        post={p}
        number={number}
        thread={thread}
        author={a}
        roleLabel={a?.role ? ROLE_LABEL[a.role] : null}
        badge={p.authorId === thread.authorId ? "OP" : thread.coAuthorIds?.includes(p.authorId) ? "co-author" : undefined}
        markNav={readingMode || markIndex < 0 ? undefined : { prev: marks[markIndex - 1]?.id, next: marks[markIndex + 1]?.id }}
        canMark={tools}
        canEdit={canEditPost(user, p)}
        onMark={() => setMarking(p)}
        onReply={() => insertQuotes([p])}
        onToggleQuote={() => setQuoteIds((q) => (q.includes(p.id) ? q.filter((x) => x !== p.id) : [...q, p.id]))}
        quoted={quoteIds.includes(p.id)}
        nameOf={nameOf}
        mentionUsers={members}
        reading={readingMode}
      />
    );
  };

  const rs = readingStyle(reading);
  const readerPosts = reader ? marks.filter((m) => m.threadmark!.category === reader.cat) : [];
  const readerPages = Math.max(1, Math.ceil(readerPosts.length / READER_PAGE));
  const pill = "rounded-full border px-2.5 py-0.5 font-caps text-[0.7rem] tracking-[0.1em]";

  return (
    <section className="page-wrap pb-14 pt-10">
      <Breadcrumbs trail={trail} />

      <div className="flex flex-wrap items-center gap-2">
        <ThreadBadges thread={thread} />
        <span className={`${pill} border-border text-muted`} title={rating.label}>{rating.label}</span>
        {warnings.map((w) => <span key={w} className={`${pill} border-rubric/50 text-rubric`}>{w}</span>)}
        {thread.storyStatus && <span className={`${pill} border-accent/50 text-accent`}>{STORY_STATUSES.find((s) => s.key === thread.storyStatus)?.label}</span>}
        {thread.membersOnly && <span className={`${pill} border-border text-muted`}>members only</span>}
      </div>
      <h1 className="mt-1 font-display text-3xl text-fg sm:text-4xl">{thread.title}</h1>
      <p className="mt-2 text-muted">
        by <span className="text-fg">{writers.map(nameOf).join(", ")}</span>
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted">
        <span>{formatCount(thread.views)} views</span>
        <span>{formatCount(thread.wordCount)} words</span>
        <span>{formatCount(thread.replyCount)} replies</span>
        {(chapterCount > 0 || thread.plannedChapters) && <span>Chapters {chapterCount}/{thread.plannedChapters ?? "?"}</span>}
        <TagList tags={thread.tags} />
      </div>
      <div className="mt-3">
        <StarRating thread={thread} />
      </div>

      {thread.modMark && (
        <div className="mt-4">
          <MarkBanner
            mark={thread.modMark}
            what="thread"
            boardName={boardName}
            nameOf={nameOf}
            canClear={tools}
            clearLabel={mod ? "Remove mark" : "I've fixed it"}
            onClear={() => user && setThreadMark(thread, null, user)}
            onEdit={mod ? () => setDialog("mark") : undefined}
          />
        </div>
      )}

      {thread.summary && <p className="mt-5 max-w-[70ch] whitespace-pre-line border-l-2 border-accent/60 pl-4 text-fg/90">{thread.summary}</p>}

      {(series.length > 1 || thread.inspiredBy) && (
        <div className="mt-4 space-y-1 text-sm text-muted">
          {series.length > 1 && (
            <p>
              Part {thread.series?.part ?? series.findIndex((t) => t.id === thread.id) + 1} of <span className="text-fg">{thread.series!.name}</span>:{" "}
              {series.map((t, i) => (
                <span key={t.id}>
                  {i > 0 && " · "}
                  {t.id === thread.id ? <span className="text-fg">{t.title}</span> : <Link href={`/forum/thread/${t.id}`} className="text-accent hover:underline">{t.title}</Link>}
                </span>
              ))}
            </p>
          )}
          {thread.inspiredBy && (
            <p>
              {thread.inspiredBy.relation === "translation" ? "A translation of" : thread.inspiredBy.relation === "remix" ? "A remix of" : "Inspired by"}{" "}
              <a href={thread.inspiredBy.url} target={thread.inspiredBy.url.startsWith("/") ? undefined : "_blank"} rel="noopener noreferrer nofollow ugc" className="text-accent hover:underline">
                {thread.inspiredBy.title || thread.inspiredBy.url}
              </a>
            </p>
          )}
        </div>
      )}

      {thread.game && (
        <dl className="fill-row mt-6 gap-4 border border-rubric/40 bg-surface/60 p-5 text-sm [--item-min:9rem]">
          {[
            ["format", thread.game.format],
            ["schedule", thread.game.schedule],
            ["where / timezone", thread.game.location ?? thread.game.timezone],
            ["seats", thread.game.seatsTotal !== undefined ? `${thread.game.seatsOpen ?? 0} open of ${thread.game.seatsTotal}` : thread.game.seatsOpen?.toString()],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="font-caps text-[0.7rem] tracking-[0.12em] text-rubric">{k}</dt>
              <dd className="mt-1 text-fg">{v || "—"}</dd>
            </div>
          ))}
        </dl>
      )}

      {/* ── Thread tools (author, co-authors, moderators) ── */}
      {tools && (
        <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-3 border border-accent/40 bg-accent/5 px-5 py-3">
          <span className="mr-2 font-caps text-xs tracking-[0.12em] text-accent">thread tools{!isAuthor && (thread.coAuthorIds?.includes(user!.id) ? " · co-author" : " · moderator")}</span>
          <button type="button" onClick={() => setDialog("poll")} className={secondaryBtn}>start a poll</button>
          <button type="button" onClick={() => setDialog("details")} className={secondaryBtn}>edit thread details</button>
          <button type="button" onClick={() => user && updateThread(thread, { locked: !thread.locked }, user)} className={secondaryBtn}>
            {thread.locked ? "reopen replies" : "close replies"}
          </button>
          {mod && !thread.modMark && (
            <button type="button" onClick={() => setDialog("mark")} className={secondaryBtn} title="Mark as a duplicate or in the wrong place">mark thread</button>
          )}
          <span className="text-sm text-muted">Threadmark any post with the Threadmark button on it.</span>
        </div>
      )}

      {/* ── Reading (everyone) ── */}
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
        {categories.length > 0 && (
          <button type="button" onClick={() => setReader(reader ? null : { cat: categories[0], page: 0 })} className="text-accent hover:underline">
            {reader ? "Exit reader mode" : "Reader mode"}
          </button>
        )}
        <button type="button" onClick={() => setDialog("reading")} className="text-muted hover:text-fg">Reading settings</button>
        <button type="button" onClick={() => setDialog("download")} className="text-muted hover:text-fg">Download (EPUB, HTML, PDF)</button>
      </div>

      {/* ── Threadmarks index ── */}
      {marks.length > 0 && !reader && (
        <details className="group mt-4 border border-accent/40 bg-surface/70">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-3 [&::-webkit-details-marker]:hidden">
            <span className="font-semibold">
              Threadmarks <span className="font-normal text-muted">({marks.length})</span>
            </span>
            <span className="text-accent transition-transform group-open:rotate-90" aria-hidden>›</span>
          </summary>
          <div className="border-t border-border px-5 py-4">
            {categories.length > 1 && (
              <div className="mb-3 flex flex-wrap gap-2">
                {[null, ...categories].map((c) => (
                  <button
                    key={c ?? "all"}
                    type="button"
                    onClick={() => setMarkFilter(c)}
                    className={`rounded-full border px-3 py-1 text-sm transition ${markFilter === c ? "border-accent bg-accent text-accent-fg" : "border-border text-muted hover:border-accent hover:text-fg"}`}
                  >
                    {c ?? "All"} {c && <span className="opacity-70">({marks.filter((m) => m.threadmark!.category === c).length})</span>}
                  </button>
                ))}
              </div>
            )}
            <ol className="divide-y divide-border">
              {marks
                .filter((m) => !markFilter || m.threadmark!.category === markFilter)
                .map((m) => (
                  <li key={m.id}>
                    <a href={`#post-${m.id}`} className="flex flex-wrap items-baseline justify-between gap-x-4 py-2 hover:text-accent">
                      <span>
                        <span className="mr-2 font-caps text-[0.7rem] tracking-[0.1em] text-accent">{m.threadmark!.category}</span>
                        {m.threadmark!.title}
                        {m.summary && <span className="mt-0.5 block text-sm text-muted">{m.summary}</span>}
                      </span>
                      <span className="text-sm text-muted">
                        {formatCount(m.wordCount)} words · ~{Math.max(1, Math.round(m.wordCount / 230))} min · {formatWhen(m.createdAt)}
                      </span>
                    </a>
                  </li>
                ))}
            </ol>
            <button type="button" onClick={() => setReader({ cat: markFilter ?? categories[0], page: 0 })} className="mt-3 text-sm text-accent hover:underline">
              Read {markFilter ?? categories[0]} threadmarks in reader mode ›
            </button>
          </div>
        </details>
      )}

      <div className={rs.className} style={rs.style}>
        {reader ? (
          <>
            <ReaderNav reader={reader} pages={readerPages} categories={categories} count={readerPosts.length} onChange={setReader} />
            <ol className="mt-5 space-y-5">
              {readerPosts.slice(reader.page * READER_PAGE, (reader.page + 1) * READER_PAGE).map((p) => postItem(p, posts.indexOf(p) + 1, true))}
            </ol>
            <ReaderNav reader={reader} pages={readerPages} categories={categories} count={readerPosts.length} onChange={(r) => (setReader(r), window.scrollTo({ top: 0 }))} bottom />
          </>
        ) : (
          <ol className="mt-8 space-y-5">
            {timeline.map((entry) =>
              entry.kind === "poll" ? (
                <li key={entry.poll.id} id={`poll-${entry.poll.id}`} className="scroll-mt-28">
                  <p className="mb-2 text-sm text-muted">Poll · started {formatWhen(entry.poll.createdAt)}</p>
                  <PollCard
                    poll={entry.poll}
                    store={store}
                    canManage={tools}
                    nameOf={nameOf}
                    onDelete={tools && user && localPollIds.has(entry.poll.id) ? () => deletePoll(thread, entry.poll.id, user) : undefined}
                  />
                </li>
              ) : (
                postItem(entry.post, posts.indexOf(entry.post) + 1)
              ),
            )}
          </ol>
        )}
      </div>

      {quoteIds.length > 0 && (
        <div className="sticky bottom-4 z-30 mt-6 flex flex-wrap items-center gap-4 border border-accent bg-surface px-5 py-3 shadow-2xl shadow-black/40">
          <span className="text-sm text-fg">{quoteIds.length} {quoteIds.length === 1 ? "post" : "posts"} selected to quote</span>
          <button type="button" onClick={() => insertQuotes(posts.filter((p) => quoteIds.includes(p.id)))} className={secondaryBtn}>insert quotes into reply</button>
          <button type="button" onClick={() => setQuoteIds([])} className="text-sm text-muted hover:text-fg">Clear</button>
        </div>
      )}

      {!reader && (
        <div className="mt-8">
          <ReplyBox thread={thread} mentionUsers={members} quotes={pendingQuotes} onQuotesUsed={clearQuotes} />
        </div>
      )}

      {marking && <ThreadmarkDialog thread={thread} post={marking} onClose={() => setMarking(null)} />}
      {dialog === "mark" && user && (
        <MarkDialog
          what="thread"
          current={thread.modMark}
          sections={sections}
          currentBoardId={thread.boardId}
          onSave={(m) => setThreadMark(thread, m, user)}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === "poll" && <PollDialog thread={thread} onClose={() => setDialog(null)} />}
      {dialog === "details" && <EditDetailsDialog thread={thread} sections={sections} people={members} onClose={() => setDialog(null)} />}
      {dialog === "reading" && <ReadingSettingsDialog onClose={() => setDialog(null)} />}
      {dialog === "download" && (
        <DownloadDialog
          meta={{ title: thread.title, author: writers.map(nameOf).join(", "), summary: thread.summary, url: `${location.origin}/forum/thread/${thread.id}` }}
          categories={categories}
          entriesFor={exportEntries}
          onClose={() => setDialog(null)}
        />
      )}
    </section>
  );
}

function ReaderNav({
  reader, pages, categories, count, onChange, bottom,
}: {
  reader: { cat: string; page: number };
  pages: number;
  categories: string[];
  count: number;
  onChange: (r: { cat: string; page: number } | null) => void;
  bottom?: boolean;
}) {
  const btn = "rounded-sm border border-border px-3 py-1.5 text-sm hover:border-accent hover:text-accent disabled:opacity-40";
  return (
    <div className={`flex flex-wrap items-center gap-3 border border-accent/40 bg-surface/70 px-4 py-3 ${bottom ? "mt-6" : "mt-6"}`}>
      <span className="font-caps text-xs tracking-[0.12em] text-accent">reader mode</span>
      {!bottom && categories.length > 1 && (
        <select aria-label="Threadmark category" value={reader.cat} onChange={(e) => onChange({ cat: e.target.value, page: 0 })} className="border border-border bg-bg px-2 py-1 text-sm text-fg">
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      )}
      <span className="text-sm text-muted">{count} {count === 1 ? "post" : "posts"}</span>
      <span className="ml-auto flex items-center gap-2">
        <button type="button" disabled={reader.page === 0} onClick={() => onChange({ ...reader, page: reader.page - 1 })} className={btn}>‹ Previous</button>
        <span className="text-sm text-muted">Page {reader.page + 1} of {pages}</span>
        <button type="button" disabled={reader.page >= pages - 1} onClick={() => onChange({ ...reader, page: reader.page + 1 })} className={btn}>Next ›</button>
        <button type="button" onClick={() => onChange(null)} className="text-sm text-muted hover:text-fg">Exit</button>
      </span>
    </div>
  );
}
