/*
 * Forum data access layer.
 *
 * Every page reads the forum ONLY through these async functions. Today they
 * return in-memory sample data; when the backend (Amplify Data + Cognito)
 * lands, only this file changes and the pages stay the same.
 */

import { countWords } from "./text";
import type { ForumBoard, ForumPoll, ForumPost, ForumSection, ForumThread, ForumUser } from "./types";

// ── Structure (real) ────────────────────────────────────────────────────

const board = (
  sectionId: string,
  sortOrder: number,
  slug: string,
  name: string,
  kind: ForumBoard["kind"],
  description: string,
): ForumBoard => ({ id: `${sectionId}/${slug}`, sectionId, sortOrder, slug, name, kind, description });

const sections: ForumSection[] = [
  {
    id: "games",
    slug: "games",
    name: "Games",
    description: "Find a table, fill a party, or join a quest.",
    sortOrder: 1,
    boards: [
      board("games", 1, "open-games", "Open Games", "open-games", "Tables looking for players."),
      board("games", 2, "full-games", "Full Games", "full-games", "Tables with full parties, moved here by the poster or a moderator."),
      board("games", 3, "quests", "Quests", "quests", "Interactive stories run by a Quest Master. Vote in the polls to decide what happens."),
      board("games", 4, "completed", "Completed", "completed", "Closed game threads."),
    ],
  },
  {
    id: "workshop",
    slug: "workshop",
    name: "Workshop / Homebrew",
    description: "Modules, rules, and other material made by players.",
    sortOrder: 2,
    boards: [
      board("workshop", 1, "modules", "Modules", "workshop", "Adventures and scenarios ready to run."),
      board("workshop", 2, "custom-content", "Custom Content", "workshop", "New material of any kind for the game."),
      board("workshop", 3, "custom-rules", "Custom Rules", "workshop", "House rules, variants, and rules experiments."),
      board("workshop", 4, "monsters-and-sheets", "Monsters / Character Sheets", "workshop", "Creatures, NPCs, and character sheets."),
    ],
  },
  {
    id: "general",
    slug: "general",
    name: "General Discussion",
    description: "Conversation, questions, and art.",
    sortOrder: 3,
    boards: [
      board("general", 1, "chat", "General Chat", "discussion", "Talk about the game."),
      board("general", 2, "questions", "Questions", "discussion", "Questions about the rules, running a game, or the site."),
      board("general", 3, "art", "Art", "discussion", "Portraits, maps, illustrations, and other artwork."),
      board("general", 4, "off-topic", "Off-Topic", "discussion", "Conversation that isn't about the game."),
    ],
  },
];

// ── Sample content (remove when the backend is connected) ───────────────

const users: ForumUser[] = [
  { id: "u-1", displayName: "SampleAdmin", role: "admin", joinedAt: "2026-01-10T00:00:00Z", avatarColor: "#d4a24c" },
  { id: "u-2", displayName: "SamplePlayer", role: "member", joinedAt: "2026-03-02T00:00:00Z", avatarColor: "#5b8def" },
  { id: "u-3", displayName: "SampleQM", role: "quest-master", joinedAt: "2026-02-14T00:00:00Z", avatarColor: "#d0573f" },
  { id: "u-4", displayName: "SampleMaker", role: "member", joinedAt: "2026-04-20T00:00:00Z", avatarColor: "#4caf7d" },
];

type Seed = [id: string, boardId: string, title: string, authorId: string, tags: string[], views: number, words: number, replies: number, created: string, authorAt: string, commentAt: string, extra?: Partial<ForumThread>];

