"use client";

import { useSyncExternalStore } from "react";

/** How a reader likes posts to look. Saved in this browser. */
export type ReadingSettings = {
  font: string;        // "" = the post's own fonts / site default
  size: number;        // 1 = 100%
  leading: number;     // line height
  width: "full" | "comfortable" | "narrow";
};

export const DEFAULT_READING: ReadingSettings = { font: "", size: 1, leading: 1.7, width: "full" };
export const READING_WIDTHS: Record<ReadingSettings["width"], string | undefined> = { full: undefined, comfortable: "46rem", narrow: "36rem" };

const KEY = "ndr.reading.v1";
const listeners = new Set<() => void>();
let cache: { raw: string | null; value: ReadingSettings } | undefined;

function read(): ReadingSettings {
  const raw = localStorage.getItem(KEY);
  if (!cache || cache.raw !== raw) {
    let value = DEFAULT_READING;
    try {
      value = raw ? { ...DEFAULT_READING, ...JSON.parse(raw) } : DEFAULT_READING;
    } catch {}
    cache = { raw, value };
  }
  return cache.value;
}

export function setReadingSettings(v: ReadingSettings) {
  localStorage.setItem(KEY, JSON.stringify(v));
  for (const l of listeners) l();
}

export function useReadingSettings(): ReadingSettings {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    read,
    () => DEFAULT_READING,
  );
}

/** Wrapper class + CSS variables that apply the settings to posts. */
export function readingStyle(s: ReadingSettings): { className: string; style: React.CSSProperties } {
  return {
    className: `reading ${s.width !== "full" ? "read-center" : ""}`,
    style: {
      ...(s.font ? { "--read-font": s.font } : {}),
      "--read-size": `${s.size}em`,
      "--read-leading": String(s.leading),
      ...(READING_WIDTHS[s.width] ? { "--read-width": READING_WIDTHS[s.width] } : {}),
    } as React.CSSProperties,
  };
}
