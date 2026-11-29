import Link from "next/link";
import Ornament from "@/components/Ornament";
import { Corners, ForumEmblem } from "./ForumIcon";
import type { ForumBoard, ForumSection, ForumThread } from "@/lib/forum/types";

export const formatWhen = (iso?: string) =>
  iso
    ? new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })
    : "—";

export const formatCount = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : String(n));

export type Crumb = { href?: string; label: string };

/**
 * The forum's only navigation: Forum › Section › Board › Thread.
 * Every level except the current one is a link back.
 */
export function Breadcrumbs({ trail }: { trail: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-5 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-sm">
      {trail.map((t, i) => (
        <span key={i} className="flex min-w-0 items-center gap-2">
          {i > 0 && <span className="text-muted/60" aria-hidden>›</span>}
          {t.href ? (
            <Link href={t.href} className="text-accent hover:underline">
              {t.label}
            </Link>
          ) : (
            <span className="max-w-[60vw] truncate text-muted sm:max-w-[40rem]" aria-current="page">
              {t.label}
            </span>
          )}
        </span>
      ))}
    </nav>
  );
}

export type ForumListItem = {
  href: string;
  title: string;
  description: string;
  /** Section or board id, for its icon. */
  icon: string;
  stats: { threadCount: number; postCount: number; lastActivityAt?: string; latest?: { id: string; title: string } };
  /** Boards inside a section, shown as links under its description. */
  boards?: { href: string; name: string }[];
};

