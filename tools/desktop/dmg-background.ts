// Generates apps/desktop/assets/dmg-background.tiff (@1x + @2x multi-representation TIFF)
// for Manent's macOS .dmg Finder window, following ADR 0078 brand geometry and palette.
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

/** Logical point geometry of the macOS DMG Finder window and icon drop targets. */
export const DMG_LAYOUT = Object.freeze({
  width: 660,
  height: 420,
  titlebarHeight: 28,
  windowLeft: 180,
  windowTop: 140,
  iconSize: 104,
  textSize: 13,
  appPosition: Object.freeze({ x: 186, y: 174 }),
  applicationsPosition: Object.freeze({ x: 474, y: 174 }),
  backgroundFile: "background.tiff",
  backgroundDir: ".background",
});

/** Builds the ADR 0078 studio-grade DMG backdrop SVG at logical 660x420 coordinates. */
export function buildDmgBackgroundSvg(): string {
  const { width, height, appPosition, applicationsPosition } = DMG_LAYOUT;
  const cxLeft = appPosition.x;
  const cxRight = applicationsPosition.x;
  const cxMid = Math.round((cxLeft + cxRight) / 2);
  const cradleTop = 108;
  const cradleWidth = 176;
  const cradleHeight = 178;
  const arrowY = 186;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" fill="none">
  <defs>
    <radialGradient id="studio-glow" cx="50%" cy="18%" r="72%">
      <stop offset="0%" stop-color="#1A1D24" />
      <stop offset="55%" stop-color="#101216" />
      <stop offset="100%" stop-color="#0C0D0F" />
    </radialGradient>
    <radialGradient id="amber-halo" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#FF8C38" stop-opacity="0.22" />
      <stop offset="100%" stop-color="#FF8C38" stop-opacity="0" />
    </radialGradient>
    <linearGradient id="track-line" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#2E323D" stop-opacity="0.25" />
      <stop offset="50%" stop-color="#FF8C38" stop-opacity="0.7" />
      <stop offset="100%" stop-color="#FF8C38" stop-opacity="0.95" />
    </linearGradient>
    <linearGradient id="cradle-fill" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#171A21" />
      <stop offset="100%" stop-color="#111318" />
    </linearGradient>
    <linearGradient id="drop-fill" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#1C1A19" />
      <stop offset="100%" stop-color="#131419" />
    </linearGradient>
  </defs>

  <!-- Dateline Obsidian studio backdrop -->
  <rect width="${width}" height="${height}" fill="url(#studio-glow)" />

  <!-- Subtle architectural corner frame (leaves bottom clearance above macOS Finder's ~24 pt Path Bar) -->
  <rect x="16.5" y="16.5" width="${width - 33}" height="${height - 56}" rx="16" stroke="#22252E" stroke-width="1" />

  <!-- Top brand lockup: Bound "M" badge + Manent wordmark -->
  <g transform="translate(218 36)">
    <rect x="0" y="0" width="30" height="30" rx="7" fill="#FDFCFA" />
    <g transform="translate(2.5 2.5) scale(0.78125)">
      <path fill="#1F1D1A" d="M7.5 8.5H10.7C11 8.5 11.3 8.65 11.5 8.95L16.2 15.8L19.6 10.8C19.8 10.5 20.2 10.65 20.2 11V15.3C20.2 15.5 20.1 15.7 19.95 15.9L16.9 20.1C16.7 20.35 16.45 20.45 16.2 20.45C15.95 20.45 15.7 20.35 15.5 20.1L10.7 13.4V22.5C10.7 23.05 10.25 23.5 9.7 23.5H7.5C6.95 23.5 6.5 23.05 6.5 22.5V9.5C6.5 8.95 6.95 8.5 7.5 8.5Z" />
      <rect fill="#2450BE" x="21.9" y="8.5" width="3.6" height="15" rx="0.9" />
    </g>
    <text x="41" y="21.5" fill="#F5F3EE" font-family="SF Pro Display, Inter, -apple-system, Helvetica Neue, sans-serif" font-size="19" font-weight="600" letter-spacing="-0.3">Manent</text>
    <rect x="118" y="6.5" width="104" height="18" rx="9" fill="#171920" stroke="#2D313D" stroke-width="1" />
    <text x="170" y="18.8" text-anchor="middle" fill="#FF8C38" font-family="SF Mono, ui-monospace, Menlo, monospace" font-size="8.5" font-weight="600" letter-spacing="1.1">DESKTOP STUDIO</text>
  </g>

  <!-- Subtle hairline divider under header -->
  <line x1="48" y1="84" x2="${width - 48}" y2="84" stroke="#1E212A" stroke-width="1" />

  <!-- Left cradle: Manent.app source slot -->
  <rect x="${cxLeft - cradleWidth / 2}" y="${cradleTop}" width="${cradleWidth}" height="${cradleHeight}" rx="22" fill="url(#cradle-fill)" stroke="#2A2E39" stroke-width="1.25" />

  <!-- Right cradle: Applications drop target -->
  <rect x="${cxRight - cradleWidth / 2}" y="${cradleTop}" width="${cradleWidth}" height="${cradleHeight}" rx="22" fill="url(#drop-fill)" stroke="#FF8C38" stroke-opacity="0.58" stroke-width="1.5" stroke-dasharray="6 5" />

  <!-- Directional transfer cue -->
  <circle cx="${cxMid}" cy="${arrowY}" r="36" fill="url(#amber-halo)" />
  <line x1="${cxLeft + cradleWidth / 2 + 10}" y1="${arrowY}" x2="${cxMid - 23}" y2="${arrowY}" stroke="url(#track-line)" stroke-width="1.5" stroke-linecap="round" />
  <line x1="${cxMid + 23}" y1="${arrowY}" x2="${cxRight - cradleWidth / 2 - 10}" y2="${arrowY}" stroke="url(#track-line)" stroke-width="1.5" stroke-linecap="round" />
  <circle cx="${cxMid}" cy="${arrowY}" r="22" fill="#171921" stroke="#FF8C38" stroke-opacity="0.65" stroke-width="1.4" />
  <path d="M${cxMid - 9} ${arrowY} H${cxMid + 8} M${cxMid + 2} ${arrowY - 6} L${cxMid + 9} ${arrowY} L${cxMid + 2} ${arrowY + 6}" stroke="#FF8C38" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />

  <!-- Archival Paper label beds so Finder's black filenames keep 16:1+ contrast in macOS Dark & Light appearances -->
  <rect x="${cxLeft - 56}" y="232" width="112" height="24" rx="7" fill="#F4F1EA" fill-opacity="0.96" />
  <rect x="${cxRight - 58}" y="232" width="116" height="24" rx="7" fill="#F4F1EA" fill-opacity="0.96" />

  <!-- Bottom clear instructions -->
  <text x="${width / 2}" y="324" text-anchor="middle" fill="#F5F3EE" font-family="SF Pro Text, Inter, -apple-system, Helvetica Neue, sans-serif" font-size="14" font-weight="600" letter-spacing="-0.1">Drag Manent into Applications to install</text>
  <text x="${width / 2}" y="346" text-anchor="middle" fill="#9E9B95" font-family="SF Pro Text, Inter, -apple-system, Helvetica Neue, sans-serif" font-size="11.5" font-weight="400">Then eject this disk image and open Manent from Applications</text>
</svg>
`;
}

async function runTool(cmd: string[]): Promise<void> {
  const proc = Bun.spawn(cmd, {
    stdio: ["ignore", "ignore", "pipe"],
  });
  const stderr = await new Response(proc.stderr).text();
  const code = await proc.exited;
  if (code !== 0)
    throw new Error(`${cmd[0]} exited with ${code}: ${stderr.trim()}`);
}

/** Renders the @1x and @2x PNGs and combines them into a Retina multi-rep TIFF. */
export async function generateDmgBackground(root: string): Promise<string> {
  const rsvg = Bun.which("rsvg-convert");
  const tiffutil = Bun.which("tiffutil");
  if (rsvg === null)
    throw new Error("rsvg-convert is required to render dmg-background.tiff");
  if (tiffutil === null)
    throw new Error("tiffutil is required to build Retina dmg-background.tiff");

  const assetsDir = join(root, "apps/desktop/assets");
  const outPath = join(assetsDir, "dmg-background.tiff");
  await mkdir(assetsDir, { recursive: true });

  const scratch = await mkdtemp(join(tmpdir(), "manent-dmg-bg-"));
  try {
    const svgPath = join(scratch, "dmg-background.svg");
    const png1x = join(scratch, "bg-1x.png");
    const png2x = join(scratch, "bg-2x.png");
    await writeFile(svgPath, buildDmgBackgroundSvg(), "utf8");

    await Promise.all([
      runTool([
        rsvg,
        "-w",
        String(DMG_LAYOUT.width),
        "-h",
        String(DMG_LAYOUT.height),
        "-o",
        png1x,
        svgPath,
      ]),
      runTool([
        rsvg,
        "-w",
        String(DMG_LAYOUT.width * 2),
        "-h",
        String(DMG_LAYOUT.height * 2),
        "-o",
        png2x,
        svgPath,
      ]),
    ]);

    await runTool([tiffutil, "-cathidpicheck", png1x, png2x, "-out", outPath]);
    return outPath;
  } finally {
    await rm(scratch, { recursive: true, force: true });
  }
}

if (import.meta.main) {
  const out = await generateDmgBackground(join(import.meta.dir, "../.."));
  console.log(`Wrote ${out}`);
}
