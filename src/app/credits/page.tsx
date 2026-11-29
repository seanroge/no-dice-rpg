import type { Metadata } from "next";
import Ornament, { PageTitle, Placeholder, SectionHeading } from "@/components/Ornament";
import { anonymous, backerLevel, backers, developers, formatMoney, sortSupporters, supporters } from "@/data/credits";

export const metadata: Metadata = {
  title: "Credits · no-dice-rpg",
  description: "The developers, Kickstarter backers, and supporters who made no-dice-rpg possible.",
};

export default function CreditsPage() {
  // Kickstarter: highest pledges first, split by how each name is shown.
  const sortedBackers = [...backers].sort((a, b) => b.pledged - a.pledged).map((b) => ({ ...b, level: backerLevel(b.pledged) }));
  const board = sortSupporters(supporters);

  return (
    <>
      <PageTitle title="Credits">
        <p>This game was made as a passion project and so here is the list of those who have contributed.</p>
      </PageTitle>

      <div className="page-wrap space-y-20 pb-28">
        {/* I. Developers — one per line, role underneath */}
        <section>
          <SectionHeading title="Developers" />
          <p className="-mt-2 mb-6 text-muted"><Placeholder className="mr-2" />Sample names and roles.</p>
          <ul className="divide-y divide-border border border-border bg-surface/70">
            {developers.map((d, i) => (
              <li key={i} className="px-6 py-5">
                <p className="font-display text-2xl text-fg">{d.name}</p>
                {d.role && <p className="mt-1 font-caps text-xs tracking-[0.18em] text-accent">{d.role}</p>}
              </li>
            ))}
          </ul>
        </section>

        <Ornament className="opacity-70" />

        {/* II. Kickstarter — bigger pledges get bold names and their own flavour text */}
        <section>
          <SectionHeading title="Kickstarter Backers" />
          <p className="-mt-2 mb-6 text-muted">
            <Placeholder className="mr-2" />
            Sample names. Everyone who backed the original campaign, highest pledges first.
          </p>
          <ul className="divide-y divide-border border border-border bg-surface/70">
            {sortedBackers.map((b, i) => (
              <li key={i} className={b.level.flavor ? "px-6 py-4" : "px-6 py-2.5"}>
                <p className={b.level.flavor ? "text-lg font-bold text-fg" : b.level.bold ? "font-bold text-fg" : "text-fg/85"}>{b.name}</p>
                {b.level.flavor && b.flavor && <p className="mt-1 italic text-muted">{b.flavor}</p>}
              </li>
            ))}
          </ul>
        </section>

        <Ornament className="opacity-70" />

        {/* III. Supporters — leaderboard of accounts, plus everyone anonymous */}
        <section>
          <SectionHeading title="Supporters" />
          <p className="-mt-2 mb-6 text-muted">
            <Placeholder className="mr-2" />
            Sample names and amounts. Every account that has donated toward the game&apos;s development, highest total first.
          </p>
          <div className="mb-6 flex flex-wrap items-center gap-x-6 gap-y-2 border border-dashed border-border bg-surface/50 px-6 py-5">
            <div className="min-w-0 flex-1 basis-[18rem]">
              <p className="font-display text-xl text-fg">Anonymous</p>
              <p className="mt-1 text-sm text-muted">Donations from people without an account, or made before the donor had one.</p>
            </div>
            <div className="sm:text-right">
              <p className="font-display text-2xl tabular-nums text-fg">{formatMoney(anonymous.total)}</p>
              <p className="text-sm text-muted">
                from {anonymous.donations} {anonymous.donations === 1 ? "donation" : "donations"}
              </p>
            </div>
          </div>
          <ol className="divide-y divide-border border border-border bg-surface/70">
            {board.map((s, i) => (
              <li key={i} className="flex items-center gap-4 px-6 py-3">
                <span className="min-w-0 flex-1 truncate text-fg">{s.name}</span>
                <span className="shrink-0 tabular-nums text-muted">{formatMoney(s.total)}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </>
  );
}

