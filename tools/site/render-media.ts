// The static site shares five localised landing cards and one demo.
// Render to a separate directory. Archival inputs stay untouched across revisions.
import { mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { LOCALE_META, SITE_LOCALES } from "./locale-seo.ts";
import type { PageId, SiteLocaleId } from "./locale-seo.ts";

const repo = resolve(import.meta.dir, "../..");
const site = join(repo, "site");
const fonts = pathToFileURL(join(site, "fonts")).href;
const common = `
  @font-face{font-family:Inter;src:url("${fonts}/inter-var.woff2");font-weight:100 900}
  @font-face{font-family:Courier;src:url("${fonts}/courier-prime-400.woff2")}
  @font-face{font-family:Courier;src:url("${fonts}/courier-prime-700.woff2");font-weight:700}
  @font-face{font-family:Plex;src:url("${fonts}/ibm-plex-sans-arabic-700.woff2");font-weight:700}
  @font-face{font-family:Vazir;src:url("${fonts}/vazirmatn-arabic-var.woff2");font-weight:100 900}
  *{margin:0;box-sizing:border-box}
  body{--accent:#ff8c38;background:#0c0d0f;color:#f9f8f5;font-family:Inter;overflow:hidden;height:100vh}
  header{display:flex;align-items:baseline;gap:2px;font:680 48px/1 Inter;letter-spacing:-2px}
  header svg{height:.735em}
  em{color:var(--accent);font-style:normal}
`;

async function run(cmd: string[]) {
  const process = Bun.spawn(cmd, {
    cwd: join(repo, "e2e"),
    stdout: "inherit",
    stderr: "inherit",
  });
  if ((await process.exited) !== 0)
    throw new Error(`${cmd[0]} did not complete`);
}

async function render(prefix: string, size: string, body: string) {
  const html = `${prefix}.html`;
  await Bun.write(
    html,
    `<!doctype html><meta charset="utf-8"><style>${common}</style>${body}
    <script>document.fonts.ready.then(() => document.body.classList.add("ready"))</script>`,
  );
  await run([
    "bun",
    "--bun",
    "playwright",
    "screenshot",
    "--viewport-size",
    size,
    "--wait-for-selector",
    "body.ready",
    pathToFileURL(html).href,
    `${prefix}.png`,
  ]);
}

// The native PNG description stays readable offline, including on Arabic and Persian cards.
function describe(png: Buffer, alt: string): Buffer {
  const data = Buffer.from(`iTXtDescription\0\0\0\0\0${alt}`);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length - 4);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(Bun.hash.crc32(data));
  return Buffer.concat([
    png.subarray(0, -12),
    length,
    data,
    crc,
    png.subarray(-12),
  ]);
}

