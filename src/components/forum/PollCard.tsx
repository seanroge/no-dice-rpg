"use client";

import { useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { isPollClosed, setPollClosed, tallyPoll, vote, type LocalForumState } from "@/lib/forum/localStore";
import type { ForumPoll } from "@/lib/forum/types";
import { formatWhen } from "./ForumBits";

type Props = {
  poll: ForumPoll;
  store: LocalForumState;
  /** Thread tools: close/reopen. */
  canManage: boolean;
  /** Thread tools: delete (polls made in this browser). */
  onDelete?: () => void;
  /** Display names, for polls with public votes. */
  nameOf?: (id: string) => string;
};

export default function PollCard({ poll, store, canManage, onDelete, nameOf = () => "someone" }: Props) {
  const { user, requireAuth } = useAuth();
  const closed = isPollClosed(poll, store);
  const tally = tallyPoll(poll, store);
  const mine = user ? store.votes.find((v) => v.pollId === poll.id && v.userId === user.id) : undefined;

  const [picked, setPicked] = useState<string[]>([]);
  const [writeIn, setWriteIn] = useState("");
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const voting = !closed && (!mine || editing);
  const hidden = !!poll.hideResults && !closed;
  const votersFor = (pred: (v: (typeof store.votes)[number]) => boolean) =>
    poll.publicVotes && !hidden ? store.votes.filter((v) => v.pollId === poll.id && pred(v)).map((v) => nameOf(v.userId)) : [];
  const limit = poll.allowMultiple ? poll.maxChoices ?? poll.options.length : 1;

  function toggle(id: string) {
    setError(null);
    if (!poll.allowMultiple) return setPicked([id]);
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length < limit ? [...p, id] : p));
  }

  function submit(choice: { optionIds: string[]; writeIn?: string }) {
    if (!choice.optionIds.length && !choice.writeIn?.trim()) return setError("Choose an option or write an answer.");
    requireAuth((u) => {
      vote(poll.id, u, choice, poll);
      setEditing(false);
      setPicked([]);
      setWriteIn("");
      setError(null);
    }, "to vote");
  }

  function startEdit() {
    setPicked(mine?.optionIds ?? []);
    setWriteIn(mine?.writeIn ?? "");
    setEditing(true);
  }

  const pct = (n: number) => (tally.total ? Math.round((n / tally.total) * 100) : 0);
  const bar = (n: number, label: React.ReactNode, mineFlag: boolean, extra?: React.ReactNode, voters: string[] = []) => (
    <div className={`relative overflow-hidden border px-4 py-2.5 ${mineFlag ? "border-accent" : "border-border"}`}>
      <span className="absolute inset-y-0 left-0 bg-accent/15" style={{ width: hidden ? 0 : `${pct(n)}%` }} aria-hidden />
      <span className="relative flex items-center justify-between gap-4">
        <span className="min-w-0">
          {label}
          {mineFlag && <span className="ml-2 text-sm text-accent">(your vote)</span>}
        </span>
        <span className="flex shrink-0 items-center gap-3 text-sm text-muted">
          {extra}
          {hidden ? "hidden" : `${pct(n)}% · ${n}`}
        </span>
      </span>
      {voters.length > 0 && <span className="relative mt-1 block text-xs text-muted">{voters.join(", ")}</span>}
    </div>
  );

  return (
    <section className="border border-accent/50 bg-surface/80 p-5" aria-label={`Poll: ${poll.question}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-caps text-xs tracking-[0.12em] text-accent">
            {closed ? "poll closed" : "poll"} ·{" "}
            {poll.kind === "freeform"
              ? "freeform answers"
              : poll.allowMultiple
                ? `choose up to ${limit}`
                : "choose one"}
            {poll.kind === "choice" && poll.allowWriteIn ? " · write-ins allowed" : ""}
            {poll.publicVotes ? " · votes are public" : ""}
            {poll.allowChange === false ? " · votes are final" : ""}
            {hidden ? " · results shown when it closes" : ""}
          </p>
          <h3 className="mt-1 text-lg font-semibold">{poll.question}</h3>
        </div>
        {canManage && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setPollClosed(poll, !closed)}
              className="rounded-sm border border-border px-3 py-1.5 text-sm text-muted transition hover:border-accent hover:text-accent"
            >
              {closed ? "Reopen poll" : "Close poll"}
            </button>
            {onDelete && (
              <button
                type="button"
                onClick={() => confirm("Delete this poll and all its votes?") && onDelete()}
                className="rounded-sm border border-border px-3 py-1.5 text-sm text-muted transition hover:border-rubric hover:text-rubric"
              >
                Delete
              </button>
            )}
          </div>
        )}
      </div>

      {/* ── Multiple choice ── */}
      {poll.kind === "choice" && (
        <ul className="mt-4 space-y-2">
          {poll.options.map((o) => {
            const n = tally.options[o.id] ?? 0;
            const chosen = picked.includes(o.id);
            return (
              <li key={o.id}>
                {voting ? (
                  <label className={`flex cursor-pointer items-center gap-3 border px-4 py-2.5 transition ${chosen ? "border-accent bg-accent/10" : "border-border hover:border-accent"}`}>
                    <input
                      type={poll.allowMultiple ? "checkbox" : "radio"}
                      name={`poll-${poll.id}`}
                      checked={chosen}
                      onChange={() => toggle(o.id)}
                      className="h-4 w-4 accent-[var(--accent)]"
                    />
                    <span className="flex-1">{o.label}</span>
                    {!hidden && <span className="text-sm text-muted">{n}</span>}
                  </label>
                ) : (
                  bar(n, o.label, !!mine?.optionIds.includes(o.id), undefined, votersFor((v) => v.optionIds.includes(o.id)))
                )}
              </li>
            );
          })}
        </ul>
      )}

      {/* Write-in box (choice polls that allow it, and all freeform polls) */}
      {voting && (poll.kind === "freeform" || poll.allowWriteIn) && (
        <div className="mt-3">
          <input
            value={writeIn}
            onChange={(e) => (setWriteIn(e.target.value), setError(null))}
            maxLength={200}
            placeholder={poll.kind === "freeform" ? "Write your answer…" : "Or write in your own answer…"}
            aria-label="Write-in answer"
            className="w-full border border-border bg-bg px-3 py-2.5 text-fg placeholder:text-muted/60 focus:border-accent focus:outline-none"
          />
        </div>
      )}

      {/* Tallied write-ins */}
      {tally.writeIns.length > 0 && !hidden && (
        <div className="mt-4">
          {poll.kind === "choice" && <p className="mb-2 font-caps text-xs tracking-[0.1em] text-muted">written-in answers</p>}
          <ul className="space-y-2">
            {tally.writeIns.map((w) => {
              const isMine = mine?.writeIn?.toLowerCase() === w.label.toLowerCase();
              return (
                <li key={w.label}>
                  {bar(
                    w.count,
                    w.label,
                    isMine,
                    voting && poll.kind === "freeform" && !isMine ? (
                      <button type="button" onClick={() => setWriteIn(w.label)} className="text-accent hover:underline" title="Use this answer">
                        +1
                      </button>
                    ) : undefined,
                    votersFor((v) => v.writeIn?.toLowerCase().replace(/s+/g, " ") === w.label.toLowerCase().replace(/s+/g, " ")),
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {error && <p role="alert" className="mt-3 text-sm text-rubric">{error}</p>}

      <div className="mt-4 flex flex-wrap items-center gap-4 text-sm">
        {voting && (
          <button
            type="button"
            onClick={() => submit({ optionIds: picked, writeIn })}
            className="rounded-sm bg-accent px-4 py-2 font-caps tracking-[0.1em] text-accent-fg transition hover:bg-accent-strong"
          >
            {mine ? "update vote" : "vote"}
          </button>
        )}
        {editing && (
          <button type="button" onClick={() => setEditing(false)} className="text-muted hover:text-fg">
            Cancel
          </button>
        )}
        {!closed && mine && !editing && poll.allowChange === false && <span className="text-muted">Your vote is in. Votes in this poll can&apos;t be changed.</span>}
        {!closed && mine && !editing && poll.allowChange !== false && (
          <>
            <button type="button" onClick={startEdit} className="text-accent hover:underline">
              Change vote
            </button>
            <button type="button" onClick={() => user && vote(poll.id, user, { optionIds: [] })} className="text-muted hover:text-rubric">
              Retract vote
            </button>
          </>
        )}
        <span className="text-muted">
          {tally.total} {tally.total === 1 ? "voter" : "voters"}
          {poll.closesAt && ` · ${closed ? "closed" : "closes"} ${formatWhen(poll.closesAt)}`}
        </span>
      </div>
    </section>
  );
}
