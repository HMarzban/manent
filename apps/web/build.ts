// Builds the web app to static files; run directly, it builds to MANENT_WEB_DIR (apps/web/dist when unset),
// the directory the server serves, in the test flavour when MANENT_FLAVOUR=test.

import {
  copyFile,
  mkdir,
  readdir,
  readFile,
  rm,
  writeFile,
} from "node:fs/promises";
import { join, relative, resolve } from "node:path";
import type { BuildMetafile } from "bun";
import tailwind from "bun-plugin-tailwind";
import { BOOT_SCRIPT, bootScriptHash } from "./src/boot/boot-script.ts";
import { renderBenchmarkReportHtml } from "./src/build/benchmark-html.ts";
import { rewriteGroupHasSelectors } from "./src/build/css-selectors.ts";
import {
  allBuildEntries,
  buildId,
  precacheEntries,
  warmAssetUrls,
} from "./src/sw/manifest.ts";
import type { BuiltOutput, PrecacheEntry } from "./src/sw/manifest.ts";

const REPO_ROOT = join(import.meta.dir, "../..");
const PUBLIC_DIR = join(import.meta.dir, "public");
const ROOT_MANIFEST = join(REPO_ROOT, "package.json");
const UNVERSIONED = "0.0.0";
const DATA_WOFF2 = new RegExp("data:font/woff2;base64,([A-Za-z0-9+/=]+)", "g");
const FONT_FACE_BLOCK = new RegExp("@font-face\\{[^}]+\\}", "g");
const PERSIAN_FONT_FACE = new RegExp(
  "font-family\\s*:\\s*[\"']?Vazirmatn(?:\\s+Variable)?[\"']?",
  "i",
);
const ARABIC_FONT_FACE = new RegExp(
  "font-family\\s*:\\s*[\"']?IBM Plex Sans Arabic[\"']?|unicode-range\\s*:[^;]*U\\+0?600-",
  "i",
);
const COLOR_SCHEME_META = new RegExp('<meta\\s+name="color-scheme"[^>]*>');
export const LOCALE_INPUTS = [
  "packages/i18n/src/locales/",
  "packages/ui/src/locales/",
] as const;
export const ON_DEMAND_INPUTS = [
  "pdfjs-dist/",
  "packages/formats/",
  "packages/demo/src/locales/",
  ...LOCALE_INPUTS,
] as const;

const sha256Short = (bytes: Uint8Array): string =>
  new Bun.CryptoHasher("sha256").update(bytes).digest("hex").slice(0, 8);

/** Rewrites universal `group-has` selectors and extracts base64 `.woff2` fonts (tagging Persian/Arabic fonts for Tier-2 warming). */
async function postProcessCss(
  outDir: string,
  cssPaths: readonly string[],
): Promise<{ outputs: BuiltOutput[]; warmUrls: string[] }> {
  const emitted = new Map<string, BuiltOutput>();
  const warmUrls = new Set<string>();
  const extract = (encoded: string, tier2Tag: "fa" | "ar" | null): string => {
    const bytes = Uint8Array.from(Buffer.from(encoded, "base64"));
    const prefix = tier2Tag === null ? "font-" : `font-${tier2Tag}-`;
    const name = `${prefix}${sha256Short(bytes)}.woff2`;
    if (!emitted.has(name))
      emitted.set(name, { path: join(outDir, name), bytes });
    if (tier2Tag !== null) warmUrls.add(`/${name}`);
    return `/${name}`;
  };
  for (const cssPath of cssPaths) {
    const css = await readFile(cssPath, "utf8");
    const rewritten = rewriteGroupHasSelectors(css)
      .replace(FONT_FACE_BLOCK, (block) => {
        const tag = PERSIAN_FONT_FACE.test(block)
          ? "fa"
          : ARABIC_FONT_FACE.test(block)
            ? "ar"
            : null;
        return block.replace(DATA_WOFF2, (_m, e: string) => extract(e, tag));
      })
      .replace(DATA_WOFF2, (_m, e: string) => extract(e, null));
    if (rewritten !== css) await writeFile(cssPath, rewritten);
  }
  await Promise.all(
    [...emitted.values()].map(({ path, bytes }) => writeFile(path, bytes)),
  );
  return { outputs: [...emitted.values()], warmUrls: [...warmUrls].toSorted() };
}

