"use client";

import { useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { canRateThread, myRating, rateThread, StorageFullError } from "@/lib/forum/localStore";
import type { ForumThread } from "@/lib/forum/types";
import { useForumStore } from "./useForumStore";

export const starAverage = (t: Pick<ForumThread, "stars">) => (t.stars?.count ? t.stars.total / t.stars.count : undefined);

/** "★ 4.6 (19)" — or nothing when the thread has no ratings. */
export function StarSummary({ thread, className = "" }: { thread: Pick<ForumThread, "stars">; className?: string }) {
  const avg = starAverage(thread);
  if (avg === undefined) return null;
  return (
    <span className={className} title={`Rated ${avg.toFixed(2)} out of 5 by ${thread.stars!.count} ${thread.stars!.count === 1 ? "member" : "members"}`}>
      <span className="text-accent" aria-hidden>★</span> {avg.toFixed(1)}
      <span className="text-muted"> ({thread.stars!.count})</span>
    </span>
  );
}

/** The thread's average, plus five stars signed-in readers can click to rate it. */
export default function StarRating({ thread }: { thread: ForumThread }) {
  const { user, requireAuth } = useAuth();
  const store = useForumStore();
  const mine = myRating(store, thread.id, user?.id);
  const [hover, setHover] = useState(0);
  const [error, setError] = useState("");
  const writer = !!user && !canRateThread(user, thread);
  const shown = hover || mine || 0;

  function rate(n: number | null) {
    requireAuth((u) => {
      try {
        rateThread(thread, u, n);
        setError("");
      } catch (e) {
        setError(e instanceof StorageFullError ? e.message : "Couldn't save your rating.");
      }
    }, "to rate threads");
  }

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
      {thread.stars?.count ? <StarSummary thread={thread} className="text-fg" /> : <span className="text-muted">Not rated yet</span>}
      {!writer && (
        <span className="flex items-center gap-2">
          <span className="flex" role="group" aria-label="Your rating" onMouseLeave={() => setHover(0)}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => rate(n)}
                onMouseEnter={() => setHover(n)}
                onFocus={() => setHover(n)}
                onBlur={() => setHover(0)}
                aria-label={`Rate ${n} ${n === 1 ? "star" : "stars"}`}
                aria-pressed={mine === n}
                className={`px-0.5 text-lg leading-none transition ${n <= shown ? "text-accent" : "text-muted/50 hover:text-muted"}`}
              >
                ★
              </button>
            ))}
          </span>
          {mine ? (
            <button type="button" onClick={() => rate(null)} className="text-muted hover:text-fg">Remove my rating</button>
          ) : (
            <span className="text-muted">Rate this thread</span>
          )}
        </span>
      )}
      {error && <span role="alert" className="text-rubric">{error}</span>}
    </div>
  );
}