async function card(
  dir: string,
  loc: SiteLocaleId,
  mark: string,
  page: PageId = "index",
): Promise<string> {
  const html = await Bun.file(
    join(site, loc === "en" ? "" : loc, `${page}.html`),
  ).text();
  let alt = "";
  let label = "";
  await new HTMLRewriter()
    .on('meta[property="og:image:alt"]', {
      element: (el) => void (alt = el.getAttribute("content")!),
    })
    .on('[data-i18n="hero.slug"]', { text: (t) => void (label += t.text) })
    .transform(new Response(html))
    .text();
  const [a, b] = alt.split(". ", 2);
  if (page === "compare") label = "VENDOR SOURCES";
  if (page === "design-system") label = "DESIGN SYSTEM";
  if (!a || !b || !label || (page === "index" && !b.includes("PDF")))
    throw new Error(`Check ${loc} card copy`);
  const prefix = join(
    dir,
    page !== "index" ? `og-${page}` : loc === "en" ? "og" : `og-${loc}`,
  );
  const rtl = LOCALE_META[loc].dir === "rtl";
  const size =
    page === "design-system"
      ? 72
      : { en: 86, fr: 66, es: 57, ar: 74, fa: 79 }[loc];
  const paper = {
    index: `
      <aside><b>The Last Ferry</b><span>1.</span></aside>
      <p>EXT. FERRY PIER - NIGHT</p>
      <p>A paper lantern bobs in the black water. LEA, still in her wedding dress, holds a coil of wet rope.</p>
      <div><b>LEA</b>How long until the last ferry?</div>
      <div><b>NICO</b><mark>Two minutes.</mark></div>
      <p>The lantern goes out. Across the channel, a single light answers.</p>`,
    compare: `
      <aside><b>Feature comparison</b><span>2026</span></aside>
      <section><b>08</b> Screenwriting apps</section>
      <section><b>01</b> Document editor</section>
      <section><b>02</b> Newsroom systems</section>
      <p><mark>Checked 28 November 2026</mark></p>`,
    "design-system": `
      <aside><b>Studio type</b><span>EN FR ES AR FA</span></aside>
      <section><b>Aa</b> English, français, español</section>
      <section lang="ar"><b>أب</b> العربية</section>
      <section lang="fa"><b>پژ</b> فارسی</section>
      <p class="swatches"></p>`,
  }[page];
  await render(
    prefix,
    "1200,630",
    `
    <style>
      body{background:
        radial-gradient(ellipse at ${rtl ? "14%" : "86%"} 50%, #6e391e 0%, #2a1e17 28%, transparent 55%),
        #0c0d0f}
      main{position:absolute;inset:0;padding:68px 64px;display:flex;flex-direction:column;align-items:flex-start;justify-content:space-between}
      h1{font:730 ${size}px/${rtl ? 1.38 : 1.08} ${loc === "ar" ? "Plex,Inter" : loc === "fa" ? "Vazir,Inter" : "Inter"};letter-spacing:${rtl ? 0 : "-.058em"}}
      footer{display:flex;align-items:center;gap:15px;font:680 19px/1.4 Inter,Plex,Vazir;letter-spacing:${rtl ? 0 : ".08em"}}
      footer::before{content:"";width:47px;height:3px;background:var(--accent)}
      article{position:absolute;top:58px;${rtl ? "left" : "right"}:61px;width:475px;height:518px;background:#fdfbf5;color:#201d1a;padding:42px 36px;font:19px/1.22 Courier;transform:rotate(${rtl ? "-" : ""}3deg);box-shadow:0 20px 40px #0005}
      article::before,article::after{content:"";position:absolute;inset:0;z-index:-1;background:#d9cebe}
      article::before{transform:rotate(${rtl ? "" : "-"}10deg);box-shadow:0 15px 40px #0007;background:var(--accent)}
      article::after{background:#fdfbf5;box-shadow:0 3px 18px #0003}
      aside{display:flex;justify-content:space-between;padding-bottom:15px;border-bottom:1px solid #cbc6bd;color:#666059;letter-spacing:.03em}
      p{margin-top:23px}p:nth-of-type(1){font-weight:bold}
      div{padding-left:62px;margin-top:22px}
      div b{display:block;margin-left:102px}
      mark{background:#ffd096;padding:3px 1px}
      section{display:flex;align-items:center;gap:22px;height:100px;border-bottom:1px solid #cbc6bd;font:580 25px Inter;letter-spacing:-.04em}
      section b{font-size:55px;letter-spacing:-.06em}
      section[lang]{font:700 36px Plex;letter-spacing:0}
      section[lang=fa]{font-family:Vazir}
      section[lang] b{letter-spacing:0}
      .swatches{height:38px;background:linear-gradient(90deg,#201d1a 25%,var(--accent) 25% 50%,#8daeff 50% 75%,#f0c446 75%)}
    </style>
    <main dir="${LOCALE_META[loc].dir}">
      ${mark}
      <h1>${Bun.escapeHTML(a)}.<br><em>${Bun.escapeHTML(b)}.</em></h1>
      <footer>${Bun.escapeHTML(label.trim())}</footer>
    </main>
    <article>${paper}</article>`,
  );
  const file = Bun.file(`${prefix}.png`);
  await Bun.write(file, describe(Buffer.from(await file.bytes()), alt));
  return `${a}. ${b}.`;
}

