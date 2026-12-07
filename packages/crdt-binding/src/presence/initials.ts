// The letters a name tab shows for a person.

const ARABIC_SCRIPT =
  /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;

/**
 * The letters a name tab shows for a person: one letter for Arabic-script names (avoiding
 * cursive letter fusion) and up to two upper-cased letters otherwise ("Dana Reyes" → "DR", "محمد العتيبي" → "م").
 */
export function initialsOf(name: string): string {
  const words = name.split(/\s+/).filter((word) => word !== "");
  if (words.length === 0) return "";
  const first = Array.from(words[0]!)[0] ?? "";
  if (ARABIC_SCRIPT.test(first)) return first;
  const second = words[1] !== undefined ? (Array.from(words[1])[0] ?? "") : "";
  if (second === "" || ARABIC_SCRIPT.test(second)) return first.toUpperCase();
  return `${first}${second}`.toUpperCase();
}
