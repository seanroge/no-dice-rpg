/*
 * Forum domain model. Designed to map onto the future Amplify Data
 * (AppSync + DynamoDB) schema, with Cognito user IDs as authorId.
 *
 * Structure:  Section (top tab)  →  Board (sub-tab)  →  Thread  →  Posts
 */

export type UserRole = "member" | "quest-master" | "moderator" | "admin";

export type ForumUser = {
  id: string;            // Cognito sub
  displayName: string;
  role: UserRole;
  joinedAt: string;      // ISO timestamp
  avatarUrl?: string;
  avatarColor?: string;
  bio?: string;
};

export type BoardKind =
  | "open-games"     // tables looking for players
  | "full-games"     // tables with full parties (moved here by poster or mod/admin)
  | "quests"         // interactive stories run by a Quest Master, driven by polls
  | "completed"      // closed game threads
  | "workshop"       // homebrew boards
  | "discussion";    // general discussion

export type ForumBoard = {
  id: string;
  slug: string;          // URL segment within its section
  sectionId: string;
  name: string;
  description: string;
  kind: BoardKind;
  sortOrder: number;
};

export type ForumSection = {
  id: string;
  slug: string;          // URL segment, e.g. "games"
  name: string;          // tab label, e.g. "Games"
  description: string;
  sortOrder: number;
  boards: ForumBoard[];
};

/** Extra details for game threads (Open / Full / Completed). */
export type GameDetails = {
  format: "online" | "in-person" | "either";
  location?: string;
  timezone?: string;
  schedule?: string;
  seatsOpen?: number;
  seatsTotal?: number;
};

export type ForumThread = {
  id: string;
  boardId: string;
  title: string;
  authorId: string;
  createdAt: string;
  /** Most recent post by the thread's author ("Recent Post" sort). */
  lastAuthorPostAt: string;
  /** Most recent post by anyone ("New Comments" sort). */
  lastCommentAt: string;
  views: number;
  wordCount: number;
  replyCount: number;
  pinned: boolean;
  locked: boolean;
  status: "open" | "closed";   // closed game threads live in "Completed"
  tags: string[];
  game?: GameDetails;
  pollIds?: string[];          // quests

  // ── Work details (AO3 / Royal Road style; all optional) ──
  /** Plain-text summary shown in thread lists and at the top of the thread. */
  summary?: string;
  rating?: RatingKey;
  warnings?: string[];         // keys from CONTENT_WARNINGS
  storyStatus?: StoryStatus;
  /** Planned number of chapters (threadmarks in the "Chapter" category); blank = unknown. */
  plannedChapters?: number;
  /** Other accounts who share the thread tools (co-GMs, co-writers). */
  coAuthorIds?: string[];
  series?: { name: string; part?: number };
  /** Link to the thread or work this one is inspired by / remixes / translates. */
  inspiredBy?: { url: string; title?: string; relation: "inspired" | "remix" | "translation" };
  /** Only signed-in members can read it. */
  membersOnly?: boolean;
  /** Set by a moderator; stays until the author fixes the problem. */
  modMark?: ModMark;
  /** Members' 1–5 star ratings, summed. Local ratings are added on top (see localStore). */
  stars?: { total: number; count: number };
};

/**
 * A moderator's mark on a thread or post: a duplicate, or in the wrong place.
 * Not a penalty. The author (or a moderator) clears it once it's fixed.
 */
export type ModMark = {
  kind: "duplicate" | "wrong-place";
  /** duplicate: the original it repeats (a link on this site or a full web address). */
  original?: string;
  /** wrong-place, on a thread: the board it belongs on. */
  boardId?: string;
  /** wrong-place, on a post: where it belongs (a link on this site or a full web address). */
  where?: string;
  /** Anything else the moderator wants the author to know. */
  note?: string;
  by: string;
  at: string;
};

