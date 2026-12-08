// Deterministic pre-renderer for site/{ar,fa,fr,es}/{index,compare,design-system}.html
// and multilingual site/sitemap.xml. Reads stamped root HTML and site/assets/i18n-*.js packs.
import { mkdir } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { runInNewContext } from "node:vm";
import { SITE_ORIGIN, hashFile } from "./stamp-site.ts";
import {
  LOCALE_META,
  SITE_PAGES,
  STATIC_LOCALES,
  buildSitemapXml,
} from "./site/locale-seo.ts";
import { renderLocaleHtml } from "./site/render-locale-html.ts";
import type {
  LocalePack,
  PageId,
  PagePacks,
  StaticLocaleId,
} from "./site/locale-seo.ts";

const DATE_MOD_RE = new RegExp(
  '"dateModified"\\s*:\\s*"(\\d{4}-\\d{2}-\\d{2})"',
);

/** Evaluates a site/assets/i18n-*.js pack cleanly inside an isolated VM sandbox. */
export async function loadPackFile(filePath: string): Promise<LocalePack> {
  let captured: LocalePack | null = null;
  const source = await Bun.file(filePath).text();
  runInNewContext(source, {
    window: {
      ManentI18n: {
        register: (_loc: string, pack: LocalePack) => {
          captured = pack;
        },
        registerPage: (
          _loc: string,
          pageOrPack: string | LocalePack,
          maybePack?: LocalePack,
        ) => {
          captured =
            typeof pageOrPack === "string" ? (maybePack ?? null) : pageOrPack;
        },
      },
    },
  });
  if (!captured) {
    throw new Error(`Locale pack did not register: ${filePath}`);
  }
  return captured;
}

/** Loads all 12 base and page locale packs from `siteDir/assets`. */
export async function loadAllPacks(
  siteDir: string,
): Promise<Record<StaticLocaleId, Record<PageId, PagePacks>>> {
  const assetsDir = join(siteDir, "assets");
  const baseByLoc = {} as Record<StaticLocaleId, LocalePack>;
  const compareByLoc = {} as Record<StaticLocaleId, LocalePack>;
  const dsByLoc = {} as Record<StaticLocaleId, LocalePack>;

  await Promise.all(
    STATIC_LOCALES.map(async (loc) => {
      const [base, cmp, ds] = await Promise.all([
        loadPackFile(join(assetsDir, `i18n-${loc}.js`)),
        loadPackFile(join(assetsDir, `i18n-compare-${loc}.js`)),
        loadPackFile(join(assetsDir, `i18n-ds-${loc}.js`)),
      ]);
      baseByLoc[loc] = base;
      compareByLoc[loc] = cmp;
      dsByLoc[loc] = ds;
    }),
  );

  const out = {} as Record<StaticLocaleId, Record<PageId, PagePacks>>;
  for (const loc of STATIC_LOCALES) {
    out[loc] = {
      index: { base: baseByLoc[loc], page: null },
      compare: { base: baseByLoc[loc], page: compareByLoc[loc] },
      "design-system": { base: baseByLoc[loc], page: dsByLoc[loc] },
    };
  }
  return out;
}

export interface BuildSiteLocalesResult {
  readonly stale: readonly string[];
  readonly written: readonly string[];
}

/** Generates (or checks) all 12 static locale HTML pages and multilingual site/sitemap.xml. */
export async function buildSiteLocales(opts: {
  siteDir: string;
  check?: boolean;
}): Promise<BuildSiteLocalesResult> {
  const siteDir = resolve(opts.siteDir);
  const check = Boolean(opts.check);
  const packsByLoc = await loadAllPacks(siteDir);
  const hashCache = new Map<string, string>();

  const stampOfFile = async (relPath: string): Promise<string> => {
    const cached = hashCache.get(relPath);
    if (cached) return cached;
    const hash = await hashFile(join(siteDir, relPath));
    hashCache.set(relPath, hash);
    return hash;
  };

  const sources = new Map<PageId, string>();
  await Promise.all(
    SITE_PAGES.map(async (page) => {
      sources.set(
        page.id,
        await Bun.file(join(siteDir, page.sourceFile)).text(),
      );
    }),
  );

  const indexHtml = sources.get("index") ?? "";
  const lastMod = indexHtml.match(DATE_MOD_RE)?.[1] ?? "2026-12-08";

  const outputs: { relPath: string; content: string }[] = [];
  for (const loc of STATIC_LOCALES) {
    const meta = LOCALE_META[loc];
    const preloadFontHrefs = await Promise.all(
      meta.preloadFonts.map(
        async (font) => `../${font}?v=${await stampOfFile(font)}`,
      ),
    );
    for (const page of SITE_PAGES) {
      const ogFile = page.ogImageFor(loc);
      const ogImageUrl = `${SITE_ORIGIN}${ogFile}?v=${await stampOfFile(ogFile)}`;
      const content = await renderLocaleHtml({
        sourceHtml: sources.get(page.id)!,
        pageId: page.id,
        loc,
        packs: packsByLoc[loc][page.id],
        ogImageUrl,
        preloadFontHrefs,
      });
      outputs.push({ relPath: `${loc}/${page.sourceFile}`, content });
    }
  }
  outputs.push({ relPath: "sitemap.xml", content: buildSitemapXml(lastMod) });

  const stale: string[] = [];
  const written: string[] = [];
  for (const { relPath, content } of outputs) {
    const target = join(siteDir, relPath);
    const file = Bun.file(target);
    const existing = (await file.exists()) ? await file.text() : null;
    if (existing === content) continue;
    if (check) {
      stale.push(relPath);
    } else {
      await mkdir(dirname(target), { recursive: true });
      await Bun.write(target, content);
      written.push(relPath);
    }
  }
  return { stale, written };
}

if (import.meta.main) {
  const check = Bun.argv.includes("--check");
  const siteDir = resolve(import.meta.dir, "..", "site");
  const result = await buildSiteLocales({ siteDir, check });
  if (check) {
    if (result.stale.length > 0) {
      console.error(
        `Stale generated site locale files (${result.stale.length}):\n` +
          result.stale.map((f) => `  site/${f}`).join("\n") +
          "\nRun: bun tools/build-site-locales.ts",
      );
      process.exit(1);
    }
    console.log("site locale pages and sitemap.xml are up to date.");
  } else {
    console.log(
      result.written.length > 0
        ? `Updated ${result.written.length} generated site files:\n` +
            result.written.map((f) => `  site/${f}`).join("\n")
        : "All 12 static locale pages and sitemap.xml are already up to date.",
    );
  }
}