const seeds: Seed[] = [
  ["t-1", "games/open-games", "Sample: Online table looking for two players", "u-2", ["online", "campaign", "beginner-friendly"], 312, 420, 6, "2026-11-10", "2026-11-22", "2026-11-25", { game: { format: "online", timezone: "EST", schedule: "Fridays 7pm", seatsOpen: 2, seatsTotal: 5 } }],
  ["t-2", "games/open-games", "Sample: In-person one-shot, weekend afternoon", "u-4", ["in-person", "one-shot"], 88, 190, 2, "2026-11-20", "2026-11-20", "2026-11-23", { game: { format: "in-person", location: "Sample City", schedule: "Saturday 2pm", seatsOpen: 3, seatsTotal: 4 } }],
  ["t-3", "games/open-games", "Sample: Text-based campaign, all timezones welcome", "u-1", ["online", "text", "campaign"], 540, 980, 14, "2026-10-28", "2026-11-18", "2026-11-26", { game: { format: "online", schedule: "Asynchronous", seatsOpen: 1, seatsTotal: 6 } }],
  ["t-4", "games/full-games", "Sample: Thursday night group (full)", "u-2", ["online", "campaign"], 201, 350, 9, "2026-09-01", "2026-11-14", "2026-11-15", { game: { format: "online", timezone: "PST", schedule: "Thursdays 8pm", seatsOpen: 0, seatsTotal: 5 } }],
  ["t-5", "games/quests", "Sample Quest: The first chapter", "u-3", ["mystery"], 1290, 5400, 41, "2026-10-05", "2026-11-24", "2026-11-26", { pollIds: ["poll-1"], stars: { total: 87, count: 19 } }],
  ["t-6", "games/quests", "Sample Quest: A second story", "u-3", ["exploration"], 640, 2300, 17, "2026-11-01", "2026-11-19", "2026-11-21", { pollIds: [], stars: { total: 31, count: 8 } }],
  ["t-7", "games/completed", "Sample: Finished campaign wrap-up", "u-1", ["campaign", "online"], 760, 1500, 22, "2026-06-01", "2026-09-30", "2026-10-02", { status: "closed", locked: true }],
  ["t-8", "workshop/modules", "Sample Module: A short starter adventure", "u-4", ["beginner-friendly", "printable", "one-shot"], 930, 6200, 12, "2026-10-12", "2026-11-02", "2026-11-20", { stars: { total: 58, count: 13 } }],
  ["t-9", "workshop/custom-content", "Sample: New character options", "u-4", ["character-options"], 410, 1800, 5, "2026-11-03", "2026-11-03", "2026-11-17"],
  ["t-10", "workshop/custom-rules", "Sample: A house rule for long campaigns", "u-2", ["campaign"], 275, 640, 8, "2026-11-08", "2026-11-12", "2026-11-24"],
  ["t-11", "workshop/monsters-and-sheets", "Sample: Printable character sheet", "u-1", ["printable"], 1500, 300, 19, "2026-08-20", "2026-10-01", "2026-11-25", { stars: { total: 44, count: 10 } }],
  ["t-12", "workshop/monsters-and-sheets", "Sample: A bestiary of three creatures", "u-4", ["npc"], 380, 2100, 4, "2026-11-15", "2026-11-15", "2026-11-19", { stars: { total: 14, count: 3 } }],
  ["t-13", "general/chat", "Welcome to the forum (sample thread)", "u-1", ["announcement"], 2100, 260, 30, "2026-11-01", "2026-11-01", "2026-11-26", { pinned: true }],
  ["t-14", "general/chat", "Sample: What drew you to diceless play?", "u-2", ["diceless"], 450, 150, 27, "2026-11-11", "2026-11-21", "2026-11-25"],
  ["t-15", "general/chat", "Sample: Share your table setup", "u-4", ["photos"], 220, 90, 11, "2026-11-16", "2026-11-16", "2026-11-22"],
  ["t-16", "general/art", "Sample: Character portrait sketches", "u-2", ["portrait"], 360, 120, 9, "2026-11-21", "2026-11-25", "2026-11-27", { stars: { total: 22, count: 5 } }],
  ["t-17", "general/questions", "Sample: How are contested actions settled without dice?", "u-2", ["rules"], 190, 110, 6, "2026-11-23", "2026-11-23", "2026-11-26"],
  ["t-18", "general/off-topic", "Sample: What are you reading this month?", "u-4", ["books"], 95, 60, 3, "2026-11-18", "2026-11-18", "2026-11-24"],
];

const iso = (d: string) => `${d}T12:00:00Z`;

const threads: ForumThread[] = seeds.map(([id, boardId, title, authorId, tags, views, wordCount, replyCount, c, a, m, extra]) => ({
  id,
  boardId,
  title,
  authorId,
  tags,
  views,
  wordCount,
  replyCount,
  createdAt: iso(c),
  lastAuthorPostAt: iso(a),
  lastCommentAt: iso(m),
  pinned: false,
  locked: false,
  status: "open",
  ...extra,
}));


const post = (p: Omit<ForumPost, "wordCount" | "deleted">): ForumPost => ({ ...p, wordCount: countWords(p.body), deleted: false });

const posts: ForumPost[] = threads.flatMap((t) => [
  post({
    id: `${t.id}-p1`,
    threadId: t.id,
    authorId: t.authorId,
    body: "Sample opening post. Real posts will appear here once the forum backend is connected.",
    createdAt: t.createdAt,
    ...(t.id === "t-5" ? { threadmark: { category: "Chapter", title: "Sample Chapter 1" } } : {}),
  }),
  ...(t.replyCount > 0
    ? [
        post({
          id: `${t.id}-p2`,
          threadId: t.id,
          authorId: t.authorId === "u-2" ? "u-4" : "u-2",
          body: "A sample reply, to show how threads will read.",
          createdAt: t.lastCommentAt,
        }),
      ]
    : []),
]);

