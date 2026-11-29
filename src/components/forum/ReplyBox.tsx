"use client";

import type { Editor as TiptapEditor } from "@tiptap/react";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import Avatar from "@/components/auth/Avatar";
import { isEmptyHtml, sanitizePostHtml } from "@/lib/forum/html";
import { createPost, StorageFullError } from "@/lib/forum/localStore";
import type { ForumThread } from "@/lib/forum/types";
import { newThreadBtn } from "./AuthGatedButton";
import Editor, { clearDraft } from "./Editor";
import type { MentionUser } from "./editor/mention";
import PostOptions, { postOptionsError, type PostOptionValues } from "./PostOptions";

type Props = {
  thread: ForumThread;
  mentionUsers?: MentionUser[];
  /** Quote blocks (HTML) waiting to be put into the reply. */
  quotes?: string[];
  onQuotesUsed?: () => void;
};

/** Reply composer: the same writing tools for everyone, author or not. */
export default function ReplyBox({ thread, mentionUsers, quotes = [], onQuotesUsed }: Props) {
  const { user, requireAuth } = useAuth();
  const [open, setOpen] = useState(false);
  const [html, setHtml] = useState("");
  const [options, setOptions] = useState<PostOptionValues>({});
  const [error, setError] = useState<string | null>(null);
  const [editor, setEditor] = useState<TiptapEditor | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const draftKey = `reply.${thread.id}`;

  // Quotes from "Reply" / "Insert quotes": open the box and drop them in at the cursor.
  useEffect(() => {
    if (!quotes.length) return;
    if (!open) {
      requireAuth(() => setOpen(true), "to reply");
      return;
    }
    if (!editor) return;
    editor.chain().focus("end").insertContent(quotes.join("") + "<p></p>").run();
    onQuotesUsed?.();
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [quotes, open, editor, requireAuth, onQuotesUsed]);

  if (thread.locked || thread.status === "closed") {
    return <p className="text-sm text-muted">This thread is closed to new replies.</p>;
  }

  if (!open || !user) {
    return (
      <button type="button" className={newThreadBtn} onClick={() => requireAuth(() => setOpen(true), "to reply")}>
        reply
      </button>
    );
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    const body = sanitizePostHtml(html);
    const err = (isEmptyHtml(body) && "Write something first.") || postOptionsError(options);
    if (err) return setError(err);
    try {
      const id = createPost(
        thread,
        {
          body,
          summary: options.summary?.trim() || undefined,
          noteTop: options.noteTop && !isEmptyHtml(options.noteTop) ? sanitizePostHtml(options.noteTop) : undefined,
          noteBottom: options.noteBottom && !isEmptyHtml(options.noteBottom) ? sanitizePostHtml(options.noteBottom) : undefined,
          publishAt: options.publishAt,
        },
        user,
      );
      for (const k of [draftKey, `${draftKey}.top`, `${draftKey}.bottom`]) clearDraft(k);
      setHtml("");
      setOptions({});
      setError(null);
      setOpen(false);
      setEditor(null);
      requestAnimationFrame(() => document.getElementById(`post-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }));
    } catch (err) {
      setError(err instanceof StorageFullError ? err.message : "Couldn't post the reply.");
    }
  }

  return (
    <form ref={formRef} onSubmit={submit} className="space-y-4 border border-border bg-surface/80 p-5">
      <div className="flex items-center gap-3">
        <Avatar name={user.displayName} url={user.avatarUrl} color={user.avatarColor} size={32} />
        <span className="text-fg">{user.displayName}</span>
      </div>

      <Editor id="reply" label="Reply" draftKey={draftKey} onChange={(v) => (setHtml(v), setError(null))} onReady={setEditor} minHeight="14rem" mentionUsers={mentionUsers} />

      <PostOptions value={options} onChange={setOptions} idPrefix="reply" allowSchedule draftKey={draftKey} mentionUsers={mentionUsers} />

      {error && <p role="alert" className="text-sm text-rubric">{error}</p>}

      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" className={newThreadBtn}>
          {options.publishAt ? "schedule reply" : "post reply"}
        </button>
        <button type="button" onClick={() => (setOpen(false), setEditor(null))} className="text-sm text-muted hover:text-fg">
          Close (your draft is kept)
        </button>
      </div>
    </form>
  );
}
