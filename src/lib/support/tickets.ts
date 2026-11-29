/*
 * Support tickets. LOCAL STAND-IN: tickets are kept in this browser only
 * until the backend exists; staff can't see them yet.
 */

/**
 * `needsAccount`: the ticket is about something tied to an account (like a
 * name on the credits page), so it can only be opened while signed in. Every
 * other type stays open to signed-out visitors, including banned members
 * appealing their ban and people locked out of a stolen account.
 */
export const TICKET_TYPES: { key: string; label: string; description: string; needsAccount?: boolean }[] = [
  { key: "report", label: "Report a rule break", description: "A post, thread, or member breaking the site rules. Include a link." },
  { key: "appeal", label: "Appeal a warning or ban", description: "Ask for a decision about your account to be reviewed. You don't need to be signed in." },
  { key: "account", label: "Account help", description: "Signing in, your profile, or deleting your account." },
  { key: "bug", label: "Something isn't working", description: "A problem with the site or the forum." },
  { key: "donation", label: "Donations & credits", description: "A donation, or how your name appears on the credits page.", needsAccount: true },
  { key: "other", label: "Something else", description: "Anything that doesn't fit above." },
];

export type Ticket = {
  id: string;
  type: string;
  subject: string;
  body: string;
  link?: string;
  userId?: string;
  replyTo: string;
  createdAt: string;
  status: "open" | "closed";
};

const KEY = "ndr.mock.tickets.v1";
const listeners = new Set<() => void>();
const EMPTY: Ticket[] = [];
let cache: { raw: string | null; list: Ticket[] } = { raw: null, list: EMPTY };

export function getTickets(): Ticket[] {
  const raw = localStorage.getItem(KEY);
  if (raw !== cache.raw) {
    let list: Ticket[] = EMPTY;
    try { list = raw ? JSON.parse(raw) : EMPTY; } catch { list = EMPTY; }
    cache = { raw, list };
  }
  return cache.list;
}
export const getServerTickets = () => EMPTY;

export function subscribeTickets(fn: () => void) {
  listeners.add(fn);
  const onStorage = (e: StorageEvent) => e.key === KEY && fn();
  window.addEventListener("storage", onStorage);
  return () => { listeners.delete(fn); window.removeEventListener("storage", onStorage); };
}

export function createTicket(t: Omit<Ticket, "id" | "createdAt" | "status">): Ticket {
  const list = getTickets();
  const ticket: Ticket = { ...t, id: String(1000 + list.length + 1), createdAt: new Date().toISOString(), status: "open" };
  localStorage.setItem(KEY, JSON.stringify([ticket, ...list]));
  for (const l of listeners) l();
  return ticket;
}