/** Large stacked rows for sections or boards. Each row links to its section or board; the latest thread links separately. */
export function ForumList({ items }: { items: ForumListItem[] }) {
  return (
    <div className="forum-panel relative">
      <Corners />
    <ul className="divide-y divide-border">
      {items.map((it) => (
        <li key={it.href} className="group relative flex flex-wrap items-center gap-x-10 gap-y-3 px-5 py-4 transition-colors hover:bg-surface-2/40 sm:px-8 sm:py-6">
          <div className="flex min-w-0 flex-1 basis-[22rem] items-start gap-5">
          <span className="hidden pt-0.5 sm:block"><ForumEmblem id={it.icon} /></span>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-2xl text-fg transition-colors group-hover:text-accent sm:text-3xl">
              {/* The whole row is clickable through this link's stretched overlay. */}
              <Link href={it.href} className="after:absolute after:inset-0 after:content-['']">{it.title}</Link>
            </h2>
            <p className="mt-1 text-lg text-muted">{it.description}</p>
            {it.boards && it.boards.length > 1 && (
              <ul className="relative z-10 mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
                {it.boards.map((b) => (
                  <li key={b.href}>
                    <Link href={b.href} className="text-accent hover:underline">{b.name}</Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
          </div>
          <div className="relative z-10 w-full min-w-0 space-y-3 md:w-[26rem]">
            <dl className="flex gap-8 text-sm">
              {[
                ["threads", formatCount(it.stats.threadCount)],
                ["posts", formatCount(it.stats.postCount)],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="font-caps text-[0.65rem] tracking-[0.1em] text-muted">{k}</dt>
                  <dd className="text-lg text-fg">{v}</dd>
                </div>
              ))}
            </dl>
            {it.stats.latest ? (
              <p className="flex min-w-0 gap-1 text-sm text-muted">
                <span className="shrink-0">Latest:</span>
                <Link href={`/forum/thread/${it.stats.latest.id}`} className="truncate text-fg hover:text-accent hover:underline">
                  {it.stats.latest.title}
                </Link>
                <span className="shrink-0">· {formatWhen(it.stats.lastActivityAt)}</span>
              </p>
            ) : (
              <p className="text-sm text-muted">No threads yet.</p>
            )}
          </div>
          <span className="hidden text-2xl text-accent sm:block" aria-hidden>›</span>
        </li>
      ))}
    </ul>
    </div>
  );
}

/** Compact page heading used on every forum level. */
export function ForumHeading({ title, description, action, icon }: { title: string; description?: string; action?: React.ReactNode; icon?: string }) {
  return (
    <div className="relative mb-5 flex flex-wrap items-end justify-between gap-4">
      <div
        className="flicker pointer-events-none absolute -left-16 -top-20 -z-10 h-56 w-72 rounded-full blur-3xl"
        style={{ background: "var(--glow)" }}
        aria-hidden
      />
      <div className="min-w-0">
        <div className="flex items-center gap-4">
          {icon && <ForumEmblem id={icon} />}
          <h1 className="gilt font-display text-4xl sm:text-5xl">{title}</h1>
        </div>
        <HeadingRule className="mt-3" />
        {description && <p className="mt-3 max-w-3xl text-lg text-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}

/** Left-aligned version of the site ornament: a diamond trailing into a fading gold line. */
export function HeadingRule({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2 text-accent ${className}`} aria-hidden>
      <svg viewBox="0 0 24 16" className="h-3.5 w-5" fill="currentColor">
        <path d="M8 0 12 8 8 16 4 8Z" />
        <path d="M18 6.5 21 8 18 9.5 15 8Z" opacity=".6" />
      </svg>
      <span className="h-px w-40 bg-gradient-to-r from-accent/70 to-transparent sm:w-64" />
    </div>
  );
}

/** Centered heading between forum blocks, set off by the site ornament. */
export function ForumDivider({ title }: { title: string }) {
  return (
    <div className="mb-4 mt-8 text-center sm:mb-5 sm:mt-10">
      <Ornament className="opacity-80" />
      <h2 className="gilt mt-2 font-display text-2xl sm:text-3xl">{title}</h2>
    </div>
  );
}

export function TagList({ tags }: { tags: string[] }) {
  if (!tags.length) return null;
  return (
    <ul className="flex flex-wrap gap-1.5">
      {tags.map((t) => (
        <li key={t} className="rounded-sm bg-surface-2 px-2 py-0.5 text-xs text-muted">
          #{t}
        </li>
      ))}
    </ul>
  );
}

export function ThreadBadges({ thread }: { thread: ForumThread }) {
  const pill = "font-caps text-[0.7rem] tracking-[0.1em]";
  return (
    <>
      {thread.pinned && <span className={`${pill} text-accent`}>pinned</span>}
      {thread.status === "closed" && <span className={`${pill} text-muted`}>closed</span>}
      {thread.locked && thread.status !== "closed" && <span className={`${pill} text-muted`}>locked</span>}
      {thread.game && (
        <span className={`${pill} rounded-full border border-rubric/50 px-2 py-0.5 text-rubric`}>
          {thread.game.format}
          {thread.game.seatsTotal !== undefined && thread.game.seatsOpen !== undefined
            ? ` · ${thread.game.seatsOpen ? `${thread.game.seatsOpen} of ${thread.game.seatsTotal} seats open` : "full"}`
            : ""}
        </span>
      )}
      {thread.pollIds && thread.pollIds.length > 0 && <span className={`${pill} text-accent`}>poll open</span>}
    </>
  );
}

/**
 * Builds Forum › Section › Board › (extra…). The last crumb is the current
 * page and is not a link. Single-board sections skip the board level.
 */
export function forumTrail(section?: ForumSection, board?: ForumBoard, ...extra: Crumb[]): Crumb[] {
  const trail: Crumb[] = [{ href: "/forum", label: "Forum" }];
  if (section) {
    const single = section.boards.length === 1;
    trail.push({
      href: single ? `/forum/${section.slug}/${section.boards[0].slug}` : `/forum/${section.slug}`,
      label: section.name,
    });
    if (board && !single) trail.push({ href: `/forum/${section.slug}/${board.slug}`, label: board.name });
  }
  trail.push(...extra);
  const last = trail[trail.length - 1];
  trail[trail.length - 1] = { label: last.label };
  return trail;
}