const hasInputMarker = (
  out: BuildMetafile["outputs"][string],
  markers: readonly string[],
): boolean =>
  markers.some((m) => out.entryPoint?.includes(m)) ||
  Object.keys(out.inputs).some((i) => markers.some((m) => i.includes(m)));

/** Root-relative URLs of on-demand chunks excluded from Tier-1 precaching, plus priority-warmed locale chunks. */
function onDemandAssetUrls(
  metafile: BuildMetafile,
  inkWorkerPaths: readonly string[],
  outDir: string,
): { exclude: Set<string>; priority: Set<string> } {
  const outputs = Object.entries(metafile.outputs);
  const byName = new Map(outputs);
  const requiredStatic = new Set<string>();
  const queue = outputs
    .filter(
      ([name, out]) =>
        name.endsWith(".js") &&
        (out.entryPoint?.endsWith("index.html") === true ||
          out.entryPoint?.endsWith("services/person-editor.ts") === true),
    )
    .map(([name]) => name);
  for (const name of queue) {
    if (requiredStatic.has(name)) continue;
    requiredStatic.add(name);
    for (const imp of byName.get(name)?.imports ?? [])
      if (imp.kind === "import-statement") queue.push(imp.path);
  }
  const exclude = new Set<string>(
    inkWorkerPaths.map((p) => `/${relative(outDir, p).replaceAll("\\", "/")}`),
  );
  const priority = new Set<string>();
  for (const [name, out] of outputs) {
    if (!name.endsWith(".js") || requiredStatic.has(name)) continue;
    const url = `/${name.replace(/^\.\//, "")}`;
    if (hasInputMarker(out, ON_DEMAND_INPUTS)) exclude.add(url);
    if (hasInputMarker(out, LOCALE_INPUTS)) priority.add(url);
  }
  return { exclude, priority };
}

/** Reads the root manifest's version, or UNVERSIONED when it names none. */
async function readVersion(): Promise<string> {
  const m: unknown = JSON.parse(await readFile(ROOT_MANIFEST, "utf8"));
  const v = typeof m === "object" && m !== null ? Reflect.get(m, "version") : 0;
  return typeof v === "string" ? v : UNVERSIONED;
}

/** Puts the boot script first in the page's head, so it runs before anything is drawn. */
async function insertBootScript(outDir: string): Promise<void> {
  const page = join(outDir, "index.html");
  const html = await readFile(page, "utf8");
  if (!html.includes("<head>"))
    throw new RangeError(`the built page has no <head>: ${page}`);
  await writeFile(
    page,
    html.replace("<head>", `<head><script>${BOOT_SCRIPT}</script>`),
  );
}

const PWA_HEAD_LINKS =
  '<link rel="manifest" href="/manifest.webmanifest" />' +
  '<link rel="icon" type="image/svg+xml" href="/icons/icon.svg" />' +
  '<link rel="apple-touch-icon" sizes="180x180" href="/icons/apple-touch-icon.png" />';

/** Inserts `<meta name="manent-build" ...>` and PWA links right after `<meta name="color-scheme" ...>`. */
async function insertBuildMetaTag(
  outDir: string,
  id: string,
): Promise<Uint8Array> {
  const page = join(outDir, "index.html");
  const html = await readFile(page, "utf8");
  if (!COLOR_SCHEME_META.test(html))
    throw new RangeError(`the built page has no color-scheme meta: ${page}`);
  const meta = `<meta name="manent-build" content="${id}" />${PWA_HEAD_LINKS}`;
  await writeFile(
    page,
    html.replace(COLOR_SCHEME_META, (m) => `${m}${meta}`),
  );
  return Bun.file(page).bytes();
}

