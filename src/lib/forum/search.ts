/*
 * Thread search: tag include/exclude + sorting. Pure functions shared by the
 * client filter UI today; the same rules will run server-side once the
 * backend exists.
 */

import { DEFAULT_FILTER, SORT_OPTIONS, type ForumThread, type SortKey, type ThreadFilter } from "./types";

const sortValue: Record<SortKey, (t: ForumThread) => number> = {
  views: (t) => t.views,
  "word-count": (t) => t.wordCount,
  "recent-post": (t) => Date.parse(t.lastAuthorPostAt),
  "new-comments": (t) => Date.parse(t.lastCommentAt),
  // Unrated threads sort below every rated one.
  rating: (t) => (t.stars?.count ? t.stars.total / t.stars.count : -1),
};

export function applyFilter<T extends ForumThread>(threads: T[], f: ThreadFilter): T[] {
  const inc = f.include.map((t) => t.toLowerCase());
  const exc = f.exclude.map((t) => t.toLowerCase());
  const val = sortValue[f.sort];
  const sign = f.dir === "asc" ? 1 : -1;

  return threads
    .filter((t) => {
      const tags = t.tags.map((x) => x.toLowerCase());
      return inc.every((x) => tags.includes(x)) && !exc.some((x) => tags.includes(x));
    })
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || sign * (val(a) - val(b)));
}

/** All tags used in a set of threads, most common first. */
export function collectTags(threads: ForumThread[]): string[] {
  const counts = new Map<string, number>();
  for (const t of threads) for (const tag of t.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([tag]) => tag);
}

// ── URL <-> filter ──────────────────────────────────────────────────────

const list = (v: string | null) => (v ? v.split(",").map((s) => s.trim()).filter(Boolean) : []);

export function filterFromParams(p: URLSearchParams): ThreadFilter {
  const sort = p.get("sort") as SortKey | null;
  const dir = p.get("dir");
  return {
    include: list(p.get("include")),
    exclude: list(p.get("exclude")),
    sort: sort && SORT_OPTIONS.some((o) => o.key === sort) ? sort : DEFAULT_FILTER.sort,
    dir: dir === "asc" || dir === "desc" ? dir : DEFAULT_FILTER.dir,
  };
}

export function filterToParams(f: ThreadFilter): URLSearchParams {
  const p = new URLSearchParams();
  if (f.include.length) p.set("include", f.include.join(","));
  if (f.exclude.length) p.set("exclude", f.exclude.join(","));
  if (f.sort !== DEFAULT_FILTER.sort) p.set("sort", f.sort);
  if (f.dir !== DEFAULT_FILTER.dir) p.set("dir", f.dir);
  return p;
}
