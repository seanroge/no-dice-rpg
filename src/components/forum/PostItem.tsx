"use client";

import { marked } from "marked";
import { useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import Avatar from "@/components/auth/Avatar";
import { Panel } from "@/components/Ornament";
import Modal, { primaryBtn, secondaryBtn } from "@/components/ui/Modal";
import { isEmptyHtml, sanitizePostHtml } from "@/lib/forum/html";
import { deletePost, editPost, isMod, setPostMark, StorageFullError } from "@/lib/forum/localStore";
import type { ForumPost, ForumThread, ForumUser } from "@/lib/forum/types";
import Editor from "./Editor";
import type { MentionUser } from "./editor/mention";
import { formatWhen } from "./ForumBits";
import { MarkBanner, MarkDialog } from "./ModMarks";
import PostBody from "./PostBody";
import PostOptions, { type PostOptionValues } from "./PostOptions";

/** A post's body as editor HTML (older markdown posts are converted). */
export function postHtml(p: Pick<ForumPost, "body" | "format">): string {
  return p.format === "html" ? p.body : sanitizePostHtml(marked.parse(p.body, { async: false }) as string);
}

type Props = {
  post: ForumPost;
  number: number;
  thread: ForumThread;
  author?: Partial<ForumUser>;
  roleLabel?: string | null;
  /** OP or co-author badge. */
  badge?: "OP" | "co-author";
  markNav?: { prev?: string; next?: string };
  canMark: boolean;
  canEdit: boolean;
  onMark: () => void;
  onReply: () => void;
  onToggleQuote: () => void;
  quoted: boolean;
  nameOf: (id: string) => string;
  mentionUsers: MentionUser[];
  /** Reader mode hides the per-post toolbar. */
  reading?: boolean;
};

export default function PostItem(props: Props) {
  const { post: p, number, thread, author: a, roleLabel, badge, markNav, canMark, canEdit, reading } = props;
  const { user } = useAuth();
  const [editing, setEditing] = useState(false);
  const [showHistory, setHistory] = useState(false);
  const [copied, setCopied] = useState(false);
  const [marking, setMarking] = useState(false);
  const mod = isMod(user);
  const [now] = useState(Date.now);
  const scheduled = !!p.publishAt && Date.parse(p.publishAt) > now;
  const link = "hover:text-accent";

  function copyLink() {
    const url = `${location.origin}/forum/thread/${thread.id}#post-${p.id}`;
    void navigator.clipboard?.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
    window.history.replaceState(null, "", `#post-${p.id}`);
  }

  return (
    <li id={`post-${p.id}`} className="scroll-mt-28">
      <Panel className={`p-0 ${p.threadmark ? "border-accent/60" : ""} ${scheduled ? "border-dashed" : ""}`}>
        {p.threadmark && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-accent/40 bg-accent/10 px-6 py-2 text-sm">
            <span>
              <span className="mr-2 font-caps text-[0.7rem] tracking-[0.1em] text-accent">{p.threadmark.category}</span>
              <span className="font-semibold text-fg">{p.threadmark.title}</span>
            </span>
            <span className="flex gap-4">
              {markNav?.prev && <a href={`#post-${markNav.prev}`} className="text-accent hover:underline">‹ Prev</a>}
              {markNav?.next && <a href={`#post-${markNav.next}`} className="text-accent hover:underline">Next ›</a>}
            </span>
          </div>
        )}
        {scheduled && (
          <div className="border-b border-border bg-surface-2 px-6 py-2 text-sm text-muted">
            Scheduled: only you{user?.id !== p.authorId ? " (as a moderator)" : ""} can see this until {formatWhen(p.publishAt!)}.
          </div>
        )}
        {p.modMark && !p.deleted && (
          <div className="border-b border-border px-6 pt-4">
            <MarkBanner
              mark={p.modMark}
              what="post"
              boardName={() => undefined}
              nameOf={props.nameOf}
              canClear={canEdit}
              clearLabel={mod ? "Remove mark" : "I've fixed it"}
              onClear={() => user && setPostMark(thread, p, null, user)}
              onEdit={mod ? () => setMarking(true) : undefined}
            />
            <div className="h-4" />
          </div>
        )}
        <div className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
            <div className="flex items-center gap-3">
              <Avatar name={a?.displayName} url={a?.avatarUrl} color={a?.avatarColor} size={36} />
              <p className="font-semibold text-fg">
                {a?.displayName ?? "unknown"}
                {badge && <span className="ml-2 rounded-sm bg-accent/15 px-1.5 py-0.5 font-caps text-[0.65rem] tracking-[0.1em] text-accent">{badge}</span>}
                {roleLabel && <span className="ml-2 font-caps text-[0.7rem] tracking-[0.12em] text-muted">{roleLabel}</span>}
              </p>
            </div>
            <div className="flex items-center gap-3 text-sm text-muted">
              <span>{formatWhen(p.createdAt)}</span>
              <button type="button" onClick={copyLink} className={link} title="Copy a link to this post">
                {copied ? "link copied" : `#${number}`}
              </button>
            </div>
          </div>

          {p.deleted ? (
            <p className="mt-4">
              <em className="text-muted">This post was removed{p.editedBy ? ` by ${props.nameOf(p.editedBy)}` : ""}.</em>
            </p>
          ) : editing ? (
            <EditForm thread={thread} post={p} mentionUsers={props.mentionUsers} onDone={() => setEditing(false)} />
          ) : (
            <div className="post-text mt-4 space-y-4 text-fg/90">
              {p.summary && (
                <div className="post-note">
                  <div className="post-note-label">Summary</div>
                  <p className="whitespace-pre-line">{p.summary}</p>
                </div>
              )}
              {p.noteTop && (
                <div className="post-note">
                  <div className="post-note-label">Author&apos;s note</div>
                  <PostBody body={p.noteTop} format="html" idPrefix={`${p.id}-nt`} />
                </div>
              )}
              <PostBody body={p.body} format={p.format} idPrefix={p.id} />
              {p.noteBottom && (
                <div className="post-note">
                  <div className="post-note-label">Author&apos;s note</div>
                  <PostBody body={p.noteBottom} format="html" idPrefix={`${p.id}-nb`} />
                </div>
              )}
            </div>
          )}

          {!editing && !reading && (
            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border pt-3 text-sm text-muted">
              {p.editedAt && !p.deleted && (
                <button type="button" onClick={() => setHistory(true)} className={link} title="See earlier versions">
                  Edited {formatWhen(p.editedAt)}
                  {p.editedBy && p.editedBy !== p.authorId ? ` by ${props.nameOf(p.editedBy)}` : ""}
                </button>
              )}
              <span className="ml-auto flex flex-wrap gap-x-4 gap-y-2">
                {!p.deleted && (
                  <>
                    <button type="button" onClick={props.onReply} className={link} title="Start a reply that quotes this post">Quote reply</button>
                    <button type="button" onClick={props.onToggleQuote} aria-pressed={props.quoted} className={props.quoted ? "text-accent" : link} title="Collect several posts to quote in one reply">
                      {props.quoted ? "✓ Quoted" : "+ Quote"}
                    </button>
                  </>
                )}
                {canMark && !p.deleted && (
                  <button type="button" onClick={props.onMark} className="text-accent hover:underline">
                    {p.threadmark ? "Edit threadmark" : "Threadmark"}
                  </button>
                )}
                {mod && !p.deleted && !p.modMark && (
                  <button type="button" onClick={() => setMarking(true)} className="hover:text-rubric" title="Mark as a duplicate or in the wrong place">Mark</button>
                )}
                {canEdit && !p.deleted && (
                  <>
                    <button type="button" onClick={() => setEditing(true)} className={link}>Edit</button>
                    <button
                      type="button"
                      onClick={() => user && confirm("Remove this post? It will show as removed in the thread.") && deletePost(thread, p, user)}
                      className="hover:text-rubric"
                    >
                      Delete
                    </button>
                  </>
                )}
              </span>
            </div>
          )}
        </div>
      </Panel>
      {showHistory && <HistoryDialog post={p} nameOf={props.nameOf} onClose={() => setHistory(false)} />}
      {marking && user && (
        <MarkDialog what="post" current={p.modMark} onSave={(m) => setPostMark(thread, p, m, user)} onClose={() => setMarking(false)} />
      )}
    </li>
  );
}

