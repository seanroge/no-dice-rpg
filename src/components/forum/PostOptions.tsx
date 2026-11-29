"use client";

import { useState } from "react";
import { labelClass } from "@/components/ui/Modal";
import type { MentionUser } from "./editor/mention";
import Editor from "./Editor";

export type PostOptionValues = { summary?: string; noteTop?: string; noteBottom?: string; publishAt?: string };

type Props = {
  value: PostOptionValues;
  onChange: (v: PostOptionValues) => void;
  idPrefix: string;
  /** Offer "publish later" (not for edits or a thread's first post). */
  allowSchedule?: boolean;
  /** Keeps the notes as drafts in this browser too. */
  draftKey?: string;
  mentionUsers?: MentionUser[];
};

/** ISO (UTC) → the local "YYYY-MM-DDTHH:mm" a datetime-local input expects. */
function toLocalInput(iso: string) {
  const d = new Date(iso);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

/**
 * Optional extras for any post: a short summary, author's notes shown in
 * boxes above and below the post, and scheduled publishing.
 */
export default function PostOptions({ value, onChange, idPrefix, allowSchedule, draftKey, mentionUsers }: Props) {
  const [open, setOpen] = useState({
    summary: value.summary !== undefined,
    noteTop: value.noteTop !== undefined,
    noteBottom: value.noteBottom !== undefined,
    schedule: !!value.publishAt,
  });
  const set = (patch: Partial<PostOptionValues>) => onChange({ ...value, ...patch });

  const chip = (key: keyof typeof open, label: string, clear: Partial<PostOptionValues>) => (
    <button
      type="button"
      aria-pressed={open[key]}
      onClick={() => {
        const on = !open[key];
        setOpen({ ...open, [key]: on });
        if (!on) set(clear);
      }}
      className={`rounded-full border px-3 py-1 text-sm transition ${open[key] ? "border-accent bg-accent/15 text-accent" : "border-border text-muted hover:border-accent hover:text-fg"}`}
    >
      {open[key] ? "✓ " : "+ "}
      {label}
    </button>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 font-caps text-xs tracking-[0.12em] text-muted">post options</span>
        {chip("summary", "Summary", { summary: undefined })}
        {chip("noteTop", "Author's note above", { noteTop: undefined })}
        {chip("noteBottom", "Author's note below", { noteBottom: undefined })}
        {allowSchedule && chip("schedule", "Publish later", { publishAt: undefined })}
      </div>

      {open.summary && (
        <div>
          <label htmlFor={`${idPrefix}-summary`} className={labelClass}>Summary</label>
          <textarea
            id={`${idPrefix}-summary`}
            value={value.summary ?? ""}
            maxLength={1000}
            rows={3}
            onChange={(e) => set({ summary: e.target.value })}
            className="w-full border border-border bg-bg px-3 py-2 text-fg focus:border-accent focus:outline-none"
          />
          <p className="mt-1 text-xs text-muted">Shown above the post and in the threadmark index. Up to 1,000 characters.</p>
        </div>
      )}

      {open.noteTop && (
        <div>
          <p className={labelClass}>Author&apos;s note above the post</p>
          <Editor
            id={`${idPrefix}-note-top`}
            label="Author's note above the post"
            draftKey={draftKey && `${draftKey}.top`}
            initialHtml={value.noteTop}
            onChange={(html) => set({ noteTop: html })}
            minHeight="6rem"
            mentionUsers={mentionUsers}
          />
        </div>
      )}

      {open.noteBottom && (
        <div>
          <p className={labelClass}>Author&apos;s note below the post</p>
          <Editor
            id={`${idPrefix}-note-bottom`}
            label="Author's note below the post"
            draftKey={draftKey && `${draftKey}.bottom`}
            initialHtml={value.noteBottom}
            onChange={(html) => set({ noteBottom: html })}
            minHeight="6rem"
            mentionUsers={mentionUsers}
          />
        </div>
      )}

      {allowSchedule && open.schedule && (
        <div className="flex flex-wrap items-center gap-3">
          <label htmlFor={`${idPrefix}-publish`} className="text-sm text-muted">Publish at</label>
          <input
            id={`${idPrefix}-publish`}
            type="datetime-local"
            value={value.publishAt ? toLocalInput(value.publishAt) : ""}
            onChange={(e) => set({ publishAt: e.target.value ? new Date(e.target.value).toISOString() : undefined })}
            className="border border-border bg-bg px-2 py-1 text-fg [color-scheme:inherit]"
          />
          <span className="text-xs text-muted">Until then only you (and moderators) can see it; it then appears in the thread at that time.</span>
        </div>
      )}
    </div>
  );
}

/** Problems with the options that should stop a post. */
export function postOptionsError(v: PostOptionValues): string | null {
  if (v.publishAt && Date.parse(v.publishAt) <= Date.now()) return "The publish time must be in the future.";
  return null;
}
