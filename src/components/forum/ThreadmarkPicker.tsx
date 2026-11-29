"use client";

import { useState } from "react";
import { inputClass, labelClass } from "@/components/ui/Modal";
import { THREADMARK_CATEGORIES, type Threadmark } from "@/lib/forum/types";

type Props = {
  value: Threadmark;
  onChange: (v: Threadmark) => void;
  idPrefix: string;
};

const CUSTOM = "__custom";

/** Thread tool: file a post under a category with a title, for the threadmark index. */
export default function ThreadmarkPicker({ value, onChange, idPrefix }: Props) {
  const isPreset = (c?: string) => !!c && (THREADMARK_CATEGORIES as readonly string[]).includes(c);
  const [custom, setCustom] = useState(!isPreset(value.category));
  const set = (patch: Partial<Threadmark>) => onChange({ ...value, ...patch });

  return (
    <div>
        <div className="fill-row gap-4 [--item-min:13rem]">
          <div>
            <label htmlFor={`${idPrefix}-cat`} className={labelClass}>Category</label>
            <select
              id={`${idPrefix}-cat`}
              value={custom ? CUSTOM : value.category}
              onChange={(e) => {
                if (e.target.value === CUSTOM) {
                  setCustom(true);
                  set({ category: "" });
                } else {
                  setCustom(false);
                  set({ category: e.target.value });
                }
              }}
              className={inputClass}
            >
              {THREADMARK_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
              <option value={CUSTOM}>Custom…</option>
            </select>
          </div>
          {custom && (
            <div>
              <label htmlFor={`${idPrefix}-custom`} className={labelClass}>Custom category</label>
              <input
                id={`${idPrefix}-custom`}
                value={value.category}
                maxLength={24}
                onChange={(e) => set({ category: e.target.value })}
                className={inputClass}
              />
            </div>
          )}
          <div className="[flex-grow:2]">
            <label htmlFor={`${idPrefix}-title`} className={labelClass}>Title</label>
            <input
              id={`${idPrefix}-title`}
              value={value.title}
              maxLength={100}
              onChange={(e) => set({ title: e.target.value })}
              className={inputClass}
            />
          </div>
        </div>
        <p className="mt-2 text-sm text-muted">
          Readers see the category and title in the thread&apos;s threadmark index and above the post. A custom category gets its own filter in the index.
        </p>
    </div>
  );
}

export const threadmarkError = (t: Threadmark) =>
  (!t.category.trim() ? "Give the threadmark a category." : !t.title.trim() ? "Give the threadmark a title." : null);
