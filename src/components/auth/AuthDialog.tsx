"use client";

import { useState } from "react";
import { AuthError, signIn, signUp } from "@/lib/auth/mockSession";
import Modal, { inputClass, labelClass, primaryBtn } from "@/components/ui/Modal";

export type AuthMode = "signin" | "signup";

type Props = {
  open: boolean;
  mode: AuthMode;
  reason?: string;
  onModeChange: (m: AuthMode) => void;
  onClose: () => void;
  onSuccess: () => void;
};

export default function AuthDialog({ open, mode, reason, onModeChange, onClose, onSuccess }: Props) {
  return (
    <Modal open={open} onClose={onClose} labelledBy="auth-title">
      {/* key resets the form state whenever the dialog opens or switches mode */}
      {open && <AuthForm key={mode} mode={mode} reason={reason} onModeChange={onModeChange} onSuccess={onSuccess} />}
    </Modal>
  );
}

function AuthForm({ mode, reason, onModeChange, onSuccess }: Omit<Props, "open" | "onClose">) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const signup = mode === "signup";

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email") ?? "");
    const password = String(f.get("password") ?? "");
    setError(null);
    setBusy(true);
    try {
      if (signup) {
        if (password !== String(f.get("confirm") ?? "")) throw new AuthError("Passwords don't match.");
        await signUp({ displayName: String(f.get("displayName") ?? ""), email, password });
      } else {
        await signIn({ email, password });
      }
      onSuccess();
    } catch (err) {
      setError(err instanceof AuthError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h2 id="auth-title" className="font-display text-2xl">
        {signup ? "Create an account" : "Sign in"}
      </h2>
      {reason && <p className="mt-2 text-muted">You need an account {reason}.</p>}

      {/* Tabs */}
      <div className="mt-6 grid grid-cols-2 border border-border" role="tablist">
        {(["signin", "signup"] as const).map((m) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            onClick={() => onModeChange(m)}
            className={`py-2 font-caps text-xs tracking-[0.12em] transition ${
              mode === m ? "bg-accent text-accent-fg" : "text-muted hover:text-fg"
            }`}
          >
            {m === "signin" ? "sign in" : "create account"}
          </button>
        ))}
      </div>

      <form onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
        {signup && (
          <div>
            <label htmlFor="displayName" className={labelClass}>Display name</label>
            <input id="displayName" name="displayName" required minLength={2} maxLength={32} autoComplete="nickname" className={inputClass} />
          </div>
        )}
        <div>
          <label htmlFor="email" className={labelClass}>Email</label>
          <input id="email" name="email" type="email" required autoComplete="email" className={inputClass} />
        </div>
        <div>
          <label htmlFor="password" className={labelClass}>Password</label>
          <input
            id="password"
            name="password"
            type="password"
            required
            minLength={signup ? 8 : undefined}
            autoComplete={signup ? "new-password" : "current-password"}
            className={inputClass}
          />
          {signup && <p className="mt-1 text-xs text-muted">At least 8 characters.</p>}
        </div>
        {signup && (
          <div>
            <label htmlFor="confirm" className={labelClass}>Confirm password</label>
            <input id="confirm" name="confirm" type="password" required autoComplete="new-password" className={inputClass} />
          </div>
        )}

        {error && (
          <p role="alert" className="border border-rubric/50 bg-rubric/10 px-3 py-2 text-sm text-rubric">
            {error}
          </p>
        )}

        <button type="submit" disabled={busy} className={primaryBtn}>
          {busy ? "…" : signup ? "create account" : "sign in"}
        </button>
      </form>

      <p className="mt-5 text-center text-sm text-muted">
        {signup ? "Already have an account? " : "New here? "}
        <button type="button" onClick={() => onModeChange(signup ? "signin" : "signup")} className="text-accent hover:underline">
          {signup ? "Sign in" : "Create an account"}
        </button>
      </p>
    </>
  );
}
