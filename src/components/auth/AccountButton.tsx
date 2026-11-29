"use client";

import { useEffect, useRef, useState } from "react";
import { useAuth } from "./AuthProvider";
import Avatar from "./Avatar";

/** Top-right account control: shows who you are, or that you're anonymous. */
export default function AccountButton() {
  const { user, openAuth, openProfile, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !wrap.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const item = "block w-full px-4 py-2.5 text-left text-sm text-fg transition hover:bg-surface-2 hover:text-accent";

  return (
    <div ref={wrap} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex items-center gap-2.5 rounded-full border border-border py-1 pl-1 pr-3 transition hover:border-accent"
      >
        {user ? (
          <Avatar name={user.displayName} url={user.avatarUrl} color={user.avatarColor} size={30} />
        ) : (
          <Avatar anonymous size={30} />
        )}
        <span className="hidden text-left leading-tight sm:block">
          <span className="block max-w-[10rem] truncate text-sm text-fg">{user ? user.displayName : "Anonymous"}</span>
          <span className={`block text-[0.7rem] ${user ? "text-accent" : "text-muted"}`}>
            {user ? "Signed in" : "Logged out"}
          </span>
        </span>
      </button>

      {open && (
        <div role="menu" className="absolute right-0 top-full z-50 mt-2 w-60 border border-border bg-surface py-1 shadow-2xl">
          {user ? (
            <>
              <div className="border-b border-border px-4 py-3">
                <p className="truncate text-fg">{user.displayName}</p>
                <p className="truncate text-xs text-muted">{user.email}</p>
              </div>
              <button role="menuitem" type="button" className={item} onClick={() => (setOpen(false), openProfile())}>
                Edit profile
              </button>
              <button role="menuitem" type="button" className={item} onClick={() => (setOpen(false), signOut())}>
                Sign out
              </button>
            </>
          ) : (
            <>
              <p className="border-b border-border px-4 py-3 text-xs text-muted">
                You&apos;re browsing anonymously.
              </p>
              <button role="menuitem" type="button" className={item} onClick={() => (setOpen(false), openAuth("signin"))}>
                Sign in
              </button>
              <button role="menuitem" type="button" className={item} onClick={() => (setOpen(false), openAuth("signup"))}>
                Create account
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
