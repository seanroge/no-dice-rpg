/** Placeholder shown while a forum page streams in. */
export default function ForumSkeleton() {
  return (
    <section className="page-wrap animate-pulse pb-14 pt-16" aria-busy="true" aria-label="Loading">
      <div className="mb-8 h-3 w-40 bg-surface-2" />
      <div className="h-12 w-2/3 bg-surface-2" />
      <div className="mt-4 h-4 w-1/2 bg-surface-2" />
      <div className="mt-10 space-y-px border border-border">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-20 bg-surface/70" />
        ))}
      </div>
    </section>
  );
}
