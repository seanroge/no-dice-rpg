"use client";

import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import { Shuffle } from "lucide-react";
import { useForumStore } from "./useForumStore";

type Pickable = { id: string; boardId: string; membersOnly?: boolean };

/** Opens a random thread from the given list (plus threads made in this browser), optionally limited to some boards. */
export default function RandomThreadButton({ threads, boardIds, label = "random thread" }: { threads: Pickable[]; boardIds?: string[]; label?: string }) {
  const router = useRouter();
  const store = useForumStore();
  const { user } = useAuth();

  function go() {
    const pool = [...threads, ...store.threads].filter(
      (t) => (!boardIds || boardIds.includes(t.boardId)) && (!t.membersOnly || user),
    );
    if (!pool.length) return;
    router.push(`/forum/thread/${pool[Math.floor(Math.random() * pool.length)].id}`);
  }

  return (
    <button
      type="button"
      onClick={go}
      className="inline-flex items-center gap-2 rounded-sm border border-border px-5 py-2.5 font-caps text-sm tracking-[0.12em] text-fg transition hover:border-accent hover:text-accent"
    >
      <Shuffle className="h-4 w-4" aria-hidden />
      {label}
    </button>
  );
}
