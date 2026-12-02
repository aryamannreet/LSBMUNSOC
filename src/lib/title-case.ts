/**
 * Title-cases menu text so labels stay properly capitalised even when the
 * stored or database-driven value is lowercase. Acronyms stay upper-case and
 * words that already contain capitals (e.g. "IntraMUN") are left alone.
 */
const ACRONYMS = new Set(["mun", "eb", "un", "unsc", "unga", "disec", "ecosoc", "who", "faq", "ai", "usa", "uk"]);
const SMALL_WORDS = new Set(["a", "an", "and", "as", "at", "but", "by", "for", "in", "of", "on", "or", "the", "to", "vs"]);

function titleWord(word: string, isFirst: boolean): string {
  if (!/[a-z]/i.test(word)) return word;
  if (/[A-Z]/.test(word.slice(1))) return word; // already mixed/all caps
  const lower = word.toLowerCase();
  if (ACRONYMS.has(lower)) return lower.toUpperCase();
  if (lower.length > 3 && lower.endsWith("mun")) return lower[0].toUpperCase() + lower.slice(1, -3) + "MUN";
  if (!isFirst && SMALL_WORDS.has(lower)) return lower;
  return lower[0].toUpperCase() + lower.slice(1);
}

export function titleCase(input: string): string {
  let first = true;
  return input.replace(/[^\s/&-]+|[\s/&-]+/g, (tok) => {
    if (/^[\s/&-]+$/.test(tok)) return tok;
    const out = titleWord(tok, first);
    first = false;
    return out;
  });
}