/** Copies `apps/web/public/manifest.webmanifest` and `apps/web/public/icons/*` into `outDir`. */
async function copyPublicAssets(outDir: string): Promise<BuiltOutput[]> {
  const copy = async (rel: string): Promise<BuiltOutput> => {
    const bytes = await Bun.file(join(PUBLIC_DIR, rel)).bytes();
    const path = join(outDir, rel);
    await writeFile(path, bytes);
    return { path, bytes };
  };
  await mkdir(join(outDir, "icons"), { recursive: true });
  const icons = (await readdir(join(PUBLIC_DIR, "icons"))).toSorted();
  return Promise.all([
    copy("manifest.webmanifest"),
    ...icons.map((n) => copy(`icons/${n}`)),
  ]);
}

/** Bundles the Ink compile and live-story worker in memory and returns its hashed filename and bytes. */
async function buildInkWorker(): Promise<
  { ok: true; name: string; bytes: Uint8Array } | { ok: false; logs: string[] }
> {
  const built = await Bun.build({
    entrypoints: [join(import.meta.dir, "src/ink/compile.worker.ts")],
    format: "iife",
    minify: true,
    target: "browser",
    sourcemap: "none",
    define: {
      "process.env.NODE_ENV": '"production"',
      "import.meta.url": "self.location.href",
    },
  });
  if (!built.success)
    return { ok: false, logs: built.logs.map((log) => log.message) };
  const artifact = built.outputs[0];
  if (artifact === undefined)
    return { ok: false, logs: ["the Ink worker build produced no output"] };
  const bytes = new Uint8Array(await artifact.arrayBuffer());
  return {
    ok: true,
    name: `ink-compile-${sha256Short(bytes)}.worker.js`,
    bytes,
  };
}

/** Bundles the service worker to `<outDir>/sw.js` with the precache list, build ID, and warm list compiled in. */
async function buildWorker(
  outDir: string,
  entries: readonly PrecacheEntry[],
  id: string,
  warmEntries: readonly string[],
): Promise<Bun.BuildOutput> {
  return Bun.build({
    entrypoints: [join(import.meta.dir, "src/sw/worker.ts")],
    outdir: outDir,
    naming: "sw.js",
    minify: true,
    target: "browser",
    sourcemap: "none",
    define: {
      "process.env.NODE_ENV": '"production"',
      "self.__SW_MANIFEST": JSON.stringify(entries),
      "self.__BUILD_ID": JSON.stringify(id),
      "self.__WARM_MANIFEST": JSON.stringify(warmEntries),
    },
  });
}

const isEnoent = (error: unknown): boolean =>
  error instanceof Error && "code" in error && error.code === "ENOENT";

/** Emits `/benchmark-report.html` and copies any published raw benchmark JSON files into `outDir/runs/`. */
async function publishBenchmarkReport(outDir: string): Promise<void> {
  let report: string | null = null;
  try {
    report = await readFile(
      join(REPO_ROOT, "docs/benchmark/report.md"),
      "utf8",
    );
  } catch (error) {
    if (!isEnoent(error)) throw error;
  }
  await writeFile(
    resolve(outDir, "benchmark-report.html"),
    renderBenchmarkReportHtml(report),
  );
  const runsSrc = join(REPO_ROOT, "docs/benchmark/runs");
  let names: string[];
  try {
    names = await readdir(runsSrc);
  } catch (error) {
    if (isEnoent(error)) return;
    throw error;
  }
  const jsonFiles = names.filter((name) => name.endsWith(".json"));
  if (jsonFiles.length === 0) return;
  const runsDest = resolve(outDir, "runs");
  await mkdir(runsDest, { recursive: true });
  await Promise.all(
    jsonFiles.map((n) => copyFile(join(runsSrc, n), join(runsDest, n))),
  );
}

/** Builds the web app to static files (`files` relative to `outDir`, `sw.js` last). */
export async function buildWeb(options: {
  outDir: string;
  flavour: "production" | "test";
}): Promise<
  | { ok: true; files: string[]; metafile: BuildMetafile }
  | { ok: false; logs: string[] }
