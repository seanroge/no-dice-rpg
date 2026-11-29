"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import Avatar from "@/components/auth/Avatar";
import { mergeThread } from "@/lib/forum/localStore";
import { applyFilter, collectTags, filterFromParams, filterToParams } from "@/lib/forum/search";
import { DEFAULT_FILTER, SORT_OPTIONS, type ForumThread, type ThreadFilter } from "@/lib/forum/types";
import { ratingOf, STORY_STATUSES } from "@/config/forum";
import { formatCount, formatWhen, TagList, ThreadBadges } from "./ForumBits";
import { StarSummary } from "./StarRating";
import { useForumStore } from "./useForumStore";

export type BrowserThread = ForumThread & {
  author: { name: string; avatarUrl?: string; avatarColor?: string };
};

type Props = { boardId: string; threads: BrowserThread[] };

/** URL-driven browser: the filter lives in the query string so results are shareable. */
export default function ThreadBrowser(props: Props) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const filter = useMemo(() => filterFromParams(new URLSearchParams(params.toString())), [params]);

  const onChange = (f: ThreadFilter) => {
    const qs = filterToParams(f).toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  return <ThreadBrowserView {...props} filter={filter} onChange={onChange} />;
}

/** Used as the Suspense fallback while search params resolve. */
export function ThreadBrowserStatic(props: Props) {
  return <ThreadBrowserView {...props} filter={DEFAULT_FILTER} onChange={() => {}} />;
}