function EditForm({ thread, post, mentionUsers, onDone }: { thread: ForumThread; post: ForumPost; mentionUsers: MentionUser[]; onDone: () => void }) {
  const { user } = useAuth();
  const [html, setHtml] = useState(() => postHtml(post));
  const [options, setOptions] = useState<PostOptionValues>({ summary: post.summary, noteTop: post.noteTop, noteBottom: post.noteBottom });
  const [error, setError] = useState<string | null>(null);

  function save() {
    if (!user) return;
    const body = sanitizePostHtml(html);
    if (isEmptyHtml(body)) return setError("A post can't be empty. Use Delete to remove it.");
    const note = (h?: string) => (h && !isEmptyHtml(h) ? sanitizePostHtml(h) : undefined);
    try {
      editPost(thread, post, { body, summary: options.summary?.trim() || undefined, noteTop: note(options.noteTop), noteBottom: note(options.noteBottom) }, user);
      onDone();
    } catch (e) {
      setError(e instanceof StorageFullError ? e.message : "Couldn't save the edit.");
    }
  }

  return (
    <div className="mt-4 space-y-4">
      <Editor id={`edit-${post.id}`} label="Edit post" initialHtml={postHtml(post)} onChange={setHtml} minHeight="12rem" mentionUsers={mentionUsers} />
      <PostOptions value={options} onChange={setOptions} idPrefix={`edit-${post.id}`} mentionUsers={mentionUsers} />
      {error && <p role="alert" className="text-sm text-rubric">{error}</p>}
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={save} className={`${primaryBtn} w-auto`}>save edit</button>
        <button type="button" onClick={onDone} className={secondaryBtn}>cancel</button>
      </div>
      <p className="text-xs text-muted">The earlier version is kept in the post&apos;s edit history.</p>
    </div>
  );
}

function HistoryDialog({ post, nameOf, onClose }: { post: ForumPost; nameOf: (id: string) => string; onClose: () => void }) {
  const versions = [
    { label: `Current version · ${formatWhen(post.editedAt ?? post.createdAt)}`, body: post.body },
    ...[...(post.revisions ?? [])].reverse().map((r, i, arr) => ({ label: `Version ${arr.length - i} · replaced ${formatWhen(r.at)} by ${nameOf(r.by)}`, body: r.body })),
  ];
  return (
    <Modal open onClose={onClose} labelledBy={`hist-${post.id}`} className="w-[min(96vw,60rem)]">
      <h2 id={`hist-${post.id}`} className="mb-4 font-display text-2xl">Edit history</h2>
      <ol className="space-y-5">
        {versions.map((v, i) => (
          <li key={i} className="border border-border">
            <p className="border-b border-border bg-surface-2 px-4 py-2 text-sm text-muted">{v.label}</p>
            <div className="max-h-[50vh] overflow-y-auto px-4 py-3">
              <PostBody body={v.body} format={/^\s*</.test(v.body) ? "html" : "markdown"} idPrefix={`h${i}-${post.id}`} />
            </div>
          </li>
        ))}
      </ol>
    </Modal>
  );
}
