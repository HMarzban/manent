// One portable name policy for project ZIPs and the folders and files inside them.
const NAME_LIMIT = 120;
const BYTE_LIMIT = 200;
const REFUSED = new RegExp('[/\\\\:*?"<>|]', "g");
const DEVICE = /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i;
const TRAILING = /[. ]+$/;

function clean(name: string): string {
  let text = "";
  for (const letter of name) {
    const code = letter.charCodeAt(0);
    if (code > 0x1f && code !== 0x7f) text += letter;
  }
  const stem = text
    .normalize("NFC")
    .replace(REFUSED, "-")
    .trim()
    .replace(TRAILING, "");
  if (!stem) return "Untitled";
  return DEVICE.test(stem) || stem.startsWith(".") ? "_" + stem : stem;
}

/** Leave room for the ASCII extension and counter before checking for an existing name. */
function fit(stem: string, suffix: string): string {
  const chars = [...stem].slice(0, NAME_LIMIT - suffix.length);
  const encoder = new TextEncoder();
  while (encoder.encode(chars.join("")).length + suffix.length > BYTE_LIMIT)
    chars.pop();
  return chars.join("").replace(TRAILING, "") + suffix;
}

export function archiveName(
  name: string,
  extension: "" | ".fdx" | ".fountain" | ".json" | ".zip",
  taken?: Set<string>,
): string {
  const stem = clean(name);
  for (let n = 1; ; n++) {
    const counter =
      n === 1 ? "" : extension === ".zip" ? " (" + n + ")" : " " + n;
    const candidate = fit(stem, counter + extension);
    const key = candidate.toLowerCase();
    if (taken?.has(key)) continue;
    taken?.add(key);
    return candidate;
  }
}

/** Reserve a project filename, counting equivalent spellings as the same name. */
export function uniqueZipName(suggested: string, taken?: Set<string>): string {
  const stem = suggested.endsWith(".zip") ? suggested.slice(0, -4) : suggested;
  return archiveName(stem, ".zip", taken);
}
