import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import AuthGatedButton, { newThreadBtn } from "@/components/forum/AuthGatedButton";
import { Breadcrumbs, ForumHeading, forumTrail } from "@/components/forum/ForumBits";
import RandomThreadButton from "@/components/forum/RandomThreadButton";
import ThreadBrowser, { ThreadBrowserStatic, type BrowserThread } from "@/components/forum/ThreadBrowser";
import { getBoard, getUser, listSections, listThreads } from "@/lib/forum/data";
import type { BoardKind } from "@/lib/forum/types";

/** Boards that people post new threads into directly. Full Games and Completed are filled by moving threads. */
const POSTABLE: BoardKind[] = ["open-games", "quests", "workshop", "discussion"];

export async function generateStaticParams() {
  const sections = await listSections();
  return sections.flatMap((s) => s.boards.map((b) => ({ section: s.slug, board: b.slug })));
}

export async function generateMetadata(props: PageProps<"/forum/[section]/[board]">): Promise<Metadata> {
  const { section, board } = await props.params;
  const found = await getBoard(section, board);
  return { title: found ? `${found.board.name} · Forum · no-dice-rpg` : "Forum · no-dice-rpg" };
}

export default async function BoardPage(props: PageProps<"/forum/[section]/[board]">) {
  const { section: sectionSlug, board: boardSlug } = await props.params;
  const found = await getBoard(sectionSlug, boardSlug);
  if (!found) notFound();
  const { section, board } = found;

  const raw = await listThreads(board.id);
  const threads: BrowserThread[] = await Promise.all(
    raw.map(async (t) => {
      const u = await getUser(t.authorId);
      return { ...t, author: { name: u?.displayName ?? "unknown", avatarUrl: u?.avatarUrl, avatarColor: u?.avatarColor } };
    }),
  );

  return (
    <section className="page-wrap pb-14 pt-10">
      <Breadcrumbs trail={forumTrail(section, board)} />
      <ForumHeading
        title={board.name}
        icon={board.id}
        description={board.description}
        action={
          <div className="flex flex-wrap gap-3">
            {raw.length > 0 && <RandomThreadButton threads={raw} boardIds={[board.id]} />}
            {POSTABLE.includes(board.kind) && (
            <AuthGatedButton
              href={`/forum/new?board=${encodeURIComponent(board.id)}`}
              reason={board.kind === "quests" ? "to start a quest" : "to start a thread"}
              className={newThreadBtn}
            >
              {board.kind === "quests" ? "start a quest" : board.kind === "open-games" ? "post a game" : "new thread"}
            </AuthGatedButton>
            )}
          </div>
        }
      />

      <Suspense fallback={<ThreadBrowserStatic boardId={board.id} threads={threads} />}>
        <ThreadBrowser boardId={board.id} threads={threads} />
      </Suspense>
    </section>
  );
}
