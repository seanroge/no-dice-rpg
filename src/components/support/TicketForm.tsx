"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { inputClass, labelClass, primaryBtn } from "@/components/ui/Modal";
import { createTicket, getServerTickets, getTickets, subscribeTickets, TICKET_TYPES, type Ticket } from "@/lib/support/tickets";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function TicketForm() {
  const { user, openAuth } = useAuth();
  const all = useSyncExternalStore(subscribeTickets, getTickets, getServerTickets);
  const mine = user ? all.filter((t) => t.userId === user.id) : [];

  const [type, setType] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [link, setLink] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState<Ticket | null>(null);
  const typeInfo = TICKET_TYPES.find((t) => t.key === type);
  const blocked = !!typeInfo?.needsAccount && !user;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const replyTo = user?.email ?? email.trim();
    const url = link.trim();
    if (!type) return setError("Choose what the ticket is about.");
    if (blocked) return setError("Sign in to open this type of ticket.");
    if (!subject.trim()) return setError("Give the ticket a subject.");
    if (!body.trim()) return setError("Describe what you need help with.");
    if (!EMAIL.test(replyTo)) return setError("Enter the email address we should reply to.");
    if (url && !/^https?:\/\//i.test(url) && !url.startsWith("/")) return setError("The link should be a full web address or a page on this site.");
    try {
      setSent(createTicket({ type, subject: subject.trim(), body: body.trim(), link: url || undefined, userId: user?.id, replyTo }));
    } catch {
      return setError("This browser couldn't save the ticket. Please email us instead.");
    }
    setError("");
    setType("");
    setSubject("");
    setBody("");
    setLink("");
    setEmail("");
  }

  return (
    <div className="space-y-8">
      {sent && (
        <div role="status" className="border border-accent/60 bg-accent/10 px-5 py-4">
          <p className="font-semibold text-fg">Ticket #{sent.id} opened.</p>
          <p className="mt-1 text-sm text-muted">We&apos;ll reply to {sent.replyTo}.</p>
        </div>
      )}

      <form onSubmit={submit} noValidate className="space-y-5 border border-border bg-surface/70 p-6">
        <div>
          <label htmlFor="t-type" className={labelClass}>What is it about?</label>
          <select id="t-type" value={type} onChange={(e) => setType(e.target.value)} className={inputClass}>
            <option value="">Choose a type</option>
            {TICKET_TYPES.map((t) => (
              <option key={t.key} value={t.key}>{t.label}</option>
            ))}
          </select>
          {typeInfo && <p className="mt-1.5 text-sm text-muted">{typeInfo.description}</p>}
          {blocked && (
            <div className="mt-3 border border-accent/50 bg-accent/5 px-4 py-3 text-sm">
              <p className="text-fg">
                Sign in to open this type of ticket, so it can be matched to your account and your name on the credits page.
                If you donated before you had an account, mention it in the ticket once signed in.
              </p>
              <button type="button" onClick={() => openAuth("signin", "to open a donations & credits ticket")} className="mt-2 text-accent hover:underline">
                Sign in
              </button>
            </div>
          )}
          {type === "appeal" && (
            <p className="mt-1.5 text-sm text-muted">
              The <Link href="/rules" className="text-accent underline underline-offset-2">site rules</Link> explain how penalties work.
            </p>
          )}
        </div>
        {!blocked && (<>
        <div>
          <label htmlFor="t-subject" className={labelClass}>Subject</label>
          <input id="t-subject" value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={120} className={inputClass} />
          <p className="mt-1.5 text-sm text-muted">A short line summing up the problem.</p>
        </div>
        <div>
          <label htmlFor="t-body" className={labelClass}>Details</label>
          <textarea id="t-body" value={body} onChange={(e) => setBody(e.target.value)} rows={7} maxLength={5000} className={inputClass} />
          <p className="mt-1.5 text-sm text-muted">Everything we need to understand it: what happened, where, and when.</p>
        </div>
        <div>
          <label htmlFor="t-link" className={labelClass}>Link (optional)</label>
          <input id="t-link" value={link} onChange={(e) => setLink(e.target.value)} className={inputClass} />
          <p className="mt-1.5 text-sm text-muted">The address of the post, thread, or page the ticket is about. Each post&apos;s number button copies its link.</p>
        </div>
        {user ? (
          <p className="text-sm text-muted">We&apos;ll reply to the email on your account.</p>
        ) : (
          <div>
            <label htmlFor="t-email" className={labelClass}>Your email</label>
            <input id="t-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" className={inputClass} />
            <p className="mt-1.5 text-sm text-muted">Where we should send our reply. Signing in first also lists your tickets on this page.</p>
          </div>
        )}
        </>)}
        {error && <p role="alert" className="text-sm text-rubric">{error}</p>}
        {!blocked && <button type="submit" className={`${primaryBtn} sm:w-auto`}>Open ticket</button>}
      </form>

      {mine.length > 0 && (
        <div>
          <h3 className="mb-3 font-display text-xl text-fg">Your tickets</h3>
          <ul className="divide-y divide-border border border-border bg-surface/70">
            {mine.map((t) => (
              <li key={t.id} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 px-5 py-3">
                <span className="tabular-nums text-muted">#{t.id}</span>
                <span className="min-w-0 flex-1 text-fg">{t.subject}</span>
                <span className="text-sm text-muted">{TICKET_TYPES.find((x) => x.key === t.type)?.label}</span>
                <span className="font-caps text-xs tracking-[0.12em] text-accent">{t.status}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
