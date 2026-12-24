import { afterAll, expect, test } from "bun:test";
import { basename, join } from "node:path";
import { createTempTrees } from "@manent/testkit";
import { LOCALE_INPUTS, ON_DEMAND_INPUTS, buildWeb } from "../build.ts";
import { BOOT_SCRIPT, bootScriptHash } from "../src/boot/boot-script.ts";
import { renderBenchmarkReportHtml } from "../src/build/benchmark-html.ts";

const trees = createTempTrees("manent-web-build-");
afterAll(() => trees.removeAll());

type Built = Awaited<ReturnType<typeof buildWeb>>;

interface Chunk {
  name: string;
  path: string;
  entry: boolean;
  entryPoint: string | null;
  /** The chunks this one imports statically, by output name. */
  imports: readonly string[];
  /** The source files in it, as the metafile names them. */
  inputs: readonly string[];
}

/** The script outputs of a build, from its metafile. */
function chunksOf(built: Built, outDir: string): Chunk[] {
  if (!built.ok) throw new TypeError(built.logs.join("\n"));
  return Object.entries(built.metafile.outputs)
    .filter(([name]) => name.endsWith(".js"))
    .map(([name, output]) => ({
      name,
      path: join(outDir, name),
      entry: output.entryPoint?.endsWith("index.html") === true,
      entryPoint: output.entryPoint ?? null,
      imports: output.imports
        .filter((i) => i.kind === "import-statement")
        .map((i) => i.path),
      inputs: Object.keys(output.inputs),
    }));
}

/** Every chunk reached by static imports from `start`. */
function staticReachOf(chunks: readonly Chunk[], start: Chunk): Chunk[] {
  const byName = new Map(chunks.map((chunk) => [chunk.name, chunk]));
  const reached: Chunk[] = [];
  const seen = new Set<string>();
  const queue = [start];
  for (const chunk of queue) {
    if (seen.has(chunk.name)) continue;
    seen.add(chunk.name);
    reached.push(chunk);
    for (const next of chunk.imports) {
      const target = byName.get(next);
      if (target !== undefined) queue.push(target);
    }
  }
  return reached;
}

interface BuiltDir {
  outDir: string;
  built: Built;
}

const buildFlavour = async (
  flavour: "production" | "test",
): Promise<BuiltDir> => {
  const outDir = await trees.tree({});
  return { outDir, built: await buildWeb({ outDir, flavour }) };
};

// Every test below is strictly read-only on outDir, so one lazy build per flavour is shared across the file.
let productionPromise: Promise<BuiltDir> | null = null;
let testPromise: Promise<BuiltDir> | null = null;

const productionBuild = (): Promise<BuiltDir> =>
  (productionPromise ??= buildFlavour("production"));

const testBuild = (): Promise<BuiltDir> =>
  (testPromise ??= buildFlavour("test"));

const entryText = async (built: Built, outDir: string): Promise<string> => {
  const entry = chunksOf(built, outDir).find((c) => c.entry);
  if (entry === undefined) throw new TypeError("no entry chunk");
  return Bun.file(entry.path).text();
};

test("the web app builds to static files with absolute asset paths", async () => {
  const { outDir, built } = await productionBuild();
  expect(built.ok).toBe(true);
  const html = await Bun.file(join(outDir, "index.html")).text();
  expect(html).toMatch(new RegExp('src="/chunk-[a-z0-9]+\\.js"'));
  expect(html).toMatch(new RegExp('href="/chunk-[a-z0-9]+\\.css"'));
}, 30_000);

test("the build puts the boot script first in the head, and splits screens into chunks", async () => {
  const { outDir, built } = await productionBuild();
  const html = await Bun.file(join(outDir, "index.html")).text();
  const head = new RegExp(
    "<head>\\s*(<script>[^<]*</script>)\\s*(<meta [^>]*>)",
  ).exec(html);
  expect([head?.[1], head?.[2]]).toEqual([
    `<script>${BOOT_SCRIPT}</script>`,
    '<meta name="color-scheme" content="light dark" />',
  ]);
  expect(
    chunksOf(built, outDir).filter((c) => c.name.startsWith("./chunk-")).length,
  ).toBeGreaterThan(1);
}, 30_000);

