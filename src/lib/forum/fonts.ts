/**
 * Fonts and sizes writers can use in forum posts. Web fonts are loaded in
 * app/layout.tsx as CSS variables named --pf-*, and only download when a post
 * uses them. "System" fonts come with the reader's computer instead, so a
 * reader who lacks one sees the next font in its list.
 */
export type PostFont = { label: string; value: string; group: FontGroup };
export type FontGroup = "Serif" | "Sans serif" | "Display & themed" | "Handwriting & script" | "Typewriter & code" | "Symbol fonts";

/** `note` is shown beside the group name in the font picker. */
export const FONT_GROUPS: { key: FontGroup; note?: string }[] = [
  { key: "Serif" },
  { key: "Sans serif" },
  { key: "Display & themed" },
  { key: "Handwriting & script" },
  { key: "Typewriter & code" },
  // These turn letters into pictures. They come with Windows and macOS;
  // readers on other devices see ordinary letters.
  { key: "Symbol fonts", note: "Windows & macOS only" },
];

const f = (group: FontGroup, rows: [string, string][]): PostFont[] => rows.map(([label, value]) => ({ label, value, group }));

export const POST_FONTS: PostFont[] = [
  ...f("Serif", [
    ["Serif", "var(--pf-serif), Georgia, serif"],
    ["Garamond", "var(--pf-garamond), Georgia, serif"],
    ["Merriweather", "var(--pf-merriweather), Georgia, serif"],
    ["Lora", "var(--pf-lora), Georgia, serif"],
    ["Playfair Display", "var(--pf-playfair), Georgia, serif"],
    ["Times New Roman", "\"Times New Roman\", Times, serif"],
    ["Georgia", "Georgia, serif"],
  ]),
  ...f("Sans serif", [
    ["Hyperlegible", "var(--pf-legible), sans-serif"],
    ["Roboto", "var(--pf-roboto), Arial, sans-serif"],
    ["Open Sans", "var(--pf-opensans), Arial, sans-serif"],
    ["Lato", "var(--pf-lato), Arial, sans-serif"],
    ["Montserrat", "var(--pf-montserrat), Arial, sans-serif"],
    ["Raleway", "var(--pf-raleway), Arial, sans-serif"],
    ["Poppins", "var(--pf-poppins), Arial, sans-serif"],
    ["Inter", "var(--pf-inter), Arial, sans-serif"],
    ["Oswald", "var(--pf-oswald), Impact, sans-serif"],
    ["Arial", "Arial, Helvetica, sans-serif"],
    ["Verdana", "Verdana, Geneva, sans-serif"],
    ["Trebuchet MS", "\"Trebuchet MS\", sans-serif"],
  ]),
  ...f("Display & themed", [
    ["Cinzel", "var(--pf-cinzel), serif"],
    ["Medieval", "var(--pf-medieval), serif"],
    ["Blackletter", "var(--pf-blackletter), serif"],
    ["Uncial", "var(--pf-uncial), serif"],
    ["Bebas Neue", "var(--pf-bebas), Impact, sans-serif"],
    ["Orbitron", "var(--pf-orbitron), sans-serif"],
    ["Pixel", "var(--pf-pixel), monospace"],
    ["Creepster", "var(--pf-creepster), fantasy"],
    ["Lobster", "var(--pf-lobster), cursive"],
    ["Impact", "Impact, \"Arial Black\", sans-serif"],
  ]),
  ...f("Handwriting & script", [
    ["Handwritten", "var(--pf-caveat), cursive"],
    ["Dancing Script", "var(--pf-dancing), cursive"],
    ["Great Vibes", "var(--pf-vibes), cursive"],
    ["Pacifico", "var(--pf-pacifico), cursive"],
    ["Permanent Marker", "var(--pf-marker), cursive"],
    ["Amatic", "var(--pf-amatic), cursive"],
    ["Comic Sans", "\"Comic Sans MS\", var(--pf-comic), cursive"],
  ]),
  ...f("Typewriter & code", [
    ["Typewriter", "var(--pf-typewriter), monospace"],
    ["Old typewriter", "var(--pf-elite), monospace"],
    ["Monospace", "var(--pf-mono), monospace"],
    ["Courier New", "\"Courier New\", Courier, monospace"],
  ]),
  ...f("Symbol fonts", [
    ["Wingdings", "Wingdings"],
    ["Wingdings 2", "\"Wingdings 2\""],
    ["Wingdings 3", "\"Wingdings 3\""],
    ["Webdings", "Webdings"],
    ["Symbol", "Symbol"],
  ]),
];

/** Fonts offered as a reader's own reading font: everything meant for running text. */
export const READING_FONTS = POST_FONTS.filter((x) => x.group !== "Symbol fonts" && x.group !== "Display & themed");

/** Sizes are relative to the post's base size (16 = normal) so they scale with the reader's screen. */
export const POST_FONT_SIZES = [10, 12, 14, 16, 18, 20, 24, 28, 32, 40, 48, 64].map((n) => ({
  label: String(n),
  value: `${+(n / 16).toFixed(4)}em`,
}));

/** Text colours chosen to stay readable on both the dark and the light theme. */
export const TEXT_COLORS = [
  "#dc4444", "#e8590c", "#d4a017", "#2f9e44", "#0c9aa8", "#3b82f6", "#7c5cf0", "#c2409c", "#868e96",
];

/** Translucent highlights, so the text on top keeps the theme's own colour. */
export const HIGHLIGHT_COLORS = [
  "rgba(250, 204, 21, 0.4)", "rgba(249, 115, 22, 0.35)", "rgba(239, 68, 68, 0.35)", "rgba(34, 197, 94, 0.35)",
  "rgba(6, 182, 212, 0.35)", "rgba(59, 130, 246, 0.35)", "rgba(168, 85, 247, 0.35)", "rgba(236, 72, 153, 0.35)",
];