async function demo(
  dir: string,
  source: string,
  mark: string,
  headline: string,
) {
  const vtt = await Bun.file(join(site, "media/demo-recording.vtt")).text();
  const cues = vtt.trim().split("\n\n").slice(1);
  const inputs: string[] = [];
  const filters = [
    "[0:v]trim=end_frame=3030,tpad=stop_mode=clone:stop=120,settb=1/30,setpts=N[base]",
  ];
  let previous = "base";
  for (const [i, cue] of [0, 6, 7].entries()) {
    const prefix = join(dir, `cue${cue}`);
    const [times, text] = cues[cue]!.split("\n");
    const [start, end] = times!
      .split(" --> ")
      .map((t) => Math.round(30 * Number(t.slice(3))));
    const length = end! - start!;
    await render(
      prefix,
      "1280,60",
      `<style>body{background:#111317;display:grid;place-items:center;font:500 23px/1.15 Inter;color:#f4f5f9}</style>${Bun.escapeHTML(text!)}`,
    );
    inputs.push("-framerate", "30", "-loop", "1", "-i", `${prefix}.png`);
    const ix = i + 1;
    filters.push(
      `[${ix}:v]trim=end_frame=${length},scale=out_color_matrix=bt709,format=yuv420p,fade=t=in:n=5:color=0x111317,fade=t=out:s=${length - 5}:n=5:color=0x111317,setpts=PTS+${start}/(30*TB)[cap${ix}]`,
      `[${previous}][cap${ix}]overlay=320:842:enable='between(n,${start},${end! - 1})'[out${ix}]`,
    );
    previous = `out${ix}`;
  }
  const title = join(dir, "title");
  await render(
    title,
    "1920,928",
    `
    <style>
      body{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:46px;
        background:radial-gradient(ellipse at 50% 42%,#2f2117,transparent 46%),#0c0d0f}
      header{font-size:74px;letter-spacing:-3px}
      h1{font:720 98px/1.1 Inter;letter-spacing:-.055em}
      p{font:500 31px Inter;color:#e2dede}
      small{font:26px Courier;color:#c9c3bd}
    </style>
    ${mark}
    <h1>${headline.replace(". ", ". <em>")}</em></h1>
    <p>Free and open source · Mac, Windows and Linux</p>
    <small>hmarzban.github.io/manent</small>`,
  );
  inputs.push("-framerate", "30", "-loop", "1", "-i", `${title}.png`);
  filters.push(
    "[4:v]trim=end_frame=120,scale=out_color_matrix=bt709,format=yuva420p,fade=t=in:n=24:alpha=1,setpts=PTS+101/TB[title]",
    `[${previous}][title]overlay[final]`,
  );
  const out = join(dir, "demo-recording");
  for (const ext of ["mp4", "webm"]) {
    const codec =
      ext === "mp4"
        ? [
            "-c:v",
            "libx264",
            "-crf",
            "22",
            "-preset",
            "slow",
            "-movflags",
            "+faststart",
          ]
        : [
            "-c:v",
            "libvpx-vp9",
            "-crf",
            "31",
            "-b:v",
            "0",
            "-row-mt",
            "1",
            "-cpu-used",
            "2",
            "-tile-columns",
            "2",
            "-g",
            "240",
            "-tune-content",
            "screen",
          ];
    await run([
      "ffmpeg",
      "-v",
      "error",
      "-y",
      "-i",
      join(source, `demo-recording.${ext}`),
      ...inputs,
      "-filter_complex",
      filters.join(";"),
      "-map",
      "[final]",
      "-map",
      "0:a:0",
      "-c:a",
      "copy",
      ...codec,
      "-pix_fmt",
      "yuv420p",
      "-r",
      "30",
      "-colorspace",
      "bt709",
      "-metadata",
      `title=${headline}`,
      `${out}.${ext}`,
    ]);
  }
  const frame = join(dir, "poster.png");
  await run([
    "ffmpeg",
    "-v",
    "error",
    "-y",
    "-ss",
    "35",
    "-i",
    `${out}.mp4`,
    "-frames:v",
    "1",
    frame,
  ]);
  await run(["cwebp", "-quiet", "-q", "90", frame, "-o", `${out}-poster.webp`]);
}

if (import.meta.main) {
  const [output, sources] = Bun.argv.slice(2);
  if (!output)
    throw new Error(
      "Usage: bun tools/site/render-media.ts <scratch directory> [original demo directory]",
    );
  const dir = resolve(output);
  if (
    dir === site ||
    dir.startsWith(`${site}/`) ||
    (sources && dir === resolve(sources))
  )
    throw new Error("Use a separate output directory");
  await mkdir(dir, { recursive: true });
  const index = await Bun.file(join(site, "index.html")).text();
  const logo = index
    .slice(index.indexOf('<a class="brand brand-ligature"'))
    .match(/<svg[\s\S]*?<\/svg/)![0];
  const mark = `<header dir="ltr">${logo}>anent</header>`;
  for (const loc of SITE_LOCALES) {
    const headline = await card(dir, loc, mark);
    if (loc === "en" && sources)
      await demo(dir, resolve(sources), mark, headline);
  }
  await card(dir, "en", mark, "compare");
  await card(dir, "en", mark, "design-system");
}