test("the static frame stands in the page until the app replaces it", async () => {
  const { outDir } = await productionBuild();
  const html = await Bun.file(join(outDir, "index.html")).text();
  expect(html).toMatch(
    new RegExp(
      '<div id="root">\\s*<div class="mn-static-frame">\\s*<div class="mn-static-titlebar"></div>\\s*<div class="mn-static-statusbar"></div>\\s*</div>\\s*</div>',
    ),
  );
}, 30_000);

test("the test flavour is a build of its own", async () => {
  const [testing, production] = await Promise.all([
    testBuild(),
    productionBuild(),
  ]);
  const [testEntry, productionEntry] = await Promise.all([
    entryText(testing.built, testing.outDir),
    entryText(production.built, production.outDir),
  ]);
  expect([testEntry === productionEntry, testing.built.ok]).toEqual([
    false,
    true,
  ]);
}, 60_000);

test("the build writes a service worker holding the whole shell, fonts included", async () => {
  const { outDir, built } = await productionBuild();
  if (!built.ok) throw new TypeError(built.logs.join("\n"));
  const sw = await Bun.file(join(outDir, "sw.js")).text();
  const chunks = chunksOf(built, outDir);
  const entry = chunks.find((chunk) => chunk.entry);
  if (entry === undefined) throw new TypeError("no entry chunk");
  const editorEntry = chunks.find((chunk) =>
    chunk.entryPoint?.endsWith("services/person-editor.ts"),
  );
  if (editorEntry === undefined) throw new TypeError("no person-editor chunk");
  const requiredReach = new Set([
    ...staticReachOf(chunks, entry).map((c) => basename(c.name)),
    ...staticReachOf(chunks, editorEntry).map((c) => basename(c.name)),
  ]);
  const heavyOnDemand = new Set(
    chunks
      .filter(
        (chunk) =>
          !requiredReach.has(basename(chunk.name)) &&
          (ON_DEMAND_INPUTS.some((marker) =>
            chunk.entryPoint?.includes(marker),
          ) ||
            chunk.inputs.some((input) =>
              ON_DEMAND_INPUTS.some((marker) => input.includes(marker)),
            )),
      )
      .map((chunk) => basename(chunk.name)),
  );
  const pdfKit = chunks.find((chunk) =>
    chunk.inputs.some((file) => file.includes("node_modules/pdfkit/")),
  );
  if (!pdfKit) throw new TypeError("no PDFKit chunk");
  expect(heavyOnDemand.has(basename(pdfKit.name))).toBe(true);
  const inkWorkers = built.files.filter((f) =>
    new RegExp("^ink-compile-[0-9a-f]{8}\\.worker\\.js$").test(basename(f)),
  );
  expect(inkWorkers.length).toBe(1);
  const inkWorkerName = basename(inkWorkers[0]!);
  expect(built.files).not.toContain("ink-compile.worker.js");
  heavyOnDemand.add(inkWorkerName);
  const arabicFonts = built.files.filter((f) =>
    new RegExp("^font-ar-[0-9a-f]{8}\\.woff2$").test(basename(f)),
  );
  const persianFonts = built.files.filter((f) =>
    new RegExp("^font-fa-[0-9a-f]{8}\\.woff2$").test(basename(f)),
  );
  for (const font of [...arabicFonts, ...persianFonts])
    heavyOnDemand.add(basename(font));
  for (const file of built.files.filter(
    (f) =>
      (new RegExp("\\.(html|js|css|woff2|webmanifest)$").test(f) ||
        new RegExp("^icons/.+\\.(svg|png)$").test(f.replaceAll("\\", "/"))) &&
      f !== "sw.js" &&
      !heavyOnDemand.has(basename(f)),
  ))
    expect(sw).toContain(JSON.stringify(`/${file.replaceAll("\\", "/")}`));
  // heavy on-demand chunks and legacy .woff PDF fonts stay out of eager precache ({url: ...}) and sit in the idle warm list instead
  for (const file of heavyOnDemand) {
    expect(sw).not.toContain(`{url:${JSON.stringify(`/${file}`)},`);
    expect(sw).toContain(JSON.stringify(`/${file}`));
  }
  const allJsTexts = await Promise.all(
    built.files
      .filter((f) => f.endsWith(".js") && f !== "sw.js" && f !== inkWorkerName)
      .map((f) => Bun.file(join(outDir, f)).text()),
  );
  expect(allJsTexts.some((t) => t.includes(`/${inkWorkerName}`))).toBe(true);
  for (const file of built.files.filter((f) => f.endsWith(".woff"))) {
    expect(sw).not.toContain(`{url:${JSON.stringify(`/${basename(file)}`)},`);
    expect(sw).toContain(JSON.stringify(`/${basename(file)}`));
  }
  expect(sw).toContain("manent-runtime-assets-");
  expect(sw).not.toContain("manent-runtime-assets-v1");
  const css = built.files.filter((f) => f.endsWith(".css"));
  expect(css.length).toBe(1);
  const cssText = await Bun.file(join(outDir, css[0]!)).text();
  // Inter variable fonts are emitted as external content-hashed .woff2 files, never base64-inlined in CSS
  expect(cssText).not.toContain("data:font/woff2");
  const extractedFonts = built.files.filter((f) =>
    new RegExp("^font-[0-9a-f]{8}\\.woff2$").test(basename(f)),
  );
  expect([
    extractedFonts.length,
    arabicFonts.length,
    persianFonts.length,
  ]).toEqual([2, 3, 1]);
  for (const font of [...extractedFonts, ...arabicFonts, ...persianFonts]) {
    expect(cssText).toContain(`/${basename(font)}`);
    expect(sw).toContain(JSON.stringify(`/${basename(font)}`));
  }
  // Arabic and Persian fonts sit ahead of heavier Ink/PDF assets in the Tier-2 warm manifest
  for (const font of [...arabicFonts, ...persianFonts])
    expect(sw.indexOf(JSON.stringify(`/${basename(font)}`))).toBeLessThan(
      sw.indexOf(JSON.stringify(`/${inkWorkerName}`)),
    );
  const localeInputsInStatic = staticReachOf(chunks, entry).flatMap((chunk) =>
    chunk.inputs.filter((i) => LOCALE_INPUTS.some((m) => i.includes(m))),
  );
  expect(localeInputsInStatic).toEqual([]);
  const demoLocaleDir = "packages/demo/src/locales/";
  const demoLocaleBundleRe = new RegExp(
    "packages/demo/src/locales/(ar|es|fa|fr)/",
  );
  expect(ON_DEMAND_INPUTS).toContain(demoLocaleDir);
  const demoLocaleStatic = staticReachOf(chunks, entry).flatMap((chunk) =>
    chunk.inputs.filter((i) => demoLocaleBundleRe.test(i)),
  );
  expect(demoLocaleStatic).toEqual([]);
  const demoLocaleChunks = chunks.filter(
    (chunk) =>
      !requiredReach.has(basename(chunk.name)) &&
      (demoLocaleBundleRe.test(chunk.entryPoint ?? "") ||
        chunk.inputs.some((i) => demoLocaleBundleRe.test(i))),
  );
  expect(demoLocaleChunks.length).toBeGreaterThanOrEqual(4);
  for (const chunk of demoLocaleChunks) {
    const file = basename(chunk.name);
    expect(sw).not.toContain(`{url:${JSON.stringify(`/${file}`)},`);
    expect(sw).toContain(JSON.stringify(`/${file}`));
  }
  expect(sw).not.toContain('"/api/');
  // the library stays in the worker
  for (const file of built.files.filter(
    (f) => f.endsWith(".js") && !f.endsWith("sw.js"),
  ))
    expect(await Bun.file(join(outDir, file)).text()).not.toContain("Serwist");
}, 60_000);

