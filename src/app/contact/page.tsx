import type { Metadata } from "next";
import Link from "next/link";
import Ornament, { PageTitle, Placeholder, SectionHeading } from "@/components/Ornament";
import TicketForm from "@/components/support/TicketForm";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: "Contact us · no-dice-rpg",
  description: "Open a support ticket or email the no-dice-rpg team about business enquiries.",
};

const link = "text-accent underline underline-offset-2";

export default function ContactPage() {
  return (
    <>
      <PageTitle title="Contact Us">
        <p>
          Reports, appeals, account problems, and bugs go through a support ticket. General questions belong in the forum&apos;s{" "}
          <Link href="/forum/general/questions" className={link}>Questions</Link> board.
        </p>
      </PageTitle>

      <div className="page-wrap space-y-20 pb-28">
        <section>
          <SectionHeading title="Support Tickets" />
          <p className="-mt-2 mb-6 max-w-4xl text-muted">
            <Placeholder className="mr-2" />
            Until the site&apos;s backend is ready, tickets are only saved in this browser. Before reporting someone, check the{" "}
            <Link href="/rules" className={link}>site rules</Link>.
          </p>
          <TicketForm />
        </section>

        <Ornament className="opacity-70" />

        <section>
          <SectionHeading title="Business Email" />
          <div className="border border-border bg-surface/70 px-6 py-5">
            {site.contactEmail ? (
              <a href={`mailto:${site.contactEmail}`} className="font-display text-2xl text-accent underline underline-offset-4">
                {site.contactEmail}
              </a>
            ) : (
              <p className="text-muted">
                <Placeholder className="mr-2" />
                The business email address will appear here.
              </p>
            )}
            <p className="mt-2 text-muted">For business enquiries only. For support, open a ticket above.</p>
          </div>
        </section>
      </div>
    </>
  );
}
