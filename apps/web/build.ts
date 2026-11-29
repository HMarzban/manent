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
// every manifest in the repository starts at this version
const UNVERSIONED = "0.0.0";
const DATA_WOFF2 = new RegExp("data:font/woff2;base64,([A-Za-z0-9+/=]+)", "g");
const COLOR_SCHEME_META = new RegExp('<meta\\s+name="color-scheme"[^>]*>');
const ON_DEMAND_INPUTS = ["pdfjs-dist/", "packages/formats/"] as const;

const sha256Short = (bytes: Uint8Array): string =>
  new Bun.CryptoHasher("sha256").update(bytes).digest("hex").slice(0, 8);

/** Rewrites slow universal `group-has` selectors and extracts base64 `.woff2` fonts into hashed files. */
async function postProcessCss(
  outDir: string,
  cssPaths: readonly string[],
): Promise<BuiltOutput[]> {
  const emitted = new Map<string, BuiltOutput>();
  for (const cssPath of cssPaths) {
    const css = await readFile(cssPath, "utf8");
    const rewritten = rewriteGroupHasSelectors(css).replace(
      DATA_WOFF2,
      (_match, encoded: string) => {
        const bytes = Uint8Array.from(Buffer.from(encoded, "base64"));
        const name = `font-${sha256Short(bytes)}.woff2`;
        if (!emitted.has(name))
          emitted.set(name, { path: join(outDir, name), bytes });
        return `/${name}`;
      },
    );
    if (rewritten !== css) await writeFile(cssPath, rewritten);
  }
  await Promise.all(
    [...emitted.values()].map(({ path, bytes }) => writeFile(path, bytes)),
  );
  return [...emitted.values()];
}

/** Root-relative URLs of heavy on-demand chunks excluded from eager first-frame SW precaching. */
function onDemandAssetUrls(
  metafile: BuildMetafile,
  inkWorkerPaths: readonly string[],
  outDir: string,
): ReadonlySet<string> {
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
    const out = byName.get(name);
    if (out === undefined) continue;
    for (const imp of out.imports)
      if (imp.kind === "import-statement") queue.push(imp.path);
  }
  const excluded = new Set<string>(
    inkWorkerPaths.map((p) => `/${relative(outDir, p).replaceAll("\\", "/")}`),
  );
  for (const [name, out] of outputs) {
    if (!name.endsWith(".js") || requiredStatic.has(name)) continue;
    const isHeavy =
      ON_DEMAND_INPUTS.some((marker) => out.entryPoint?.includes(marker)) ||
      Object.keys(out.inputs).some((input) =>
        ON_DEMAND_INPUTS.some((marker) => input.includes(marker)),
      );
    if (isHeavy) excluded.add(`/${name.replace(/^\.\//, "")}`);
  }
  return excluded;
}

