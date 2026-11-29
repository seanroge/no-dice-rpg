"use client";

import { useRef } from "react";
import { site } from "@/config/site";

type Props = {
  href: string;
  filename: string;
  label: string;
  version: string;
  variant?: "primary" | "subtle";
};

/**
 * Every download goes through this: a dialog offers an optional donation first,
 * with a clearly separate "download without donating" button underneath.
 */
export default function DownloadButton({ href, filename, label, version, variant = "primary" }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  function startDownload() {
    const a = document.createElement("a");
    a.href = href;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    dialogRef.current?.close();
  }

  function donateThenDownload() {
    window.open(site.donationUrl, "_blank", "noopener,noreferrer");
    startDownload();
  }

  const triggerClass =
    variant === "primary"
      ? "bg-accent text-accent-fg hover:bg-accent-strong shadow-[0_0_20px_-8px_var(--accent)]"
      : "border border-accent/40 text-accent hover:border-accent hover:bg-accent/10";

  return (
    <>
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        className={`rounded-sm px-4 py-2 font-caps text-sm tracking-[0.12em] transition ${triggerClass}`}
      >
        download
      </button>

      <dialog
        ref={dialogRef}
        onClick={(e) => e.target === dialogRef.current && dialogRef.current?.close()}
        className="m-auto w-[min(92vw,28rem)] border border-border bg-surface p-0 text-fg backdrop:bg-black/70 backdrop:backdrop-blur-sm"
      >
        <div className="relative p-8 text-center">
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close"
            className="absolute right-3 top-3 grid h-8 w-8 place-items-center text-muted hover:text-accent"
          >
            ✕
          </button>

          <p className="font-caps text-xs tracking-[0.25em] text-rubric">before you go</p>
          <h2 className="mt-2 font-display text-2xl">Support the game?</h2>
          <p className="mt-2 text-sm text-muted">
            {label} · v{version}
          </p>
          <p className="mt-5 leading-relaxed text-muted">
            This download is <strong className="text-fg">free</strong>, and always will be. If you&apos;d like to
            help, any donation goes straight into further development. It&apos;s entirely optional.
          </p>

          <button
            type="button"
            onClick={donateThenDownload}
            className="mt-7 w-full rounded-sm bg-accent px-5 py-3 font-caps text-sm tracking-[0.15em] text-accent-fg transition hover:bg-accent-strong"
          >
            donate &amp; download
          </button>

          <div className="my-5 flex items-center gap-3 text-xs text-muted" aria-hidden>
            <span className="h-px flex-1 bg-border" /> or <span className="h-px flex-1 bg-border" />
          </div>

          <button
            type="button"
            onClick={startDownload}
            className="w-full rounded-sm border border-border px-5 py-3 font-caps text-sm tracking-[0.15em] text-fg transition hover:border-accent hover:text-accent"
          >
            download without donating
          </button>
        </div>
      </dialog>
    </>
  );
}
