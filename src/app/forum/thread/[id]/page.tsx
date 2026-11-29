import type { Metadata } from "next";
import ThreadView from "@/components/forum/ThreadView";
import { getThread, listAllThreads, listPolls, listPosts, listSections, listUsers } from "@/lib/forum/data";

export async function generateStaticParams() {
  return (await listAllThreads()).map((t) => ({ id: t.id }));
}

export async function generateMetadata(props: PageProps<"/forum/thread/[id]">): Promise<Metadata> {
  const { id } = await props.params;
  const thread = await getThread(id);
  return { title: thread ? `${thread.title} · Forum · no-dice-rpg` : "Thread · Forum · no-dice-rpg" };
}

/**
 * Server side loads what the backend knows about the thread; the client view
 * merges in anything created locally (and renders local-only threads).
 */
export default async function ThreadPage(props: PageProps<"/forum/thread/[id]">) {
  const { id } = await props.params;
  const [thread, sections, users, all] = await Promise.all([getThread(id), listSections(), listUsers(), listAllThreads()]);
  const [posts, polls] = thread ? await Promise.all([listPosts(id), listPolls(id)]) : [[], []];
  const seriesThreads = all.filter((t) => t.series).map((t) => ({ id: t.id, title: t.title, authorId: t.authorId, series: t.series }));

  return (
    <ThreadView
      threadId={id}
      thread={thread}
      posts={posts}
      polls={polls}
      users={Object.fromEntries(users.map((u) => [u.id, u]))}
      sections={sections}
      seriesThreads={seriesThreads}
    />
  );
}