/** The root manifest's version, or UNVERSIONED when it names none. */
async function readVersion(): Promise<string> {
  const manifest: unknown = JSON.parse(await readFile(ROOT_MANIFEST, "utf8"));
  const version =
    typeof manifest === "object" && manifest !== null
      ? Reflect.get(manifest, "version")
      : undefined;
  return typeof version === "string" ? version : UNVERSIONED;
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

/** Inserts `<meta name="manent-build" ...>` and PWA manifest/icon links right after `<meta name="color-scheme" ...>`. */
async function insertBuildMetaTag(
  outDir: string,
  id: string,
): Promise<Uint8Array> {
  const page = join(outDir, "index.html");
  const html = await readFile(page, "utf8");
  if (!COLOR_SCHEME_META.test(html))
    throw new RangeError(`the built page has no color-scheme meta: ${page}`);
  const updated = html.replace(
    COLOR_SCHEME_META,
    (match) =>
      `${match}<meta name="manent-build" content="${id}" />${PWA_HEAD_LINKS}`,
  );
  await writeFile(page, updated);
  return Bun.file(page).bytes();
}

/** Copies `apps/web/public/manifest.webmanifest` and `apps/web/public/icons/*` into `outDir`. */
async function copyPublicAssets(outDir: string): Promise<BuiltOutput[]> {
  const manifestBytes = await Bun.file(
    join(PUBLIC_DIR, "manifest.webmanifest"),
  ).bytes();
  const manifestDest = join(outDir, "manifest.webmanifest");
  await writeFile(manifestDest, manifestBytes);

  const iconsSrcDir = join(PUBLIC_DIR, "icons");
  const iconsDestDir = join(outDir, "icons");
  await mkdir(iconsDestDir, { recursive: true });
  const iconNames = (await readdir(iconsSrcDir)).toSorted();
  const iconOutputs = await Promise.all(
    iconNames.map(async (name): Promise<BuiltOutput> => {
      const bytes = await Bun.file(join(iconsSrcDir, name)).bytes();
      const dest = join(iconsDestDir, name);
      await writeFile(dest, bytes);
      return { path: dest, bytes };
    }),
  );
  return [{ path: manifestDest, bytes: manifestBytes }, ...iconOutputs];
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

/** Reads `docs/benchmark/report.md` when published; null before the report exists. */
async function readBenchmarkReport(): Promise<string | null> {
  try {
    return await readFile(join(REPO_ROOT, "docs/benchmark/report.md"), "utf8");
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT")
      return null;
    throw error;
  }
}

/** Copies published raw benchmark JSON files into `outDir/runs/` so `/benchmark-report.html` links resolve. */
async function copyBenchmarkRuns(outDir: string): Promise<void> {
  const runsSrc = join(REPO_ROOT, "docs/benchmark/runs");
  let names: string[];
  try {
    names = await readdir(runsSrc);
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT")
      return;
    throw error;
  }
  const jsonFiles = names.filter((name) => name.endsWith(".json"));
  if (jsonFiles.length === 0) return;
  const runsDest = resolve(outDir, "runs");
  await mkdir(runsDest, { recursive: true });
  await Promise.all(
    jsonFiles.map((name) =>
      copyFile(join(runsSrc, name), join(runsDest, name)),
    ),
  );
}

/**
 * Empties `outDir` and builds the app into it, split into chunks, with the boot script inlined,
 * the hashed Ink worker, PWA manifest and icons, then the service worker that precaches every shell
 * file of the app, then build metadata, third-party notices, and the standalone benchmark report page.
 * `files` are the outputs' paths relative to `outDir`, `sw.js` last. The test flavour also serves
 * the development screens.
 */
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
  const extractedFonts = await postProcessCss(
    outDir,
    result.outputs
      .map((output) => output.path)
      .filter((path) => path.endsWith(".css")),
  );
  const inkWorkerPath = join(outDir, inkWorker.name);
  await writeFile(inkWorkerPath, inkWorker.bytes);
  const publicAssets = await copyPublicAssets(outDir);

  // read back from disk: the page and CSS have changed since the build wrote them
  const written: BuiltOutput[] = [
    ...(await Promise.all(
      result.outputs.map(async (output) => ({
        path: output.path,
        bytes: await Bun.file(output.path).bytes(),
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

  const exclude = onDemandAssetUrls(result.metafile, [inkWorkerPath], outDir);
  const entries = precacheEntries(written, outDir, { exclude });
  const warmEntries = warmAssetUrls(written, outDir, exclude);
  const worker = await buildWorker(outDir, entries, id, warmEntries);
  if (!worker.success)
    return { ok: false, logs: worker.logs.map((log) => log.message) };

  const buildMetaPath = join(outDir, "build-meta.json");
  await writeFile(
    buildMetaPath,
    `${JSON.stringify({ buildId: id, bootScriptHash: bootScriptHash() }, null, 2)}\n`,
  );

  // a tool, so it runs as its own process: an app never imports tools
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
  await writeFile(
    resolve(outDir, "benchmark-report.html"),
    renderBenchmarkReportHtml(await readBenchmarkReport()),
  );
  await copyBenchmarkRuns(outDir);
  return {
    ok: true,
    files: [
      ...result.outputs.map((output) => output.path),
      ...extractedFonts.map((font) => font.path),
      inkWorkerPath,
      ...publicAssets.map((asset) => asset.path),
      buildMetaPath,
      ...worker.outputs.map((output) => output.path),
    ].map((path) => relative(outDir, path)),
    metafile: result.metafile,
  };
}

if (import.meta.main) {
  const outDir = process.env.MANENT_WEB_DIR
    ? resolve(process.env.MANENT_WEB_DIR)
    : join(import.meta.dir, "dist");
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
