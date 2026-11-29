"use client";

import { inputClass, labelClass } from "@/components/ui/Modal";
import type { PollDraft } from "@/lib/forum/types";

type Props = {
  value: PollDraft;
  onChange: (v: PollDraft) => void;
  idPrefix: string;
};

export const emptyPoll = (): PollDraft => ({
  question: "",
  kind: "choice",
  options: ["", ""],
  allowMultiple: false,
  allowWriteIn: false,
  allowChange: true,
  publicVotes: false,
  hideResults: false,
});

const MAX_OPTIONS = 20;

/** ISO (UTC) → the local "YYYY-MM-DDTHH:mm" a datetime-local input expects. */
function toLocalInput(iso: string) {
  const d = new Date(iso);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

/** Thread tool: build a poll (multiple choice, with optional write-ins, or fully freeform). */
export default function PollComposer({ value, onChange, idPrefix }: Props) {
  const set = (patch: Partial<PollDraft>) => onChange({ ...value, ...patch });
  const radio = "h-4 w-4 accent-[var(--accent)]";

  return (
    <div>
        <div className="space-y-4">
          <div>
            <label htmlFor={`${idPrefix}-q`} className={labelClass}>Question</label>
            <input
              id={`${idPrefix}-q`}
              value={value.question}
              maxLength={200}
              onChange={(e) => set({ question: e.target.value })}
              className={inputClass}
            />
          </div>

          <div className="flex flex-wrap gap-x-6 gap-y-2" role="radiogroup" aria-label="Poll type">
            {(
              [
                ["choice", "Multiple choice", "voters pick from your options"],
                ["freeform", "Freeform", "voters write their own answers"],
              ] as const
            ).map(([k, label, hint]) => (
              <label key={k} className="flex cursor-pointer items-center gap-2">
                <input type="radio" name={`${idPrefix}-kind`} checked={value.kind === k} onChange={() => set({ kind: k })} className={radio} />
                <span className="text-fg">{label}</span>
                <span className="text-sm text-muted">{hint}</span>
              </label>
            ))}
          </div>

          {value.kind === "choice" && (
            <>
              <div>
                <p className={labelClass}>Options</p>
                <ol className="space-y-2">
                  {value.options.map((o, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="grid w-6 place-items-center text-sm text-muted">{i + 1}.</span>
                      <input
                        value={o}
                        maxLength={140}
                        aria-label={`Option ${i + 1}`}
                        onChange={(e) => set({ options: value.options.map((x, j) => (j === i ? e.target.value : x)) })}
                        className={inputClass}
                      />
                      <button
                        type="button"
                        disabled={value.options.length <= 2}
                        onClick={() => set({ options: value.options.filter((_, j) => j !== i) })}
                        aria-label={`Remove option ${i + 1}`}
                        className="px-2 text-muted hover:text-rubric disabled:opacity-30"
                      >
                        ✕
                      </button>
                    </li>
                  ))}
                </ol>
                {value.options.length < MAX_OPTIONS && (
                  <button type="button" onClick={() => set({ options: [...value.options, ""] })} className="mt-2 text-sm text-accent hover:underline">
                    + Add option
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={value.allowMultiple}
                    onChange={(e) => set({ allowMultiple: e.target.checked, maxChoices: undefined })}
                    className={radio}
                  />
                  <span>Allow choosing more than one</span>
                </label>
                {value.allowMultiple && (
                  <label className="flex items-center gap-2 text-sm text-muted">
                    up to
                    <input
                      type="number"
                      min={2}
                      max={value.options.length}
                      value={value.maxChoices ?? ""}
                      placeholder="any"
                      onChange={(e) => set({ maxChoices: e.target.value ? Math.max(2, Number(e.target.value)) : undefined })}
                      className="w-20 border border-border bg-bg px-2 py-1 text-fg"
                    />
                    choices
                  </label>
                )}
                <label className="flex cursor-pointer items-center gap-2">
                  <input type="checkbox" checked={value.allowWriteIn} onChange={(e) => set({ allowWriteIn: e.target.checked })} className={radio} />
                  <span>Also allow a written-in answer</span>
                </label>
              </div>
            </>
          )}

          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <label className="flex cursor-pointer items-center gap-2">
              <input type="checkbox" checked={value.allowChange ?? true} onChange={(e) => set({ allowChange: e.target.checked })} className={radio} />
              <span>Voters can change their vote</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input type="checkbox" checked={!!value.publicVotes} onChange={(e) => set({ publicVotes: e.target.checked })} className={radio} />
              <span>Show who voted for what</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input type="checkbox" checked={!!value.hideResults} onChange={(e) => set({ hideResults: e.target.checked })} className={radio} />
              <span>Hide results until the poll closes</span>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label htmlFor={`${idPrefix}-close`} className="text-sm text-muted">
              Closes (optional)
            </label>
            <input
              id={`${idPrefix}-close`}
              type="datetime-local"
              value={value.closesAt ? toLocalInput(value.closesAt) : ""}
              onChange={(e) => set({ closesAt: e.target.value ? new Date(e.target.value).toISOString() : undefined })}
              className="border border-border bg-bg px-2 py-1 text-fg [color-scheme:inherit]"
            />
            <span className="text-xs text-muted">You can also close it by hand at any time.</span>
          </div>
        </div>
    </div>
  );
}

export function pollError(p: PollDraft): string | null {
  if (!p.question.trim()) return "Give the poll a question.";
  if (p.kind === "choice") {
    const opts = p.options.map((o) => o.trim()).filter(Boolean);
    if (opts.length < 2) return "A multiple-choice poll needs at least two options.";
    if (new Set(opts.map((o) => o.toLowerCase())).size !== opts.length) return "Poll options must be different.";
  }
  if (p.closesAt && Date.parse(p.closesAt) <= Date.now()) return "The closing time must be in the future.";
  return null;
}
