"use client";

import Link from "next/link";
import { useMemo, useSyncExternalStore } from "react";
import { mergeThread } from "@/lib/forum/localStore";
import type { ForumThread } from "@/lib/forum/types";
import { formatCount } from "./ForumBits";
import { Corners, ForumEmblem } from "./ForumIcon";
import { StarSummary, starAverage } from "./StarRating";
import { useForumStore } from "./useForumStore";

const DAY = 86_400_000;
const LIMIT = 5;
/** Highest rated only counts threads with at least this many ratings. */
const MIN_RATINGS = 3;

// "Now" is read once in the browser; the server renders the lists that don't depend on it.
let loadedAt: number | undefined;
const noop = () => () => {};
const clientNow = () => (loadedAt ??= Date.now());
const serverNow = () => null;

type Props = {
  threads: ForumThread[];
  /** Board id → name shown under each thread. */
  boardNames: Record<string, string>;
};

type Row = { thread: ForumThread; metric: React.ReactNode };
type List = { key: string; title: string; explain: string; rows: Row[] | null };

/** Most viewed, popular this week, highest rated, and rising stars, for the threads given. */
export default function ForumDiscover({ threads: serverThreads, boardNames }: Props) {
  const store = useForumStore();
  const now = useSyncExternalStore(noop, clientNow, serverNow);

  const lists = useMemo<List[]>(() => {
    const all = [
      ...serverThreads.map((t) => mergeThread(t, store)),
      ...store.threads.filter((t) => t.boardId in boardNames).map((t) => mergeThread(t, store)),
    ];
    const top = (list: ForumThread[], metric: (t: ForumThread) => React.ReactNode) => list.slice(0, LIMIT).map((t) => ({ thread: t, metric: metric(t) }));
    const daysOld = (t: ForumThread) => (now! - Date.parse(t.createdAt)) / DAY;

    return [
      {
        key: "viewed",
        title: "Most viewed",
        explain: "All-time views.",
        rows: top([...all].sort((a, b) => b.views - a.views), (t) => `${formatCount(t.views)} views`),
      },
      {
        key: "popular",
        title: "Popular this week",
        explain: "Most replies among threads with new posts in the last 7 days.",
        rows:
          now === null
            ? null
            : top(
                all.filter((t) => now - Date.parse(t.lastCommentAt) <= 7 * DAY).sort((a, b) => b.replyCount - a.replyCount),
                (t) => `${formatCount(t.replyCount)} replies`,
              ),
      },
      {
        key: "rated",
        title: "Highest rated",
        explain: `Average member rating, from threads with at least ${MIN_RATINGS} ratings.`,
        rows: top(
          all
            .filter((t) => (t.stars?.count ?? 0) >= MIN_RATINGS)
            .sort((a, b) => starAverage(b)! - starAverage(a)! || b.stars!.count - a.stars!.count),
          (t) => <StarSummary thread={t} />,
        ),
      },
      {
        key: "rising",
        title: "Rising stars",
        explain: "Threads started in the last 30 days that are gaining readers, replies, and ratings fastest.",
        rows:
          now === null
            ? null
            : top(
                all
                  .filter((t) => daysOld(t) <= 30)
                  .map((t) => ({ t, score: (t.views + t.replyCount * 10 + (t.stars?.count ?? 0) * 20) / Math.max(1, daysOld(t)) }))
                  .sort((a, b) => b.score - a.score)
                  .map((x) => x.t),
                (t) => `started ${Math.max(0, Math.floor(daysOld(t)))}d ago`,
              ),
      },
    ];
  }, [serverThreads, store, boardNames, now]);

  return (
    <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-4">
      {lists.map((l) => (
        <section key={l.key} aria-labelledby={`disc-${l.key}`} className="forum-panel relative flex flex-col">
          <Corners />
          <header className="flex items-start gap-3 border-b border-border px-5 py-4">
            <ForumEmblem id={l.key} size="sm" />
            <div className="min-w-0">
              <h2 id={`disc-${l.key}`} className="font-display text-xl text-fg">{l.title}</h2>
              <p className="mt-0.5 text-sm text-muted">{l.explain}</p>
            </div>
          </header>
          {l.rows === null ? (
            <p className="px-5 py-4 text-sm text-muted">Loading…</p>
          ) : l.rows.length === 0 ? (
            <p className="px-5 py-4 text-sm text-muted">Nothing here yet.</p>
          ) : (
            <ol className="divide-y divide-border">
              {l.rows.map(({ thread: t, metric }) => (
                <li key={t.id}>
                  <Link href={`/forum/thread/${t.id}`} className="group block px-5 py-3 transition-colors hover:bg-surface-2/60">
                    <span className="block min-w-0">
                      <span className="line-clamp-2 text-fg transition-colors group-hover:text-accent">{t.title}</span>
                      <span className="mt-0.5 block text-xs text-muted">
                        {boardNames[t.boardId]} · {metric}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </section>
      ))}
    </div>
  );
}
