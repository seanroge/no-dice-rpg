"use client";

import { useEffect, useRef } from "react";

type Props = {
  open: boolean;
  onClose: () => void;
  labelledBy?: string;
  className?: string;
  children: React.ReactNode;
};

/** Native <dialog> modal: focus trap, Escape to close, click backdrop to close. */
export default function Modal({ open, onClose, labelledBy, className = "", children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className={`m-auto w-[min(92vw,30rem)] border border-border bg-surface p-0 text-fg backdrop:bg-black/70 backdrop:backdrop-blur-sm ${className}`}
    >
      <div className="relative p-8">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 grid h-8 w-8 place-items-center text-muted hover:text-accent"
        >
          ✕
        </button>
        {children}
      </div>
    </dialog>
  );
}

export const inputClass =
  "w-full border border-border bg-bg px-3 py-2.5 text-fg placeholder:text-muted/60 focus:border-accent focus:outline-none";
export const labelClass = "mb-1.5 block font-caps text-xs tracking-[0.12em] text-muted";
export const primaryBtn =
  "w-full rounded-sm bg-accent px-5 py-3 font-caps text-sm tracking-[0.12em] text-accent-fg transition hover:bg-accent-strong disabled:opacity-60";
export const secondaryBtn =
  "rounded-sm border border-border px-4 py-2 font-caps text-sm tracking-[0.12em] text-fg transition hover:border-accent hover:text-accent";
