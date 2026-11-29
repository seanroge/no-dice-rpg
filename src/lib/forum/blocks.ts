/** Lists and helpers shared by the editor and the post renderer. */

/** Box styles writers can wrap content in. Labels show when a box has no title. */
export const CALLOUTS: { key: string; label: string; description: string }[] = [
  { key: "note", label: "Note", description: "A plain framed box." },
  { key: "read-aloud", label: "Read-aloud text", description: "Boxed text for a GM to read to players." },
  { key: "sidebar", label: "Sidebar", description: "A side box; can float beside the text." },
  { key: "gm", label: "GM notes", description: "Notes meant for whoever runs the game." },
  { key: "warning", label: "Warning", description: "Draws attention to something important." },
  { key: "system", label: "System window", description: "A status or system screen, as in LitRPG stories." },
  { key: "statblock", label: "Stat block", description: "Statistics for a creature, character, or item." },
  { key: "chat", label: "Chat log", description: "Messages, texts, or a transcript." },
  { key: "letter", label: "Letter", description: "A handwritten letter or note." },
];

export const DIVIDERS: { key: string; label: string }[] = [
  { key: "line", label: "Line" },
  { key: "faded", label: "Faded line" },
  { key: "double", label: "Double line" },
  { key: "dotted", label: "Dotted line" },
  { key: "asterism", label: "Scene break ⁂" },
  { key: "stars", label: "Scene break * * *" },
  { key: "ornament", label: "Ornament ◆" },
];

export function formatLocalTime(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  // (dateStyle/timeStyle can't be combined with timeZoneName, so spell the parts out.)
  try {
    return d.toLocaleString(undefined, { year: "numeric", month: "short", day: "numeric", weekday: "short", hour: "numeric", minute: "2-digit", timeZoneName: "short" });
  } catch {
    return d.toUTCString();
  }
}

export function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