export type RatingKey = "not-rated" | "general" | "teen" | "mature" | "explicit";
export type StoryStatus = "ongoing" | "complete" | "hiatus" | "abandoned";

/** A bookmark the thread author (or a moderator) puts on any post in the thread. */
export type Threadmark = {
  category: string;        // "Threadmark", "Chapter", "Interlude", … or custom
  title: string;
};

export const THREADMARK_CATEGORIES = ["Threadmark", "Chapter", "Interlude", "Side Story", "Informational"] as const;

export type ForumPost = {
  id: string;
  threadId: string;
  authorId: string;
  body: string;            // HTML from the rich-text editor; older/sample posts are markdown
  format?: "html" | "markdown";   // absent = markdown
  wordCount: number;
  createdAt: string;
  editedAt?: string;
  editedBy?: string;
  deleted: boolean;        // soft-delete for moderation
  threadmark?: Threadmark;

  // ── Post options (anyone) ──
  /** Short plain-text summary shown above the post (AO3 chapter summary). */
  summary?: string;
  /** Author's notes shown in boxes above / below the post (HTML). */
  noteTop?: string;
  noteBottom?: string;
  /** Hidden from everyone but its author and moderators until this time. */
  publishAt?: string;
  /** Earlier versions, newest last (edit history). */
  revisions?: PostRevision[];
  /** Set by a moderator; stays until the author fixes the problem. */
  modMark?: ModMark;
};

export type PostRevision = {
  at: string;              // when this version was replaced
  by: string;              // who replaced it
  body: string;
  summary?: string;
  noteTop?: string;
  noteBottom?: string;
};

export type PostContent = Pick<ForumPost, "body" | "summary" | "noteTop" | "noteBottom">;

/**
 * Polls are their own entries in a thread, started by the thread's author
 * (or a moderator). They sit in the thread in order of when they were made.
 *  - "choice":   pick from listed options (one, or several up to maxChoices),
 *                optionally with a write-in answer.
 *  - "freeform": every answer is written in; identical answers are tallied together.
 */
export type ForumPoll = {
  id: string;
  threadId: string;
  question: string;
  kind: "choice" | "freeform";
  options: { id: string; label: string; votes: number }[];   // votes = baseline (sample) count
  allowMultiple: boolean;
  maxChoices?: number;      // when allowMultiple; undefined = no limit
  allowWriteIn: boolean;    // "choice" polls only
  closesAt?: string;
  closed: boolean;
  createdAt: string;
  /** Voters may change or retract their vote (default true). */
  allowChange?: boolean;
  /** Everyone can see who voted for what. */
  publicVotes?: boolean;
  /** Results stay hidden until the poll closes. */
  hideResults?: boolean;
};

export type PollVote = {
  pollId: string;
  userId: string;
  optionIds: string[];
  writeIn?: string;
  at: string;
};

/** What the poll composer produces. */
export type PollDraft = Pick<ForumPoll, "question" | "kind" | "allowMultiple" | "maxChoices" | "allowWriteIn" | "closesAt" | "allowChange" | "publicVotes" | "hideResults"> & {
  options: string[];
};

// ── Search ──────────────────────────────────────────────────────────────

export type SortKey = "views" | "word-count" | "recent-post" | "new-comments" | "rating";
export type SortDir = "asc" | "desc";

export type ThreadFilter = {
  include: string[];   // thread must have ALL of these tags
  exclude: string[];   // thread must have NONE of these tags
  sort: SortKey;
  dir: SortDir;
};

export const SORT_OPTIONS: { key: SortKey; label: string }[] = [
  { key: "new-comments", label: "New Comments" },
  { key: "recent-post", label: "Recent Post" },
  { key: "views", label: "Views" },
  { key: "word-count", label: "Word Count" },
  { key: "rating", label: "Rating" },
];

export const DEFAULT_FILTER: ThreadFilter = { include: [], exclude: [], sort: "new-comments", dir: "desc" };
