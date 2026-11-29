/*
 * Forum policy lists. These are site decisions, so they live here where they
 * can be changed without touching any component.
 */
import type { RatingKey, StoryStatus } from "@/lib/forum/types";

/** Audience ratings (the set Archive of Our Own uses). */
export const RATINGS: { key: RatingKey; label: string; short: string }[] = [
  { key: "not-rated", label: "Not rated", short: "NR" },
  { key: "general", label: "General audiences", short: "G" },
  { key: "teen", label: "Teen and up", short: "T" },
  { key: "mature", label: "Mature", short: "M" },
  { key: "explicit", label: "Explicit", short: "E" },
];

/** Content warnings (the set Royal Road uses). */
export const CONTENT_WARNINGS: { key: string; label: string }[] = [
  { key: "profanity", label: "Profanity" },
  { key: "sexual", label: "Sexual content" },
  { key: "violence", label: "Graphic violence" },
  { key: "sensitive", label: "Sensitive content" },
];

export const STORY_STATUSES: { key: StoryStatus; label: string }[] = [
  { key: "ongoing", label: "Ongoing" },
  { key: "complete", label: "Complete" },
  { key: "hiatus", label: "On hiatus" },
  { key: "abandoned", label: "Abandoned" },
];

export const ratingOf = (k?: RatingKey) => RATINGS.find((r) => r.key === (k ?? "not-rated"))!;
