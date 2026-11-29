/*
 * ⚠ DEVELOPMENT STAND-IN for the forum backend.
 *
 * Everything people create (threads, posts, threadmarks, polls, votes) is kept
 * in this browser's localStorage so the writing/author tools work end to end
 * before the real backend exists. The exported functions mirror the future
 * API (Amplify Data mutations); swap this module out and the UI stays the same.
 */

import type { SessionUser } from "@/lib/auth/mockSession";
import { countWordsHtml } from "./html";
import type { ForumPoll, ForumPost, ForumThread, ForumUser, GameDetails, PollDraft, PollVote, PostContent, PostRevision, ModMark, Threadmark } from "./types";

type Actor = Pick<SessionUser, "id" | "role"> | null | undefined;
export const isMod = (u: Actor) => !!u && (u.role === "moderator" || u.role === "admin");

/** Who may use a thread's tools (threadmarks, polls, details): its author, co-authors, moderators, admins. */
export function canManageThread(user: Actor, thread: Pick<ForumThread, "authorId" | "coAuthorIds">) {
  return !!user && (user.id === thread.authorId || !!thread.coAuthorIds?.includes(user.id) || isMod(user));
}

/** Who may edit or delete a post: whoever wrote it, and moderators. */
export function canEditPost(user: Actor, post: Pick<ForumPost, "authorId">) {
  return !!user && (user.id === post.authorId || isMod(user));
}

/** Scheduled posts are hidden from everyone but their author and moderators until they publish. */
export function isPostVisible(post: Pick<ForumPost, "publishAt" | "authorId">, user: Actor, now = Date.now()) {
  return !post.publishAt || Date.parse(post.publishAt) <= now || (!!user && (user.id === post.authorId || isMod(user)));
}

/** Thrown when this browser's storage is full (usually from large images). */
export class StorageFullError extends Error {
  constructor() {
    super("This browser's storage for the forum is full. Large images use the most space; try smaller or fewer images, or link to images hosted elsewhere.");
  }
}

export type LocalForumState = {
  threads: ForumThread[];
  posts: ForumPost[];
  polls: ForumPoll[];
  votes: PollVote[];
  /** Profile snapshots of local authors, so names/icons resolve. */
  users: Record<string, ForumUser>;
  /** Changes to sample (server) threads caused by local activity. */
  threadPatches: Record<string, Partial<ForumThread>>;
  /** Close/reopen state for sample polls. */
  pollPatches: Record<string, Partial<ForumPoll>>;
  /** Changes to sample (server) posts: threadmarks (null = removed), edits, deletion. */
  postPatches: Record<string, Partial<Omit<ForumPost, "threadmark">> & { threadmark?: Threadmark | null }>;
  /** Star ratings given in this browser: thread id → user id → 1–5. */
  starVotes: Record<string, Record<string, number>>;
};

const KEY = "ndr.mock.forum.v1";
const EMPTY: LocalForumState = { threads: [], posts: [], polls: [], votes: [], users: {}, threadPatches: {}, pollPatches: {}, postPatches: {}, starVotes: {} };

// ── external store ──────────────────────────────────────────────────────

const listeners = new Set<() => void>();
let cache: { raw: string | null; state: LocalForumState } | undefined;

export function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => e.key === KEY && l();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}

export function getSnapshot(): LocalForumState {
  const raw = localStorage.getItem(KEY);
  if (!cache || cache.raw !== raw) {
    let state = EMPTY;
    try {
      state = raw ? { ...EMPTY, ...(JSON.parse(raw) as LocalForumState) } : EMPTY;
    } catch {}
    cache = { raw, state };
  }
  return cache.state;
}

export const getServerSnapshot = () => EMPTY;

function write(mutate: (s: LocalForumState) => void) {
  const s: LocalForumState = structuredClone(getSnapshot());
  mutate(s);
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch (e) {
    if (e instanceof DOMException && (e.name === "QuotaExceededError" || e.code === 22)) throw new StorageFullError();
    throw e;
  }
  for (const l of listeners) l();
}

// ── helpers ─────────────────────────────────────────────────────────────

