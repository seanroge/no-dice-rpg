import type { Metadata } from "next";
import { Suspense } from "react";
import ComposeForm, { type ComposeBoard } from "@/components/forum/ComposeForm";
import { Breadcrumbs } from "@/components/forum/ForumBits";
import { listSections, listUsers } from "@/lib/forum/data";
import type { BoardKind } from "@/lib/forum/types";

export const metadata: Metadata = { title: "New Thread · Forum · no-dice-rpg" };

const POSTABLE: BoardKind[] = ["open-games", "quests", "workshop", "discussion"];

export default async function NewThreadPage() {
  const sections = await listSections();
  const boards: ComposeBoard[] = sections.flatMap((s) =>
    s.boards
      .filter((b) => POSTABLE.includes(b.kind))
      .map((b) => ({ id: b.id, kind: b.kind, group: s.name, label: b.name, description: b.description })),
  );

  return (
    <section className="page-wrap pb-14 pt-10">
      <Breadcrumbs trail={[{ href: "/forum", label: "Forum" }, { label: "New Thread" }]} />
      <h1 className="gilt mb-6 font-display text-3xl sm:text-4xl">New Thread</h1>
      <Suspense>
        <ComposeForm boards={boards} users={(await listUsers()).map((u) => ({ id: u.id, displayName: u.displayName }))} />
      </Suspense>
    </section>
  );
}
