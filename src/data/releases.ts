/*
 * Every release of the game, newest first. The first entry is treated as the
 * current release; everything after it appears in the archive.
 *
 * Files are served from /public/downloads/<version>/… — drop the PDFs there.
 * All entries below are PLACEHOLDER data.
 */

export type ReleaseFile = {
  label: string;      // e.g. "Core Rulebook"
  filename: string;   // e.g. "no-dice-rpg-core-v0.3.pdf"
  format: "PDF" | "ZIP" | "EPUB" | "PNG";
  size?: string;      // e.g. "4.2 MB"
};

export type Release = {
  version: string;    // e.g. "0.3.0"
  name?: string;      // optional release name, e.g. "Ember Edition"
  date: string;       // ISO date, e.g. "2026-11-01"
  stage: "alpha" | "beta" | "release";
  notes: string;      // short summary of what changed
  files: ReleaseFile[];
};

export const releases: Release[] = [
  {
    version: "0.3.0",
    name: "Placeholder Edition",
    date: "2026-11-01",
    stage: "beta",
    notes: "Placeholder: summary of what's new in this version.",
    files: [
      { label: "Core Rulebook", filename: "no-dice-rpg-core-v0.3.0.pdf", format: "PDF", size: "—" },
      { label: "Character Sheet", filename: "no-dice-rpg-sheet-v0.3.0.pdf", format: "PDF", size: "—" },
      { label: "Quickstart Guide", filename: "no-dice-rpg-quickstart-v0.3.0.pdf", format: "PDF", size: "—" },
    ],
  },
  {
    version: "0.2.0",
    date: "2026-06-15",
    stage: "alpha",
    notes: "Placeholder: summary of this version.",
    files: [
      { label: "Core Rulebook", filename: "no-dice-rpg-core-v0.2.0.pdf", format: "PDF", size: "—" },
      { label: "Character Sheet", filename: "no-dice-rpg-sheet-v0.2.0.pdf", format: "PDF", size: "—" },
    ],
  },
  {
    version: "0.1.0",
    date: "2026-02-01",
    stage: "alpha",
    notes: "Placeholder: the first playtest draft.",
    files: [{ label: "Playtest Draft", filename: "no-dice-rpg-playtest-v0.1.0.pdf", format: "PDF", size: "—" }],
  },
];

export const fileHref = (release: Release, file: ReleaseFile) =>
  `/downloads/${release.version}/${file.filename}`;

export const formatDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
