import { PageTitle, Panel, Placeholder } from "@/components/Ornament";

/*
 * Main page — an overview of the system at large.
 * No links on this page beyond the site header (by design).
 * ALL copy below is placeholder until it's written from the rulebook.
 */

const chapters = [
  {
    numeral: "I",
    title: "What Is It?",
    body: [
      "Placeholder: a short introduction to the game: who plays it, what a session looks like, and what makes it different.",
    ],
  },
  {
    numeral: "II",
    title: "Why No Dice?",
    body: [
      "Placeholder: the design philosophy behind removing dice, and what that changes about how a session feels.",
    ],
  },
  {
    numeral: "III",
    title: "How a Scene Resolves",
    body: [
      "Placeholder: the core resolution mechanic in plain language. What a player does when their character attempts something, and how the outcome is decided.",
    ],
  },
  {
    numeral: "IV",
    title: "Your Character",
    body: ["Placeholder: what defines a character in this system."],
  },
  {
    numeral: "V",
    title: "Running the Game",
    body: ["Placeholder: the role of whoever runs the game, and how they guide the story."],
  },
  {
    numeral: "VI",
    title: "What You Need to Play",
    body: ["Placeholder: group size, session length, materials, and how long it takes to learn."],
  },
];

export default function Home() {
  return (
    <>
      <PageTitle kicker="a tabletop roleplaying game" title="No dice. All story.">
        <p>
          <Placeholder className="mr-2" />
          Placeholder: a one-line tagline for the game goes here.
        </p>
      </PageTitle>

      <section className="page-wrap fill-row gap-6 pb-28 [--item-min:26rem]">
        {chapters.map((c, i) => (
          <article key={c.numeral} className="rise" style={{ animationDelay: `${0.45 + i * 0.08}s` }}>
            <Panel className="h-full">
              <div className="flex items-center justify-between gap-3">
                <p className="font-caps text-xs tracking-[0.25em] text-rubric">chapter {c.numeral}</p>
                <Placeholder />
              </div>
              <h2 className="mt-2 font-display text-3xl text-fg">{c.title}</h2>
              <div className="mt-4 space-y-4 leading-relaxed text-muted">
                {c.body.map((para, j) => (
                  <p key={j}>{para}</p>
                ))}
              </div>
            </Panel>
          </article>
        ))}
      </section>
    </>
  );
}
