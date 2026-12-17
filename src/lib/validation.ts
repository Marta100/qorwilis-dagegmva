// Shared (client + server) validation for guest names.

const LETTER = "\\u10D0-\\u10FF\\u1C90-\\u1CBFa-zA-Z\\u00C0-\\u024F\\u0400-\\u04FF";
const WORD = new RegExp(`^[${LETTER}]+(?:[-'’][${LETTER}]+)*$`);
const INITIAL = new RegExp(`^[${LETTER}]\\.$`); // "გ."

const VOWELS = /[აეიოუaeiouyáéíóúàèìòùäëïöüаеёиоуыэюяі]/i;

// Keyboard-mash fragments: Latin QWERTY, Russian ЙЦУКЕН and the Georgian layout.
const MASH = [
  "qwer", "wert", "erty", "rtyu", "tyui", "yuio", "uiop", "asdf", "sdfg", "dfgh", "fghj", "ghjk", "hjkl", "zxcv", "xcvb", "cvbn", "vbnm",
  "йцук", "цуке", "укен", "кенг", "фыва", "ывап", "вапр", "апро", "пролд", "ячсм", "чсми",
  "ქწერ", "წერტ", "ერტყ", "ასდფ", "სდფგ", "დფგჰ", "ფგჰჯ", "ზხცვ", "ხცვბ",
];

export type NameError = "required" | "twoWords" | "letters" | "short" | "gibberish";

/** Checks one word: letters only, at least 2 long, not repeated characters or keyboard mash. */
function checkWord(w: string): NameError | null {
  if (INITIAL.test(w)) return null;
  if (!WORD.test(w)) return "letters";
  const letters = w.replace(/[-'’]/g, "");
  if (letters.length < 2) return "short";
  const lower = letters.toLowerCase();
  if (/(.)\1\1/u.test(lower)) return "gibberish"; // "ააა", "aaa"
  if (new Set(lower).size === 1) return "gibberish"; // "აა"
  if (lower.length >= 4 && !VOWELS.test(lower)) return "gibberish"; // "xkcdq", "ბგდთ"
  if (MASH.some((m) => lower.includes(m))) return "gibberish";
  // Alternating two characters: "ababab", "აბაბაბ"
  if (lower.length >= 4 && new Set(lower).size === 2 && /^(..)\1+.?$/u.test(lower)) return "gibberish";
  return null;
}

/** Full name of the person answering: at least two real words ("სახელი გვარი"). */
export function validateFullName(raw: string): NameError | null {
  const name = raw.trim().replace(/\s+/g, " ");
  if (!name) return "required";
  const words = name.split(" ");
  if (words.length < 2) return "twoWords";
  if (words.length > 5 || name.length > 80) return "letters";
  if (new Set(words.map((w) => w.toLowerCase())).size === 1) return "gibberish"; // "ab ab"
  for (const w of words) {
    const e = checkWord(w);
    if (e) return e;
  }
  return null;
}

/** Name of an added family member: one or more real words; an age note like "(5)" is allowed. */
export function validateMemberName(raw: string): NameError | null {
  const name = raw.trim().replace(/\s+/g, " ");
  if (!name) return "required";
  if (name.length > 80) return "letters";
  const words = name.split(" ").filter((w) => !/^\(\d{1,2}\)$/.test(w));
  if (!words.length) return "letters";
  for (const w of words) {
    const e = checkWord(w);
    if (e) return e;
  }
  return null;
}

/** "gibberish" only asks the guest to double-check: a rare real name must never be blocked. */
export const isHardNameError = (e: NameError | null | undefined) => !!e && e !== "gibberish";

export function normalizeName(raw: string) {
  return raw.trim().replace(/\s+/g, " ");
}

export const IBAN_RE = /^GE\d{2}[A-Z]{2}\d{16}$/;
export function normalizeIban(raw: string) {
  return raw.replace(/\s+/g, "").toUpperCase();
}
