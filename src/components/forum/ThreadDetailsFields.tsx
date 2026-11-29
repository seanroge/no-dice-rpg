"use client";

import { inputClass, labelClass } from "@/components/ui/Modal";
import { CONTENT_WARNINGS, RATINGS, STORY_STATUSES } from "@/config/forum";
import type { ThreadDetails } from "@/lib/forum/localStore";

export type DetailsValue = Pick<ThreadDetails, "summary" | "rating" | "warnings" | "storyStatus" | "plannedChapters" | "coAuthorIds" | "series" | "inspiredBy" | "membersOnly">;

type Props = {
  value: DetailsValue;
  onChange: (v: DetailsValue) => void;
  idPrefix: string;
  /** Members who can be added as co-authors (everyone but the author). */
  people: { id: string; name: string }[];
  /** Co-authors can only be chosen by the thread's author or a moderator. */
  canSetCoAuthors?: boolean;
};

/**
 * The work-level details of a thread: summary, rating and warnings, story
 * status, co-authors, series, what inspired it, and who can read it.
 */
export default function ThreadDetailsFields({ value, onChange, idPrefix, people, canSetCoAuthors = true }: Props) {
  const set = (patch: Partial<DetailsValue>) => onChange({ ...value, ...patch });
  const id = (s: string) => `${idPrefix}-${s}`;
  const warnings = value.warnings ?? [];
  const co = value.coAuthorIds ?? [];

  return (
    <div className="space-y-5">
      <div>
        <label htmlFor={id("summary")} className={labelClass}>Summary</label>
        <textarea
          id={id("summary")}
          value={value.summary ?? ""}
          maxLength={2000}
          rows={4}
          onChange={(e) => set({ summary: e.target.value || undefined })}
          className="w-full border border-border bg-bg px-3 py-2 text-fg focus:border-accent focus:outline-none"
        />
        <p className="mt-1 text-xs text-muted">Shown in the thread list and at the top of the thread. Up to 2,000 characters.</p>
      </div>

      <div className="fill-row gap-5 [--item-min:14rem]">
        <div>
          <label htmlFor={id("rating")} className={labelClass}>Rating</label>
          <select id={id("rating")} value={value.rating ?? "not-rated"} onChange={(e) => set({ rating: e.target.value as DetailsValue["rating"] })} className={inputClass}>
            {RATINGS.map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}
          </select>
        </div>
        <fieldset className="min-w-0">
          <legend className={labelClass}>Content warnings</legend>
          <div className="flex flex-wrap gap-x-4 gap-y-2 pt-1">
            {CONTENT_WARNINGS.map((w) => (
              <label key={w.key} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={warnings.includes(w.key)}
                  onChange={(e) => set({ warnings: e.target.checked ? [...warnings, w.key] : warnings.filter((x) => x !== w.key) })}
                  className="h-4 w-4 accent-[var(--accent)]"
                />
                {w.label}
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <details className="group border border-border" open={!!(value.storyStatus || value.coAuthorIds?.length || value.series || value.inspiredBy || value.membersOnly)}>
        <summary className="cursor-pointer list-none px-4 py-2.5 text-sm text-muted hover:text-fg [&::-webkit-details-marker]:hidden">
          <span className="mr-2 inline-block text-accent transition-transform group-open:rotate-90">›</span>
          More details: story status, co-authors, series, inspiration, who can read it
        </summary>
        <div className="space-y-5 border-t border-border p-4">
          <div className="fill-row gap-5 [--item-min:12rem]">
            <div>
              <label htmlFor={id("status")} className={labelClass}>Story status</label>
              <select id={id("status")} value={value.storyStatus ?? ""} onChange={(e) => set({ storyStatus: (e.target.value || undefined) as DetailsValue["storyStatus"] })} className={inputClass}>
                <option value="">Not set</option>
                {STORY_STATUSES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor={id("chapters")} className={labelClass}>Planned chapters</label>
              <input
                id={id("chapters")}
                type="number"
                min={1}
                max={9999}
                value={value.plannedChapters ?? ""}
                onChange={(e) => set({ plannedChapters: e.target.value ? Math.max(1, Number(e.target.value)) : undefined })}
                className={inputClass}
              />
              <p className="mt-1 text-xs text-muted">Shown as chapters posted out of this number. Blank shows it as unknown.</p>
            </div>
          </div>

          {canSetCoAuthors && (
            <div>
              <label htmlFor={id("co")} className={labelClass}>Co-authors</label>
              <div className="flex flex-wrap items-center gap-2">
                {co.map((uid) => (
                  <button
                    key={uid}
                    type="button"
                    onClick={() => set({ coAuthorIds: co.filter((x) => x !== uid) })}
                    className="rounded-full bg-accent px-3 py-1 text-sm text-accent-fg"
                    aria-label={`Remove co-author ${people.find((p) => p.id === uid)?.name ?? uid}`}
                  >
                    {people.find((p) => p.id === uid)?.name ?? "unknown"} ✕
                  </button>
                ))}
                <select
                  id={id("co")}
                  value=""
                  onChange={(e) => e.target.value && set({ coAuthorIds: [...co, e.target.value] })}
                  className={`${inputClass} w-auto`}
                >
                  <option value="">Add a member…</option>
                  {people.filter((p) => !co.includes(p.id)).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <p className="mt-1 text-xs text-muted">Co-authors share the thread tools: polls, threadmarks and these details. Their posts count as the author&apos;s.</p>
            </div>
          )}

          <div className="fill-row gap-5 [--item-min:12rem]">
            <div className="[flex-grow:3]">
              <label htmlFor={id("series")} className={labelClass}>Series</label>
              <input
                id={id("series")}
                value={value.series?.name ?? ""}
                maxLength={120}
                onChange={(e) => set({ series: e.target.value ? { ...value.series, name: e.target.value } : undefined })}
                className={inputClass}
              />
              <p className="mt-1 text-xs text-muted">Threads you give the same series name are linked together, in part order.</p>
            </div>
            <div>
              <label htmlFor={id("part")} className={labelClass}>Part</label>
              <input
                id={id("part")}
                type="number"
                min={1}
                disabled={!value.series}
                value={value.series?.part ?? ""}
                onChange={(e) => value.series && set({ series: { ...value.series, part: e.target.value ? Number(e.target.value) : undefined } })}
                className={inputClass}
              />
            </div>
          </div>

          <div className="fill-row gap-5 [--item-min:12rem]">
            <div>
              <label htmlFor={id("rel")} className={labelClass}>This thread is</label>
              <select
                id={id("rel")}
                value={value.inspiredBy?.relation ?? ""}
                onChange={(e) =>
                  set({ inspiredBy: e.target.value ? { url: value.inspiredBy?.url ?? "", title: value.inspiredBy?.title, relation: e.target.value as "inspired" } : undefined })
                }
                className={inputClass}
              >
                <option value="">Original</option>
                <option value="inspired">Inspired by another work</option>
                <option value="remix">A remix or continuation</option>
                <option value="translation">A translation</option>
              </select>
            </div>
            {value.inspiredBy && (
              <>
                <div className="[flex-grow:2]">
                  <label htmlFor={id("src-title")} className={labelClass}>Original work&apos;s title</label>
                  <input id={id("src-title")} value={value.inspiredBy.title ?? ""} maxLength={200} onChange={(e) => set({ inspiredBy: { ...value.inspiredBy!, title: e.target.value || undefined } })} className={inputClass} />
                </div>
                <div className="[flex-grow:2]">
                  <label htmlFor={id("src-url")} className={labelClass}>Link to it</label>
                  <input id={id("src-url")} value={value.inspiredBy.url} maxLength={500} onChange={(e) => set({ inspiredBy: { ...value.inspiredBy!, url: e.target.value } })} className={inputClass} />
                </div>
              </>
            )}
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={!!value.membersOnly} onChange={(e) => set({ membersOnly: e.target.checked || undefined })} className="h-4 w-4 accent-[var(--accent)]" />
            Only signed-in members can read this thread
          </label>
        </div>
      </details>
    </div>
  );
}

export function detailsError(v: DetailsValue): string | null {
  if (v.inspiredBy && !/^(https?:\/\/|\/)/i.test(v.inspiredBy.url.trim())) return "Give a full link (starting with https://) to the work this one is based on.";
  return null;
}