const id = (prefix: string) => `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
const now = () => new Date().toISOString();

function snapshotUser(s: LocalForumState, u: SessionUser) {
  s.users[u.id] = {
    id: u.id,
    displayName: u.displayName,
    role: u.role,
    joinedAt: u.joinedAt,
    avatarUrl: u.avatarUrl,
    avatarColor: u.avatarColor,
    bio: u.bio,
  };
}

function buildPoll(draft: PollDraft, threadId: string): ForumPoll {
  return {
    id: id("poll"),
    threadId,
    question: draft.question.trim(),
    kind: draft.kind,
    options:
      draft.kind === "choice"
        ? draft.options.map((label, i) => ({ id: `o${i + 1}`, label: label.trim(), votes: 0 })).filter((o) => o.label)
        : [],
    allowMultiple: draft.kind === "choice" && draft.allowMultiple,
    maxChoices: draft.kind === "choice" && draft.allowMultiple ? draft.maxChoices : undefined,
    allowWriteIn: draft.kind === "choice" && draft.allowWriteIn,
    closesAt: draft.closesAt,
    closed: false,
    createdAt: now(),
    allowChange: draft.allowChange ?? true,
    publicVotes: !!draft.publicVotes,
    hideResults: !!draft.hideResults,
  };
}

function threadTarget(s: LocalForumState, thread: ForumThread) {
  const target: Partial<ForumThread> = s.threads.find((t) => t.id === thread.id) ?? (s.threadPatches[thread.id] ??= {});
  return { target, base: { ...thread, ...target } };
}

/** Bump a thread's activity fields, whether it's local or a sample thread. */
function touchThread(s: LocalForumState, thread: ForumThread, post: ForumPost, byAuthor: boolean) {
  const { target, base } = threadTarget(s, thread);
  target.lastCommentAt = post.createdAt;
  target.replyCount = base.replyCount + 1;
  if (byAuthor) {
    target.lastAuthorPostAt = post.createdAt;
    target.wordCount = base.wordCount + post.wordCount;
  }
}

// ── API ─────────────────────────────────────────────────────────────────

/** Thread fields set at creation and editable later from the thread tools. */
export type ThreadDetails = Pick<
  ForumThread,
  "title" | "tags" | "summary" | "rating" | "warnings" | "storyStatus" | "plannedChapters" | "coAuthorIds" | "series" | "inspiredBy" | "membersOnly" | "game"
>;

export type NewThreadInput = ThreadDetails & {
  boardId: string;
  game?: GameDetails;
  /** The first post. */
  post: PostContent;
};

/** Post bodies from the editor are sanitized HTML. */
const wordsOf = (body: string) => countWordsHtml(body);

/** Drop empty fields so stored objects stay small. */
const clean = <T extends object>(o: T) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== "")) as T;

export function createThread(input: NewThreadInput, user: SessionUser): string {
  const threadId = id("lt");
  const { post: content, boardId, ...details } = input;
  write((s) => {
    snapshotUser(s, user);
    const at = now();
    const post: ForumPost = {
      ...clean(content),
      id: id("lp"),
      threadId,
      authorId: user.id,
      format: "html",
      wordCount: wordsOf(content.body),
      createdAt: at,
      deleted: false,
    };
    s.threads.push({
      ...clean(details),
      id: threadId,
      boardId,
      title: input.title.trim(),
      authorId: user.id,
      createdAt: at,
      lastAuthorPostAt: at,
      lastCommentAt: at,
      views: 0,
      wordCount: post.wordCount,
      replyCount: 0,
      pinned: false,
      locked: false,
      status: "open",
      tags: input.tags,
    });
    s.posts.push(post);
  });
  return threadId;
}

const isWriter = (user: SessionUser, thread: ForumThread) => user.id === thread.authorId || !!thread.coAuthorIds?.includes(user.id);

/** Reply to a thread (anyone signed in). With publishAt in the future, the post is scheduled. */
export function createPost(thread: ForumThread, content: PostContent & { publishAt?: string }, user: SessionUser): string {
  const postId = id("lp");
  const scheduled = content.publishAt && Date.parse(content.publishAt) > Date.now() ? content.publishAt : undefined;
  write((s) => {
    snapshotUser(s, user);
    const post: ForumPost = {
      ...clean({ ...content, publishAt: scheduled }),
      id: postId,
      threadId: thread.id,
      authorId: user.id,
      format: "html",
      wordCount: wordsOf(content.body),
      // A scheduled post takes its place in the thread at its publish time.
      createdAt: scheduled ?? now(),
      deleted: false,
    };
    s.posts.push(post);
    touchThread(s, thread, post, isWriter(user, thread));
  });
  return postId;
}

/** The thing to change for a post: the local post itself, or the patch over a sample post. */
function postTarget(s: LocalForumState, post: ForumPost) {
  const local = s.posts.find((x) => x.id === post.id);
  if (local) return { target: local as Partial<ForumPost>, base: local };
  const patch = (s.postPatches[post.id] ??= {}) as Partial<ForumPost>;
  return { target: patch, base: { ...post, ...patch } as ForumPost };
}

/** Edit a post. The previous version is kept in its edit history. */
export function editPost(thread: ForumThread, post: ForumPost, content: PostContent, user: SessionUser) {
  if (!canEditPost(user, post) || post.threadId !== thread.id) return;
  write((s) => {
    const { target, base } = postTarget(s, post);
    const prev: PostRevision = clean({ at: now(), by: user.id, body: base.body, summary: base.summary, noteTop: base.noteTop, noteBottom: base.noteBottom });
    const words = wordsOf(content.body);
    const oldWords = base.wordCount; // read before the post is changed (base may be the same object)
    target.revisions = [...(base.revisions ?? []), prev];
    target.body = content.body;
    target.format = "html";
    target.summary = content.summary || undefined;
    target.noteTop = content.noteTop || undefined;
    target.noteBottom = content.noteBottom || undefined;
    target.wordCount = words;
    target.editedAt = prev.at;
    target.editedBy = user.id;
    if (post.authorId === thread.authorId || thread.coAuthorIds?.includes(post.authorId)) {
      const t = threadTarget(s, thread);
      t.target.wordCount = Math.max(0, t.base.wordCount - oldWords + words);
    }
  });
}

/** Remove a post (soft delete: the thread shows that a post was removed). */
export function deletePost(thread: ForumThread, post: ForumPost, user: SessionUser) {
  if (!canEditPost(user, post) || post.threadId !== thread.id) return;
  write((s) => {
    const { target } = postTarget(s, post);
    target.deleted = true;
    target.editedAt = now();
    target.editedBy = user.id;
  });
}

/** Change a thread's details. Moving it, and choosing co-authors, is for its author and moderators only. */
export function updateThread(
  thread: ForumThread,
  patch: Partial<ThreadDetails & Pick<ForumThread, "boardId" | "locked" | "status">>,
  user: SessionUser,
) {
  if (!canManageThread(user, thread)) return;
  const owner = user.id === thread.authorId || isMod(user);
  if (!owner && ((patch.boardId && patch.boardId !== thread.boardId) || patch.coAuthorIds)) return;
  write((s) => {
    const { target, base } = threadTarget(s, thread);
    Object.assign(target, patch);
    // Moving a thread marked as in the wrong place is the fix, so the mark goes.
    if (patch.boardId && patch.boardId !== thread.boardId && base.modMark?.kind === "wrong-place") target.modMark = undefined;
  });
}

/**
 * Mark a thread as a duplicate or in the wrong place (moderators only), or
 * clear the mark (null): moderators, or the thread's author and co-authors once fixed.
 */
export function setThreadMark(thread: ForumThread, mark: Omit<ModMark, "by" | "at"> | null, user: SessionUser) {
  if (mark ? !isMod(user) : !canManageThread(user, thread)) return;
  write((s) => {
    threadTarget(s, thread).target.modMark = mark ? clean({ ...mark, by: user.id, at: now() }) : undefined;
  });
}

/** The same for a single post; its author can clear the mark. */
export function setPostMark(thread: ForumThread, post: ForumPost, mark: Omit<ModMark, "by" | "at"> | null, user: SessionUser) {
  if (post.threadId !== thread.id || (mark ? !isMod(user) : !canEditPost(user, post))) return;
  write((s) => {
    postTarget(s, post).target.modMark = mark ? clean({ ...mark, by: user.id, at: now() }) : undefined;
  });
}

/** Add, change, or remove (null) the threadmark on ANY post in the thread. Thread tools only. */
export function setThreadmark(thread: ForumThread, post: ForumPost, mark: Threadmark | null, user: SessionUser) {
  if (!canManageThread(user, thread) || post.threadId !== thread.id) return;
  write((s) => {
    const local = s.posts.find((x) => x.id === post.id);
    if (local) local.threadmark = mark ?? undefined;
    else (s.postPatches[post.id] ??= {}).threadmark = mark;
  });
}

/** Start a poll as its own entry in the thread. Thread tools only. */
export function createPoll(thread: ForumThread, draft: PollDraft, user: SessionUser): string | undefined {
  if (!canManageThread(user, thread)) return;
  const poll = buildPoll(draft, thread.id);
  write((s) => {
    s.polls.push(poll);
    const { target, base } = threadTarget(s, thread);
    target.pollIds = [...(base.pollIds ?? []), poll.id];
    if (user.id === thread.authorId) target.lastAuthorPostAt = poll.createdAt;
  });
  return poll.id;
}

/** Delete a poll made in this browser (and its votes). */
export function deletePoll(thread: ForumThread, pollId: string, user: SessionUser) {
  if (!canManageThread(user, thread)) return;
  write((s) => {
    s.polls = s.polls.filter((p) => p.id !== pollId);
    s.votes = s.votes.filter((v) => v.pollId !== pollId);
    const { target, base } = threadTarget(s, thread);
    target.pollIds = (base.pollIds ?? []).filter((x) => x !== pollId);
  });
}

/** Cast or replace this user's vote. */
export function vote(pollId: string, user: SessionUser, choice: { optionIds: string[]; writeIn?: string }, poll?: Pick<ForumPoll, "allowChange">) {
  write((s) => {
    if (poll?.allowChange === false && s.votes.some((v) => v.pollId === pollId && v.userId === user.id)) return;
    s.votes = s.votes.filter((v) => !(v.pollId === pollId && v.userId === user.id));
    const writeIn = choice.writeIn?.trim();
    if (!choice.optionIds.length && !writeIn) return; // empty = retract
    s.votes.push({ pollId, userId: user.id, optionIds: choice.optionIds, writeIn: writeIn || undefined, at: now() });
  });
}

export function setPollClosed(poll: ForumPoll, closed: boolean) {
  write((s) => {
    const local = s.polls.find((p) => p.id === poll.id);
    if (local) local.closed = closed;
    else (s.pollPatches[poll.id] ??= {}).closed = closed;
  });
}

// ── reading helpers ─────────────────────────────────────────────────────

export function mergeThread(t: ForumThread, s: LocalForumState): ForumThread {
  const merged = { ...t, ...s.threadPatches[t.id] };
  const votes = Object.values(s.starVotes[t.id] ?? {});
  if (votes.length) {
    merged.stars = {
      total: (t.stars?.total ?? 0) + votes.reduce((a, b) => a + b, 0),
      count: (t.stars?.count ?? 0) + votes.length,
    };
  }
  return merged;
}

/** Writers can't rate their own thread. */
export function canRateThread(user: Actor, thread: Pick<ForumThread, "authorId" | "coAuthorIds">) {
  return !!user && user.id !== thread.authorId && !thread.coAuthorIds?.includes(user.id);
}

/** Give a thread 1–5 stars, or remove your rating (null). */
export function rateThread(thread: ForumThread, user: SessionUser, stars: number | null) {
  if (!canRateThread(user, thread)) return;
  if (stars !== null && !(Number.isInteger(stars) && stars >= 1 && stars <= 5)) return;
  write((s) => {
    const votes = (s.starVotes[thread.id] ??= {});
    if (stars === null) delete votes[user.id];
    else votes[user.id] = stars;
  });
}

export const myRating = (s: LocalForumState, threadId: string, userId?: string) => (userId ? s.starVotes[threadId]?.[userId] : undefined);

/** A sample post with any local changes (threadmark, edits, deletion) applied. */
export function mergePost(p: ForumPost, s: LocalForumState): ForumPost {
  const patch = s.postPatches[p.id];
  if (!patch) return p;
  const { threadmark, ...rest } = patch;
  const merged: ForumPost = { ...p, ...rest };
  if ("threadmark" in patch) merged.threadmark = threadmark ?? undefined;
  return merged;
}

export function isPollClosed(p: ForumPoll, s: LocalForumState): boolean {
  const local = s.polls.find((x) => x.id === p.id);
  const closed = local?.closed ?? s.pollPatches[p.id]?.closed ?? p.closed;
  return closed || (p.closesAt ? Date.parse(p.closesAt) <= Date.now() : false);
}

export type PollTally = {
  total: number;                         // number of voters
  options: Record<string, number>;       // optionId → votes
  writeIns: { label: string; count: number }[];
};

/** Baseline (sample) counts plus local votes. Write-ins are grouped case-insensitively. */
export function tallyPoll(p: ForumPoll, s: LocalForumState): PollTally {
  const options: Record<string, number> = {};
  let total = 0;
  for (const o of p.options) {
    options[o.id] = o.votes;
    total += o.votes;
  }
  const writeIns = new Map<string, { label: string; count: number }>();
  for (const v of s.votes) {
    if (v.pollId !== p.id) continue;
    total += 1;
    for (const oid of v.optionIds) options[oid] = (options[oid] ?? 0) + 1;
    if (v.writeIn) {
      const k = v.writeIn.toLowerCase().replace(/\s+/g, " ");
      const e = writeIns.get(k) ?? { label: v.writeIn, count: 0 };
      e.count += 1;
      writeIns.set(k, e);
    }
  }
  return { total, options, writeIns: [...writeIns.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label)) };
}