function ThreadBrowserView({ boardId, threads: serverThreads, filter, onChange }: Props & { filter: ThreadFilter; onChange: (f: ThreadFilter) => void }) {
  const store = useForumStore();
  const { user } = useAuth();

  // Sample/server threads (with local activity applied) + threads created locally.
  const threads = useMemo<BrowserThread[]>(() => {
    const authorOf = (id: string) => {
      const u = user && user.id === id ? user : store.users[id];
      return { name: u?.displayName ?? "unknown", avatarUrl: u?.avatarUrl, avatarColor: u?.avatarColor };
    };
    return [
      ...serverThreads.map((t) => ({ ...mergeThread(t, store), author: t.author })),
      ...store.threads.filter((t) => t.boardId === boardId).map((t) => ({ ...mergeThread(t, store), author: authorOf(t.authorId) })),
    ];
  }, [serverThreads, store, boardId, user]);
  const tags = useMemo(() => collectTags(threads), [threads]);
  const results = useMemo(() => applyFilter(threads, filter), [threads, filter]);
  const active = filter.include.length + filter.exclude.length > 0;
  const [open, setOpen] = useState(false);
  const sortLabel = SORT_OPTIONS.find((o) => o.key === filter.sort)?.label;

  /** neutral → include → exclude → neutral */
  function cycleTag(tag: string) {
    const inc = filter.include.includes(tag);
    const exc = filter.exclude.includes(tag);
    const include = filter.include.filter((t) => t !== tag);
    const exclude = filter.exclude.filter((t) => t !== tag);
    if (!inc && !exc) include.push(tag);
    else if (inc) exclude.push(tag);
    onChange({ ...filter, include, exclude });
  }

  return (
    <div>
      {/* ── Search filter ── */}
      <section aria-label="Search filter" className="border border-border bg-surface/70">
        {/* Small screens: one-line summary that expands */}
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls="thread-filter"
          className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm lg:hidden"
        >
          <span className="min-w-0 truncate">
            <span className="font-semibold text-fg">Filter &amp; sort</span>
            <span className="text-muted">
              {" · "}
              {sortLabel} {filter.dir === "desc" ? "↓" : "↑"}
              {active ? ` · ${filter.include.length + filter.exclude.length} tags` : ""}
              {` · ${results.length}`}
            </span>
          </span>
          <span className={`text-accent transition-transform ${open ? "rotate-90" : ""}`} aria-hidden>›</span>
        </button>

        <div id="thread-filter" className={`${open ? "block" : "hidden"} border-t border-border p-5 lg:block lg:border-t-0`}>
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
          <div className="min-w-0 flex-1 basis-[28rem]">
            <p className="mb-2 font-caps text-xs tracking-[0.12em] text-muted">
              tags <span className="normal-case tracking-normal">(click to include, again to exclude, again to clear)</span>
            </p>
            {tags.length ? (
              <div className="flex flex-wrap gap-2">
                {tags.map((tag) => {
                  const state = filter.include.includes(tag) ? "inc" : filter.exclude.includes(tag) ? "exc" : "none";
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => cycleTag(tag)}
                      aria-label={`Tag ${tag}: ${state === "inc" ? "included" : state === "exc" ? "excluded" : "not filtered"}`}
                      className={`rounded-full border px-3 py-1 text-sm transition ${
                        state === "inc"
                          ? "border-accent bg-accent text-accent-fg"
                          : state === "exc"
                            ? "border-rubric bg-rubric/10 text-rubric line-through"
                            : "border-border text-muted hover:border-accent hover:text-fg"
                      }`}
                    >
                      {state === "inc" ? "+ " : state === "exc" ? "− " : ""}#{tag}
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-muted">No tags here yet.</p>
            )}
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label htmlFor="sort" className="mb-2 block font-caps text-xs tracking-[0.12em] text-muted">
                sort by
              </label>
              <select
                id="sort"
                value={filter.sort}
                onChange={(e) => onChange({ ...filter, sort: e.target.value as ThreadFilter["sort"] })}
                className="border border-border bg-bg px-3 py-2 text-fg focus:border-accent focus:outline-none"
              >
                {SORT_OPTIONS.map((o) => (
                  <option key={o.key} value={o.key}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => onChange({ ...filter, dir: filter.dir === "desc" ? "asc" : "desc" })}
              className="border border-border px-3 py-2 text-fg transition hover:border-accent hover:text-accent"
              aria-label={`Order: ${filter.dir === "desc" ? "descending" : "ascending"}. Click to switch.`}
            >
              {filter.dir === "desc" ? "Descending ↓" : "Ascending ↑"}
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3 text-sm text-muted">
          <span>
            {results.length} {results.length === 1 ? "thread" : "threads"}
          </span>
          {active && (
            <button type="button" onClick={() => onChange({ ...filter, include: [], exclude: [] })} className="text-accent hover:underline">
              Clear tags
            </button>
          )}
        </div>
        </div>
      </section>

      {/* ── Results ── */}
      {results.length === 0 ? (
        <p className="mt-6 border border-border bg-surface/60 px-6 py-12 text-center text-muted">
          {threads.length ? "No threads match these tags." : "No threads here yet. Start the first one."}
        </p>
      ) : (
        <ul className="mt-6 divide-y divide-border border border-border bg-surface/70">
          {results.map((t) => (
            <li key={t.id}>
              <Link
                href={`/forum/thread/${t.id}`}
                className="group flex flex-wrap items-center gap-x-6 gap-y-3 px-5 py-4 transition-colors hover:bg-surface-2/60"
              >
                <Avatar name={t.author.name} url={t.author.avatarUrl} color={t.author.avatarColor} size={40} />
                <div className="min-w-0 flex-1 basis-[20rem]">
                  <div className="flex flex-wrap items-center gap-2">
                    <ThreadBadges thread={t} />
                  </div>
                  <h3 className="mt-0.5 text-lg font-semibold text-fg transition-colors group-hover:text-accent">{t.title}</h3>
                  <p className="mb-1.5 text-sm text-muted">
                    by {t.author.name} · started {formatWhen(t.createdAt)}
                    {t.stars?.count ? <> · <StarSummary thread={t} /></> : null}
                    {t.rating && t.rating !== "not-rated" && <> · {ratingOf(t.rating).label}</>}
                    {t.storyStatus && <> · {STORY_STATUSES.find((s) => s.key === t.storyStatus)?.label}</>}
                    {t.membersOnly && <> · members only</>}
                    {t.modMark && <> · <span className="text-rubric">marked {t.modMark.kind === "duplicate" ? "duplicate" : "wrong place"}</span></>}
                  </p>
                  {t.summary && <p className="mb-1.5 line-clamp-2 max-w-[80ch] text-sm text-fg/80">{t.summary}</p>}
                  <TagList tags={t.tags} />
                </div>
                <dl className="fill-row gap-x-5 gap-y-2 text-sm [--item-min:5rem] max-md:w-full md:w-[31rem] md:flex-nowrap">
                  {[
                    ["views", formatCount(t.views)],
                    ["words", formatCount(t.wordCount)],
                    ["replies", formatCount(t.replyCount)],
                    ["recent post", formatWhen(t.lastAuthorPostAt)],
                    ["new comment", formatWhen(t.lastCommentAt)],
                  ].map(([k, v]) => (
                    <div key={k}>
                      <dt className="font-caps text-[0.65rem] tracking-[0.1em] text-muted">{k}</dt>
                      <dd className="text-fg">{v}</dd>
                    </div>
                  ))}
                </dl>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
