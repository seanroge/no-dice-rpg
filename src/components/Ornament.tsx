export default function Ornament({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center justify-center gap-4 text-accent ${className}`} aria-hidden>
      <span className="h-px w-16 bg-gradient-to-r from-transparent to-accent/70 sm:w-28" />
      <svg viewBox="0 0 40 16" className="h-4 w-10" fill="currentColor">
        <path d="M20 0 24 8 20 16 16 8Z" />
        <path d="M8 6.5 11 8 8 9.5 5 8Z M32 6.5 35 8 32 9.5 29 8Z" opacity=".6" />
      </svg>
      <span className="h-px w-16 bg-gradient-to-l from-transparent to-accent/70 sm:w-28" />
    </div>
  );
}

/** Page title block shared by every page. */
export function PageTitle({ kicker, title, children, compact = false }: { kicker?: string; title: string; children?: React.ReactNode; compact?: boolean }) {
  return (
    <section className={`relative page-wrap text-center ${compact ? "pb-7 pt-10 sm:pt-14" : "pb-12 pt-20 sm:pt-24"}`}>
      <div
        className="flicker pointer-events-none absolute left-1/2 top-6 -z-10 h-64 w-64 -translate-x-1/2 rounded-full blur-3xl"
        style={{ background: "var(--glow)" }}
        aria-hidden
      />
      {kicker && <p className="rise mb-4 font-caps text-sm tracking-[0.3em] text-rubric">{kicker}</p>}
      <h1 className="rise gilt font-display text-5xl leading-[1.05] sm:text-6xl xl:text-7xl" style={{ animationDelay: "0.12s" }}>
        {title}
      </h1>
      <Ornament className={`rise ${compact ? "mt-4" : "mt-7"}`} />
      {children && (
        <div className={`rise mx-auto max-w-4xl ${compact ? "mt-4" : "mt-7"} text-lg leading-relaxed text-muted xl:text-xl`} style={{ animationDelay: "0.3s" }}>
          {children}
        </div>
      )}
    </section>
  );
}

/** Section heading used inside pages. */
export function SectionHeading({ kicker, title }: { kicker?: string; title: string }) {
  return (
    <div className="mb-6">
      {kicker && <p className="font-caps text-xs tracking-[0.25em] text-rubric">{kicker}</p>}
      <h2 className="mt-1 font-display text-3xl text-fg">{title}</h2>
    </div>
  );
}

/** Bordered panel with corner flourishes. */
export function Panel({ className = "", children }: { className?: string; children: React.ReactNode }) {
  return (
    <div className={`relative border border-border bg-surface/80 p-7 ${className}`}>
      <span className="absolute left-2 top-2 h-3 w-3 border-l border-t border-accent/60" aria-hidden />
      <span className="absolute right-2 top-2 h-3 w-3 border-r border-t border-accent/60" aria-hidden />
      <span className="absolute bottom-2 left-2 h-3 w-3 border-b border-l border-accent/60" aria-hidden />
      <span className="absolute bottom-2 right-2 h-3 w-3 border-b border-r border-accent/60" aria-hidden />
      {children}
    </div>
  );
}

/** Visible marker for any text that is not final. Remove once real copy lands. */
export function Placeholder({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-block rounded-sm border border-dashed border-rubric/70 px-1.5 py-0.5 align-middle font-caps text-[0.65rem] tracking-[0.12em] text-rubric ${className}`}
    >
      placeholder
    </span>
  );
}
