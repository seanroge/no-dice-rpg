"use client";

import { useMemo } from "react";
import { listAccounts } from "@/lib/auth/mockSession";
import type { ForumUser } from "@/lib/forum/types";
import { useForumStore, useHydrated } from "./useForumStore";

/** Everyone the forum knows about: sample/server members, local authors, and accounts made in this browser. */
export function useMembers(serverUsers: Pick<ForumUser, "id" | "displayName">[] = []) {
  const store = useForumStore();
  const hydrated = useHydrated();
  return useMemo(() => {
    const map = new Map<string, string>();
    for (const u of serverUsers) map.set(u.id, u.displayName);
    for (const u of Object.values(store.users)) map.set(u.id, u.displayName);
    if (hydrated) for (const u of listAccounts()) map.set(u.id, u.displayName);
    return [...map].map(([id, name]) => ({ id, name, label: name })).sort((a, b) => a.name.localeCompare(b.name));
  }, [serverUsers, store.users, hydrated]);
}
