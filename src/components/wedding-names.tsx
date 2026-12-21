/**
 * Couple's names with a slant on Georgian letters only: Noto Serif Georgian has no italic, so Georgian gets a
 * calligraphic lean while Latin letters (Great Vibes, already a slanted script) stay as drawn.
 */
export function WeddingNames({ text }: { text: string }) {
  return text.split(/([\u10A0-\u10FF\u1C90-\u1CBF]+)/).map((part, i) =>
    i % 2 ? <span key={i} className="italic">{part}</span> : part,
  );
}
