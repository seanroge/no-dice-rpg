"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState, useSyncExternalStore } from "react";
import * as session from "@/lib/auth/mockSession";
import type { SessionUser } from "@/lib/auth/mockSession";
import AuthDialog, { type AuthMode } from "./AuthDialog";
import ProfileDialog from "./ProfileDialog";

type AuthContextValue = {
  user: SessionUser | null;
  /** Open the sign-in / create-account popup. */
  openAuth: (mode?: AuthMode, reason?: string) => void;
  openProfile: () => void;
  /**
   * Run `action` if signed in; otherwise open the auth popup (with `reason`)
   * and run `action` right after they sign in or create an account.
   */
  requireAuth: (action: (user: SessionUser) => void, reason?: string) => void;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}

export default function AuthProvider({ children }: { children: React.ReactNode }) {
  const user = useSyncExternalStore(session.subscribe, session.getSnapshot, session.getServerSnapshot);

  const [authState, setAuthState] = useState<{ open: boolean; mode: AuthMode; reason?: string }>({
    open: false,
    mode: "signin",
  });
  const [profileOpen, setProfileOpen] = useState(false);
  const pending = useRef<((user: SessionUser) => void) | null>(null);

  const openAuth = useCallback((mode: AuthMode = "signin", reason?: string) => {
    setAuthState({ open: true, mode, reason });
  }, []);

  const requireAuth = useCallback(
    (action: (user: SessionUser) => void, reason?: string) => {
      const current = session.getSnapshot();
      if (current) return action(current);
      pending.current = action;
      openAuth("signin", reason);
    },
    [openAuth],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      openAuth,
      openProfile: () => setProfileOpen(true),
      requireAuth,
      signOut: session.signOut,
    }),
    [user, openAuth, requireAuth],
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
      <AuthDialog
        open={authState.open}
        mode={authState.mode}
        reason={authState.reason}
        onModeChange={(mode) => setAuthState((s) => ({ ...s, mode }))}
        onClose={() => {
          pending.current = null;
          setAuthState((s) => ({ ...s, open: false }));
        }}
        onSuccess={() => {
          setAuthState((s) => ({ ...s, open: false }));
          const action = pending.current;
          pending.current = null;
          const signedIn = session.getSnapshot();
          if (action && signedIn) action(signedIn);
        }}
      />
      {user && <ProfileDialog open={profileOpen} user={user} onClose={() => setProfileOpen(false)} />}
    </AuthContext.Provider>
  );
}
