"use client";

import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/AuthProvider";

type Props = {
  /** Where to go once signed in (e.g. the new-thread page). */
  href?: string;
  /** Or what to do once signed in. */
  onAuthed?: () => void;
  /** Completes "You need an account …", e.g. "to start a thread". */
  reason: string;
  className?: string;
  children: React.ReactNode;
};

/**
 * Looks and acts like a normal button. Anonymous visitors who click it get the
 * sign-in / create-account popup; once signed in, the action continues.
 */
export default function AuthGatedButton({ href, onAuthed, reason, className, children }: Props) {
  const { requireAuth } = useAuth();
  const router = useRouter();

  return (
    <button
      type="button"
      className={className}
      onClick={() =>
        requireAuth(() => {
          if (onAuthed) onAuthed();
          else if (href) router.push(href);
        }, reason)
      }
    >
      {children}
    </button>
  );
}

export const newThreadBtn =
  "rounded-sm bg-accent px-5 py-2.5 font-caps text-sm tracking-[0.12em] text-accent-fg shadow-[0_0_20px_-8px_var(--accent)] transition hover:bg-accent-strong";
