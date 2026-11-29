import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Breadcrumbs, ForumDivider, ForumHeading, ForumList, forumTrail } from "@/components/forum/ForumBits";
import ForumDiscover from "@/components/forum/ForumDiscover";
import RandomThreadButton from "@/components/forum/RandomThreadButton";
import { boardLabels, getBoardStats, listAllThreads, listSections } from "@/lib/forum/data";

export async function generateStaticParams() {
  return (await listSections()).map((s) => ({ section: s.slug }));
}

export async function generateMetadata(props: PageProps<"/forum/[section]">): Promise<Metadata> {
  const { section: slug } = await props.params;
  const section = (await listSections()).find((s) => s.slug === slug);
  return { title: section ? `${section.name} · Forum · no-dice-rpg` : "Forum · no-dice-rpg" };
}

/** A section: its boards, then standout threads from this section. Single-board sections go straight to the board. */
export default async function SectionPage(props: PageProps<"/forum/[section]">) {
  const { section: slug } = await props.params;
  const section = (await listSections()).find((s) => s.slug === slug);
  if (!section) notFound();
  if (section.boards.length === 1) redirect(`/forum/${section.slug}/${section.boards[0].slug}`);

  const boardIds = section.boards.map((b) => b.id);
  const [all, labels] = await Promise.all([listAllThreads(), boardLabels()]);
  const threads = all.filter((t) => boardIds.includes(t.boardId));
  const names = Object.fromEntries(boardIds.map((id) => [id, labels[id]]));
  const items = await Promise.all(
    section.boards.map(async (b) => ({
      href: `/forum/${section.slug}/${b.slug}`,
      title: b.name,
      icon: b.id,
      description: b.description,
      stats: await getBoardStats(b.id),
    })),
  );

  return (
    <section className="page-wrap pb-14 pt-10">
      <Breadcrumbs trail={forumTrail(section)} />
      <ForumHeading icon={section.id} title={section.name} description={section.description} action={<RandomThreadButton threads={threads} boardIds={boardIds} />} />
      <ForumList items={items} />

      <ForumDivider title={`Across ${section.name}`} />
      <ForumDiscover threads={threads} boardNames={names} />
    </section>
  );
}