test("the entry and idle shell preloads leave PDF and Ink engines out of the first frame", async () => {
  const { outDir, built } = await productionBuild();
  const chunks = chunksOf(built, outDir);
  const entry = chunks.find((chunk) => chunk.entry);
  if (entry === undefined) throw new TypeError("no entry chunk");
  const roots = [entry];
  for (const file of [
    "demo/demo-bar-controls.tsx",
    "shell/shell-palette.tsx",
  ]) {
    const root = chunks.find((chunk) =>
      chunk.inputs.some((input) => input.endsWith(file)),
    );
    if (root === undefined) throw new TypeError(`no chunk for ${file}`);
    roots.push(root);
  }
  const inputs = roots
    .flatMap((root) => staticReachOf(chunks, root))
    .flatMap((chunk) => chunk.inputs);
  const engines = ["pdfkit", "fontkit", "inkjs"];
  expect(
    engines.filter((name) =>
      inputs.some((file) => file.includes(`node_modules/${name}/`)),
    ),
  ).toEqual([]);
}, 30_000);

test("the entry and its static chunks hold none of the editor's code", async () => {
  const { outDir, built } = await testBuild();
  const chunks = chunksOf(built, outDir);
  const entry = chunks.find((chunk) => chunk.entry);
  if (entry === undefined) throw new TypeError("no entry chunk");
  const reached = staticReachOf(chunks, entry);
  const editorInputs = reached.flatMap((chunk) =>
    chunk.inputs.filter(
      (input) =>
        input.includes("packages/editor/") ||
        input.includes("prosemirror-state"),
    ),
  );
  const texts = await Promise.all(
    reached.map((chunk) => Bun.file(chunk.path).text()),
  );
  expect([
    editorInputs,
    texts.some((text) =>
      text.includes("Adding different instances of a keyed plugin"),
    ),
  ]).toEqual([[], false]);
}, 30_000);

