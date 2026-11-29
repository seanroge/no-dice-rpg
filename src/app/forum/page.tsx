import type { Metadata } from "next";
import AuthGatedButton, { newThreadBtn } from "@/components/forum/AuthGatedButton";
import { PageTitle } from "@/components/Ornament";
import { ForumDivider, ForumList } from "@/components/forum/ForumBits";
import ForumDiscover from "@/components/forum/ForumDiscover";
import RandomThreadButton from "@/components/forum/RandomThreadButton";
import { boardLabels, getSectionStats, listAllThreads, listSections, sectionHref } from "@/lib/forum/data";

export const metadata: Metadata = {
  title: "Forum · no-dice-rpg",
  description: "Find a game, browse player-made material, and talk about no-dice-rpg.",
};

/** Forum home: the sections, then lists of standout threads from across the forum. */
export default async function ForumIndex() {
  const [sections, threads, labels] = await Promise.all([listSections(), listAllThreads(), boardLabels()]);
  const items = await Promise.all(
    sections.map(async (s) => ({
      href: sectionHref(s),
      title: s.name,
      icon: s.id,
      description: s.description,
      stats: await getSectionStats(s),
      boards: s.boards.map((b) => ({ href: `/forum/${s.slug}/${b.slug}`, name: b.name })),
    })),
  );

  return (
    <>
      <PageTitle compact title="Forum">
        <p>Find a table, talk about the game, browse what other players have made, and show off what you have made.</p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <RandomThreadButton threads={threads} />
          <AuthGatedButton href="/forum/new" reason="to start a thread" className={newThreadBtn}>new thread</AuthGatedButton>
        </div>
      </PageTitle>
      <section className="page-wrap pb-14">
        <ForumList items={items} />
        <ForumDivider title="Across the Forum" />
        <ForumDiscover threads={threads} boardNames={labels} />
      </section>
    </>
  );
}