// A few extra author posts on the sample quest, to show threadmarks.
posts.push(
  post({ id: "t-5-p3", threadId: "t-5", authorId: "u-3", createdAt: "2026-11-12T12:00:00Z", body: "Sample interlude post.", threadmark: { category: "Interlude", title: "Sample Interlude" } }),
  post({ id: "t-5-p4", threadId: "t-5", authorId: "u-3", createdAt: "2026-11-24T12:00:00Z", body: "Sample second chapter. The poll below decides what happens next.", threadmark: { category: "Chapter", title: "Sample Chapter 2" } }),
);

const polls: ForumPoll[] = [
  {
    id: "poll-1",
    threadId: "t-5",
    question: "Sample poll: what does the party do next?",
    kind: "choice",
    allowMultiple: false,
    allowWriteIn: true,
    createdAt: "2026-11-24T12:05:00Z",
    options: [
      { id: "a", label: "Sample option A", votes: 14 },
      { id: "b", label: "Sample option B", votes: 9 },
      { id: "c", label: "Sample option C", votes: 4 },
    ],
    closed: false,
  },
];

// ── Queries ─────────────────────────────────────────────────────────────

export async function listSections(): Promise<ForumSection[]> {
  return [...sections].sort((a, b) => a.sortOrder - b.sortOrder);
}

export async function getBoard(sectionSlug: string, boardSlug: string) {
  const section = sections.find((s) => s.slug === sectionSlug);
  const b = section?.boards.find((x) => x.slug === boardSlug);
  return section && b ? { section, board: b } : undefined;
}

export async function getBoardById(boardId: string) {
  for (const section of sections) {
    const b = section.boards.find((x) => x.id === boardId);
    if (b) return { section, board: b };
  }
  return undefined;
}

export async function listThreads(boardId: string): Promise<ForumThread[]> {
  return threads.filter((t) => t.boardId === boardId);
}

export async function listAllThreads(): Promise<ForumThread[]> {
  return [...threads];
}

export async function getThread(id: string): Promise<ForumThread | undefined> {
  return threads.find((t) => t.id === id);
}

export async function listPosts(threadId: string): Promise<ForumPost[]> {
  return [...posts].filter((p) => p.threadId === threadId).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export async function listPolls(threadId: string): Promise<ForumPoll[]> {
  return polls.filter((p) => p.threadId === threadId);
}

export async function getUser(id: string): Promise<ForumUser | undefined> {
  return users.find((u) => u.id === id);
}

/** Thread count, post count, latest activity, and the most recently active thread for a board. */
export async function getBoardStats(boardId: string) {
  const list = threads.filter((t) => t.boardId === boardId);
  const latest = [...list].sort((a, b) => b.lastCommentAt.localeCompare(a.lastCommentAt))[0];
  return {
    threadCount: list.length,
    postCount: list.reduce((n, t) => n + 1 + t.replyCount, 0),
    lastActivityAt: latest?.lastCommentAt,
    latest: latest ? { id: latest.id, title: latest.title } : undefined,
  };
}

/** Same totals across every board in a section. */
export async function getSectionStats(section: ForumSection) {
  const all = await Promise.all(section.boards.map((b) => getBoardStats(b.id)));
  const newest = all.filter((x) => x.lastActivityAt).sort((a, b) => b.lastActivityAt!.localeCompare(a.lastActivityAt!))[0];
  return {
    threadCount: all.reduce((n, s) => n + s.threadCount, 0),
    postCount: all.reduce((n, s) => n + s.postCount, 0),
    lastActivityAt: newest?.lastActivityAt,
    latest: newest?.latest,
  };
}

/** Where a section's link should go: its board list, or straight to its only board. */
export const sectionHref = (s: ForumSection) =>
  s.boards.length === 1 ? `/forum/${s.slug}/${s.boards[0].slug}` : `/forum/${s.slug}`;

export async function listUsers(): Promise<ForumUser[]> {
  return [...users];
}

/** Board id → a short label: the board's name, or the section's name for single-board sections. */
export async function boardLabels(): Promise<Record<string, string>> {
  return Object.fromEntries(sections.flatMap((s) => s.boards.map((b) => [b.id, s.boards.length === 1 ? s.name : b.name])));
}