test("the document screen and palette chunks hold none of the editor's code", async () => {
  const { outDir, built } = await testBuild();
  const chunks = chunksOf(built, outDir);
  for (const suffix of [
    "screens/document/document-screen.tsx",
    "shell/shell-palette.tsx",
  ]) {
    const start = chunks.find((chunk) => chunk.entryPoint?.endsWith(suffix));
    if (start === undefined) throw new TypeError(`no chunk for ${suffix}`);
    const reached = staticReachOf(chunks, start);
    const editorInputs = reached.flatMap((chunk) =>
      chunk.inputs.filter(
        (input) =>
          input.includes("packages/editor/") ||
          input.includes("prosemirror-state"),
      ),
    );
    const texts = await Promise.all(
      reached.map((chunk) => Bun.file(chunk.path).text()),
    );
    expect([
      suffix,
      editorInputs,
      texts.some((text) =>
        text.includes("Adding different instances of a keyed plugin"),
      ),
    ]).toEqual([suffix, [], false]);
  }
}, 30_000);

test("the build emits a standalone benchmark report page outside the precache manifest", async () => {
  const { outDir, built } = await productionBuild();
  expect(built.ok).toBe(true);
  const reportHtml = await Bun.file(
    join(outDir, "benchmark-report.html"),
  ).text();
  const sw = await Bun.file(join(outDir, "sw.js")).text();
  expect(reportHtml).toContain("<title>Benchmark report</title>");
  expect(reportHtml).toContain(
    '<h1 id="benchmark-report">Benchmark report</h1>',
  );
  expect(sw).not.toContain('"/benchmark-report.html"');
  const rendered = renderBenchmarkReportHtml(
    "# Benchmark report\n\n## Budgets\n\n| Scenario | Details | Notes |\n|---|---|---|\n| `typing-120` | 12.3 ms<br>p99 18.1 ms | a \\| b |\n\nMeasured _locally_ with `keystroke_paint_ms` and snake_case_id. See [raw](runs/a.json), <title>x</title> and <script>alert(1)</script>.\n",
  );
  expect(rendered).toContain('<h2 id="budgets">Budgets</h2>');
  expect(rendered).toContain(
    "<table><thead><tr><th>Scenario</th><th>Details</th><th>Notes</th></tr></thead>",
  );
  expect(rendered).toContain(
    "<td><code>typing-120</code></td><td>12.3 ms<br />p99 18.1 ms</td><td>a | b</td>",
  );
  expect(rendered).toContain(
    "Measured <em>locally</em> with <code>keystroke_paint_ms</code> and snake_case_id.",
  );
  expect(rendered).toContain('<a href="runs/a.json">raw</a>');
  expect(rendered).toContain("&lt;title&gt;x&lt;/title&gt;");
  expect(rendered).not.toContain("<script>");
  expect(rendered).not.toContain("&lt;br&gt;");
}, 30_000);

