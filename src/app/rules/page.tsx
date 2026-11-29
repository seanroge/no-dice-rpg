import type { Metadata } from "next";
import Link from "next/link";
import Ornament, { PageTitle, Placeholder, SectionHeading } from "@/components/Ornament";
import { MOD_MARKS_EXPLAINED, RULES, WARNING_EXPLAINED } from "@/data/rules";

export const metadata: Metadata = {
  title: "Rules · no-dice-rpg",
  description: "The rules for the no-dice-rpg site and forum, and what happens when they're broken.",
};

const link = "text-accent underline underline-offset-2";

export default function RulesPage() {
  return (
    <>
      <PageTitle title="Site Rules">
        <p>These rules apply to the whole site.</p>
      </PageTitle>

      <div className="page-wrap space-y-20 pb-28">
        <section>
          <SectionHeading kicker="part I" title="The Rules" />
          <p className="-mt-2 mb-6 text-muted"><Placeholder className="mr-2" />Pending final review.</p>
          <ol className="divide-y divide-border border border-border bg-surface/70">
            {RULES.map((r, i) => (
              <li key={r.title} id={r.title.toLowerCase().replace(/[^a-z]+/g, "-")} className="px-6 py-5">
                <h3 className="font-display text-xl text-fg">
                  <span className="mr-2 text-rubric">{i + 1}.</span>
                  {r.title}
                </h3>
                <p className="mt-2 leading-relaxed text-fg/85">{r.detail}</p>
                <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-sm">
                  <span className="pt-0.5 font-caps text-xs tracking-[0.15em] text-rubric">penalty</span>
                  <ul className="min-w-0 flex-1 basis-[16rem] space-y-0.5 text-muted">
                    {r.penalty.map((p, j) => <li key={j}>{p}</li>)}
                  </ul>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <Ornament className="opacity-70" />

        <section>
          <SectionHeading kicker="part II" title="Warnings & Moderator Marks" />
          <div className="max-w-4xl space-y-8">
            <div>
              <h3 className="mb-3 font-display text-xl text-fg">Warnings</h3>
              <ul className="list-disc space-y-2 pl-5 leading-relaxed text-fg/85 marker:text-rubric">
                {WARNING_EXPLAINED.map((t, i) => <li key={i}>{t}</li>)}
              </ul>
            </div>
            <div>
              <h3 className="mb-3 font-display text-xl text-fg">Moderator Marks</h3>
              <p className="leading-relaxed text-fg/85">{MOD_MARKS_EXPLAINED}</p>
            </div>
          </div>
        </section>

        <Ornament className="opacity-70" />

        <section>
          <SectionHeading kicker="part III" title="Reports & Appeals" />
          <div className="max-w-4xl space-y-4 leading-relaxed text-fg/85">
            <p>
              To report a rule break, open a support ticket on the{" "}
              <Link href="/contact" className={link}>Contact us</Link> page with a link to the post.
            </p>
            <p>
              To appeal a warning or ban, open a support ticket on the{" "}
              <Link href="/contact" className={link}>Contact us</Link> page. Appeals are reviewed by a moderator not involved in the original decision.
            </p>
            <p>If your account was stolen, appeal once you have it back.</p>
          </div>
        </section>
      </div>
    </>
  );
}
