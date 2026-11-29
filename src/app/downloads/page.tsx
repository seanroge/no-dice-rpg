import type { Metadata } from "next";
import DownloadButton from "@/components/DownloadButton";
import Ornament, { PageTitle, Panel, Placeholder, SectionHeading } from "@/components/Ornament";
import { site } from "@/config/site";
import { fileHref, formatDate, releases, type Release } from "@/data/releases";

export const metadata: Metadata = {
  title: "Downloads · no-dice-rpg",
  description: "Download every version of no-dice-rpg, free.",
};

function StageBadge({ stage }: { stage: Release["stage"] }) {
  return (
    <span className="rounded-full border border-rubric/50 px-2.5 py-0.5 font-caps text-[0.7rem] tracking-[0.15em] text-rubric">
      {stage}
    </span>
  );
}

function FileRow({ release, file, variant }: { release: Release; file: Release["files"][number]; variant: "primary" | "subtle" }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-4 border border-border bg-surface-2/40 p-4">
      <div className="min-w-0">
        <p className="font-display text-lg text-fg">{file.label}</p>
        <p className="text-sm text-muted">
          {file.format}
          {file.size && file.size !== "—" ? ` · ${file.size}` : ""}
        </p>
      </div>
      <DownloadButton
        href={fileHref(release, file)}
        filename={file.filename}
        label={file.label}
        version={release.version}
        variant={variant}
      />
    </li>
  );
}

export default function DownloadsPage() {
  const [current, ...archive] = releases;

  return (
    <>
      <PageTitle title="Downloads" />

      {/* Donation preamble */}
      <section id="donate" className="page-wrap  pb-16">
        <Panel className="text-center">
          <p className="font-caps text-xs tracking-[0.25em] text-rubric">a word before you download</p>
          <h2 className="mt-2 font-display text-3xl text-fg">Free to download. Fuelled by you.</h2>
          <p className="mx-auto mt-4 max-w-3xl text-lg leading-relaxed text-muted">
            Every version of no-dice-rpg is free to download. You&apos;ll never need to pay to play it. If the game
            brings something to your table and you&apos;d like to give back, any and all donations go directly
            toward furthering its development.
          </p>
          <a
            href={site.donationUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-7 inline-block rounded-sm bg-rubric px-8 py-3 font-caps text-sm tracking-[0.18em] text-[var(--accent-fg)] transition hover:opacity-90"
          >
            donate to development
          </a>
        </Panel>
      </section>

      {/* Current release */}
      {current && (
        <section className="page-wrap  pb-20">
          <SectionHeading kicker="current version" title={`Version ${current.version}${current.name ? ` · ${current.name}` : ""}`} />
          <Panel>
            <div className="flex flex-wrap items-center gap-3 text-sm text-muted">
              <Placeholder />
              <span>Sample data.</span>
              <StageBadge stage={current.stage} />
              <span>Released {formatDate(current.date)}</span>
            </div>
            <p className="mt-4 leading-relaxed text-muted">{current.notes}</p>
            <ul className="mt-5 space-y-3">
              {current.files.map((f) => (
                <FileRow key={f.filename} release={current} file={f} variant="primary" />
              ))}
            </ul>
          </Panel>
        </section>
      )}

      {/* Archive */}
      {archive.length > 0 && (
        <section className="page-wrap  pb-28">
          <Ornament className="mb-12 opacity-70" />
          <SectionHeading kicker="the archive" title="Previous Versions" />
          <p className="-mt-2 mb-6 text-muted">
            <Placeholder className="mr-2" />
            Sample data. Every past version will stay available here.
          </p>
          <div className="space-y-4">
            {archive.map((r) => (
              <details key={r.version} className="group border border-border bg-surface/60 open:bg-surface/80">
                <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 px-6 py-4 [&::-webkit-details-marker]:hidden">
                  <span className="flex items-center gap-3">
                    <span className="font-display text-xl text-fg">v{r.version}</span>
                    {r.name && <span className="text-muted">· {r.name}</span>}
                    <StageBadge stage={r.stage} />
                  </span>
                  <span className="flex items-center gap-3 text-sm text-muted">
                    {formatDate(r.date)}
                    <span className="text-accent transition-transform group-open:rotate-90" aria-hidden>
                      ›
                    </span>
                  </span>
                </summary>
                <div className="border-t border-border px-6 pb-2 pt-4">
                  <p className="leading-relaxed text-muted">{r.notes}</p>
                  <ul className="mt-4 space-y-3 pb-4">
                    {r.files.map((f) => (
                      <FileRow key={f.filename} release={r} file={f} variant="subtle" />
                    ))}
                  </ul>
                </div>
              </details>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
