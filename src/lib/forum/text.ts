/** Words in a markdown post (markup symbols and URLs don't count). */
export function countWords(md: string): number {
  const plain = md
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/\]\([^)]*\)/g, "] ")
    .replace(/https?:\/\/\S+/g, " ");
  return (plain.match(/[\p{L}\p{N}'’-]+/gu) ?? []).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
}