> {
  const { outDir, flavour } = options;
  const inkWorker = await buildInkWorker();
  if (!inkWorker.ok) return inkWorker;

  await rm(outDir, { recursive: true, force: true });
  const result = await Bun.build({
    entrypoints: [join(import.meta.dir, "src/index.html")],
    outdir: outDir,
    plugins: [tailwind],
    minify: true,
    target: "browser",
    sourcemap: "linked",
    publicPath: "/",
    splitting: true,
    minChunkSize: 16384,
    metafile: true,
    define: {
      "process.env.NODE_ENV": '"production"',
      MANENT_FLAVOUR: JSON.stringify(flavour),
      MANENT_VERSION: JSON.stringify(await readVersion()),
      MANENT_INK_WORKER_URL: JSON.stringify(`/${inkWorker.name}`),
    },
  });
  if (!result.success)
    return { ok: false, logs: result.logs.map((log) => log.message) };
  if (result.metafile === undefined)
    return { ok: false, logs: ["the build wrote no metafile"] };

  await insertBootScript(outDir);
  const { outputs: extractedFonts, warmUrls: warmFontUrls } =
    await postProcessCss(
      outDir,
      result.outputs.map((o) => o.path).filter((p) => p.endsWith(".css")),
    );
  const inkWorkerPath = join(outDir, inkWorker.name);
  await writeFile(inkWorkerPath, inkWorker.bytes);
  const publicAssets = await copyPublicAssets(outDir);
  const written: BuiltOutput[] = [
    ...(await Promise.all(
      result.outputs.map(async ({ path }) => ({
        path,
        bytes: await Bun.file(path).bytes(),
      })),
    )),
    ...extractedFonts,
    { path: inkWorkerPath, bytes: inkWorker.bytes },
    ...publicAssets,
  ];
  const id = buildId(allBuildEntries(written, outDir));
  const indexBytes = await insertBuildMetaTag(outDir, id);
  const indexPath = join(outDir, "index.html");
  for (const output of written)
    if (output.path === indexPath) output.bytes = indexBytes;

  const { exclude, priority } = onDemandAssetUrls(
    result.metafile,
    [inkWorkerPath],
    outDir,
  );
  for (const url of warmFontUrls) {
    exclude.add(url);
    priority.add(url);
  }
  const worker = await buildWorker(
    outDir,
    precacheEntries(written, outDir, { exclude }),
    id,
    warmAssetUrls(written, outDir, exclude, priority),
  );
  if (!worker.success)
    return { ok: false, logs: worker.logs.map((log) => log.message) };

  const buildMetaPath = join(outDir, "build-meta.json");
  await writeFile(
    buildMetaPath,
    `${JSON.stringify({ buildId: id, bootScriptHash: bootScriptHash() }, null, 2)}\n`,
  );
  const notices = Bun.spawnSync(
    [
      process.execPath,
      join(REPO_ROOT, "tools/notices.ts"),
      resolve(outDir, "third-party-notices.txt"),
    ],
    { cwd: REPO_ROOT },
  );
  if (notices.exitCode !== 0)
    return { ok: false, logs: [notices.stderr.toString()] };
  await publishBenchmarkReport(outDir);
  return {
    ok: true,
    files: [
      ...result.outputs.map((o) => o.path),
      ...extractedFonts.map((f) => f.path),
      inkWorkerPath,
      ...publicAssets.map((a) => a.path),
      buildMetaPath,
      ...worker.outputs.map((o) => o.path),
    ].map((path) => relative(outDir, path)),
    metafile: result.metafile,
  };
}

if (import.meta.main) {
  const outDir = resolve(
    process.env.MANENT_WEB_DIR ?? join(import.meta.dir, "dist"),
  );
  const flavour = process.env.MANENT_FLAVOUR === "test" ? "test" : "production";
  const built = await buildWeb({ outDir, flavour });
  if (!built.ok) {
    for (const log of built.logs) console.error(log);
    process.exit(1);
  }
  for (const file of built.files)
    console.log(relative(import.meta.dir, join(outDir, file)));
  console.log(`boot script: ${bootScriptHash()}`);
}