test("the build emits manifest.webmanifest, PWA icons, build-meta.json, and manent-build meta tag", async () => {
  const { outDir, built } = await productionBuild();
  expect(built.ok).toBe(true);
  const manifest = (await Bun.file(
    join(outDir, "manifest.webmanifest"),
  ).json()) as Record<string, unknown>;
  expect(manifest).toMatchObject({
    id: "/",
    name: "Manent",
    short_name: "Manent",
    lang: "en-GB",
    start_url: "/?source=pwa",
    scope: "/",
    display: "standalone",
    display_override: ["window-controls-overlay", "standalone", "minimal-ui"],
    background_color: "#f6f4f0",
    theme_color: "#f6f4f0",
    categories: ["productivity", "utilities"],
    launch_handler: { client_mode: ["focus-existing", "auto"] },
  });
  for (const icon of [
    "icons/icon.svg",
    "icons/icon-192.png",
    "icons/icon-512.png",
    "icons/icon-maskable-512.png",
    "icons/apple-touch-icon.png",
  ]) {
    expect(await Bun.file(join(outDir, icon)).exists()).toBe(true);
  }
  const meta = (await Bun.file(join(outDir, "build-meta.json")).json()) as {
    buildId: string;
    bootScriptHash: string;
  };
  expect(meta.buildId).toMatch(new RegExp("^[0-9a-f]{16}$"));
  expect(meta.bootScriptHash).toBe(bootScriptHash());
  const html = await Bun.file(join(outDir, "index.html")).text();
  expect(html).toContain(
    `<meta name="color-scheme" content="light dark" /><meta name="manent-build" content="${meta.buildId}" />`,
  );
  const sw = await Bun.file(join(outDir, "sw.js")).text();
  expect(sw).toContain(meta.buildId);
}, 30_000);

test("the built CSS rewrites universal group-has :is(... *) selectors to ancestor-first form", async () => {
  const { outDir, built } = await productionBuild();
  expect(built.ok).toBe(true);
  if (!built.ok) return;
  const cssFile = built.files.find((f) => f.endsWith(".css"));
  expect(cssFile).toBeDefined();
  const cssText = await Bun.file(join(outDir, cssFile!)).text();
  const universalGroupHas = new RegExp(
    ":(?:is|-webkit-any|-moz-any)\\([^}{]*:has\\([^}{]*\\*\\)",
    "g",
  );
  expect(cssText.match(universalGroupHas) ?? []).toEqual([]);
  expect(cssText).toContain(
    ":where(.group\\/field):has(:where([data-orientation=horizontal])) .group-has-data-horizontal\\/field\\:text-balance{",
  );
  expect(cssText).toContain(
    ":where(.group\\/field-label):has(:focus-visible) .group-has-\\[\\:focus-visible\\]\\/field-label\\:not-data-checked\\:border-input:not(:is(:where([data-state=checked]),:where([data-checked]:not([data-checked=false])))){",
  );
  expect(cssText).toContain(
    ":where(.group\\/alert-dialog-content):has([data-slot=alert-dialog-media]) .sm\\:group-data-\\[size\\=default\\]\\/alert-dialog-content\\:group-has-data-\\[slot\\=alert-dialog-media\\]\\/alert-dialog-content\\:col-start-2:is(:where(.group\\/alert-dialog-content)[data-size=default] *){",
  );
}, 30_000);
