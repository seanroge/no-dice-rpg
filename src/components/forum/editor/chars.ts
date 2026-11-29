/** Characters for the special-character picker, by group. */
export const CHAR_GROUPS: { name: string; chars: string }[] = [
  { name: "Punctuation", chars: "—–‒―…‘’“”‚„«»‹›¡¿·•‣◦⁂†‡§¶※‽⸮′″‴" },
  { name: "Symbols", chars: "©®™℗°℃℉№℮♀♂⚥☐☑☒✓✔✗✘★☆✦✧✶❖◆◇■□▲△▼▽●○◉◎♪♫☼☾☀☁☂☃⚡❄☠☢☣⚠⚔⚒⚖⚗⚙⚜⚓⛨🜁🜂🜃🜄" },
  { name: "Arrows", chars: "←→↑↓↔↕↖↗↘↙⇐⇒⇑⇓⇔⟵⟶⟷↩↪↺↻➜➤" },
  { name: "Maths", chars: "±×÷≠≈≡≤≥∞∑∏√∛∫∂∆∇∈∉∩∪⊂⊃∧∨¬∀∃∅∝∠⊥∥⌈⌉⌊⌋½⅓⅔¼¾⅛⅜⅝⅞¹²³⁴⁵⁶⁷⁸⁹⁰₀₁₂₃₄₅₆₇₈₉" },
  { name: "Cards & games", chars: "♠♥♦♣♤♡♢♧♔♕♖♗♘♙♚♛♜♝♞♟⚀⚁⚂⚃⚄⚅🂡🂱🃁🃑🃏" },
  { name: "Currency", chars: "$¢£¤¥₠₡₢₣₤₥₦₧₨₩₪₫€₭₮₯₰₱₲₳₴₵₸₹₺₼₽₿" },
  { name: "Letters", chars: "ÆæŒœßÐðÞþØøÅåÑñÇçŁłĐđƏəʒʃŋɛɔαβγδεζηθικλμνξοπρστυφχψωΓΔΘΛΞΠΣΦΨΩ" },
  { name: "Emoji", chars: "😀😂🙂😉😍😎🤔😐😮😢😭😡🤯😱🥳😴🤗🙃😇👍👎👏🙌🙏💪👀👋✌️🤝❤️💔🔥✨⭐🌙☀️🌧️⚡🎲🎭🎨📜📖✒️🗡️🛡️🏹🪄🧪💰💎👑🏰🐉🧙🧝🧛🧟👻💀🗺️🧭⏳🔒🔑" },
];

/** Split a string of characters into single visible characters (keeps emoji intact). */
export function splitChars(s: string): string[] {
  const seg = new Intl.Segmenter(undefined, { granularity: "grapheme" });
  return [...seg.segment(s)].map((x) => x.segment);
}
