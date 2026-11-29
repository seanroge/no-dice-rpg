/*
 * ⚠ DEVELOPMENT STAND-IN for real authentication.
 *
 * Stores a fake "session" and account profiles in localStorage so the
 * account UI can be built and tested before the backend exists. It does NOT
 * check or store passwords. Replace this module with Amplify Auth (Cognito):
 * the AuthProvider only talks to the functions exported here.
 */

export type SessionUser = {
  id: string;
  email: string;
  displayName: string;
  role: "member" | "quest-master" | "moderator" | "admin";
  avatarUrl?: string;   // data URL (mock) → S3 URL later
  avatarColor: string;
  bio?: string;
  joinedAt: string;
};

const SESSION_KEY = "ndr.mock.session.v1";
const ACCOUNTS_KEY = "ndr.mock.accounts.v1";

export const AVATAR_COLORS = ["#d4a24c", "#d0573f", "#5b8def", "#4caf7d", "#a970d6", "#e07bb0", "#4fb8c4", "#8a8f98"];

// ── external store (for useSyncExternalStore) ───────────────────────────

const listeners = new Set<() => void>();
let cache: { raw: string | null; user: SessionUser | null } | undefined;

function emit() {
  for (const l of listeners) l();
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => e.key === SESSION_KEY && listener();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function getSnapshot(): SessionUser | null {
  const raw = localStorage.getItem(SESSION_KEY);
  if (!cache || cache.raw !== raw) {
    let user: SessionUser | null = null;
    try {
      user = raw ? (JSON.parse(raw) as SessionUser) : null;
    } catch {}
    cache = { raw, user };
  }
  return cache.user;
}

/** On the server (and during hydration) everyone is anonymous. */
export function getServerSnapshot(): SessionUser | null {
  return null;
}

// ── helpers ─────────────────────────────────────────────────────────────

function readAccounts(): Record<string, SessionUser> {
  try {
    return JSON.parse(localStorage.getItem(ACCOUNTS_KEY) ?? "{}");
  } catch {
    return {};
  }
}

function writeAccounts(a: Record<string, SessionUser>) {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(a));
}

function setSession(user: SessionUser | null) {
  if (user) localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  else localStorage.removeItem(SESSION_KEY);
  emit();
}

const normEmail = (e: string) => e.trim().toLowerCase();
const isEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

export class AuthError extends Error {}

// ── API (mirrors what the Cognito-backed version will expose) ───────────

export async function signUp(input: { displayName: string; email: string; password: string }): Promise<SessionUser> {
  const email = normEmail(input.email);
  const displayName = input.displayName.trim();
  if (displayName.length < 2 || displayName.length > 32) throw new AuthError("Display name must be 2–32 characters.");
  if (!isEmail(email)) throw new AuthError("Enter a valid email address.");
  if (input.password.length < 8) throw new AuthError("Password must be at least 8 characters.");

  const accounts = readAccounts();
  if (accounts[email]) throw new AuthError("An account with that email already exists. Sign in instead.");

  const user: SessionUser = {
    id: crypto.randomUUID(),
    email,
    displayName,
    role: "member",
    avatarColor: AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)],
    joinedAt: new Date().toISOString(),
  };
  accounts[email] = user;
  writeAccounts(accounts);
  setSession(user);
  return user;
}

export async function signIn(input: { email: string; password: string }): Promise<SessionUser> {
  const email = normEmail(input.email);
  if (!isEmail(email)) throw new AuthError("Enter a valid email address.");
  if (!input.password) throw new AuthError("Enter your password.");
  const user = readAccounts()[email];
  if (!user) throw new AuthError("No account found for that email. Create one instead.");
  setSession(user);
  return user;
}

export async function signOut(): Promise<void> {
  setSession(null);
}

export async function updateProfile(
  current: SessionUser,
  patch: Partial<Pick<SessionUser, "displayName" | "avatarUrl" | "avatarColor" | "bio">>,
): Promise<SessionUser> {
  if (patch.displayName !== undefined) {
    const n = patch.displayName.trim();
    if (n.length < 2 || n.length > 32) throw new AuthError("Display name must be 2–32 characters.");
    patch.displayName = n;
  }
  if (patch.bio !== undefined && patch.bio.length > 300) throw new AuthError("Bio must be 300 characters or fewer.");

  const user = { ...current, ...patch };
  const accounts = readAccounts();
  accounts[user.email] = user;
  writeAccounts(accounts);
  setSession(user);
  return user;
}

/** Every account created in this browser (stand-in for a member directory). */
export function listAccounts(): Pick<SessionUser, "id" | "displayName">[] {
  return Object.values(readAccounts()).map((u) => ({ id: u.id, displayName: u.displayName }));
}
