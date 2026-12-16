// The pages under site/: their links and references, pictures, measured figures, files, icons and security policy.
import { expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { readdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { runInNewContext } from "node:vm";
import type { LocaleId } from "@manent/i18n";
import { buildSiteLocales } from "../build-site-locales.ts";
import { FIRST_LOCALIZED_RELEASE } from "../site/promote-release.ts";
import { assertCspSafe } from "../build-site-vendor.ts";
import { checkLabeledBannedWords } from "../i18n-banned-words.ts";
import {
  LOCALE_META,
  SITE_LOCALES,
  SITE_PAGES,
  STATIC_LOCALES,
  canonicalUrlFor,
} from "../site/locale-seo.ts";
import {
  SITE_BASE_PATH,
  hashFile,
  stampOf,
  stripStamp,
} from "../stamp-site.ts";

const site = join(import.meta.dir, "..", "..", "site");
const index = await Bun.file(join(site, "index.html")).text();
const compare = await Bun.file(join(site, "compare.html")).text();
const designSystem = await Bun.file(join(site, "design-system.html")).text();
const notFound = await Bun.file(join(site, "404.html")).text();
const sprite = await Bun.file(join(site, "assets", "icons.svg")).text();

interface Element {
  tag: string;
  attributes: Map<string, string>;
}

/** What the checks below read from a page: every element, each figure's kind and caption, the measured placeholders, and the inline blocks. */
interface PageParts {
  elements: Element[];
  figures: { kind: "media" | "picture" | "none"; caption: string }[];
  measured: string[];
  scripts: string[];
  styles: string[];
}

async function readPage(html: string): Promise<PageParts> {
  const read: PageParts = {
    elements: [],
    figures: [],
    measured: [],
    scripts: [],
    styles: [],
  };
  const figure = () => read.figures.at(-1)!;
  await new HTMLRewriter()
    .on("*", {
      element: (el) =>
        void read.elements.push({
          tag: el.tagName,
          attributes: new Map(el.attributes),
        }),
    })
    .on("figure", {
      element: () => void read.figures.push({ kind: "none", caption: "" }),
    })
    .on("figure [role=img][aria-label]", {
      element: () => void (figure().kind = "picture"),
    })
    .on("figure img, figure video", {
      element: () => void (figure().kind = "media"),
    })
    .on("figcaption", { text: (t) => void (figure().caption += t.text) })
    .on("[data-placeholder=measured]", {
      element: () => void read.measured.push(""),
      text: (t) => void (read.measured[read.measured.length - 1] += t.text),
    })
    .on("script:not([type]):not([src])", {
      element: () => void read.scripts.push(""),
      text: (t) => void (read.scripts[read.scripts.length - 1] += t.text),
    })
    .on("style", {
      element: () => void read.styles.push(""),
      text: (t) => void (read.styles[read.styles.length - 1] += t.text),
    })
    .transform(new Response(html))
    .text();
  return read;
}

const page = await readPage(index);
/** The pages a visitor can reach from the landing page, by file name. */
const PAGES: Record<string, PageParts> = {
  "index.html": page,
  "compare.html": await readPage(compare),
  "design-system.html": await readPage(designSystem),
};
const ALL_PAGES: Record<string, PageParts> = {
  ...PAGES,
  "404.html": await readPage(notFound),
};
const ALL = Object.values(ALL_PAGES);
const valuesIn = (read: PageParts, name: string): string[] =>
  read.elements.flatMap(({ attributes }) => attributes.get(name) ?? []);

test("every in-page link and reference on each page names an element on it", () => {
  const missing = Object.entries(ALL_PAGES).flatMap(([file, read]) => {
    const ids = new Set(valuesIn(read, "id"));
    const named = [
      ...read.elements
        .filter(({ tag }) => tag === "a")
        .flatMap(({ attributes }) => attributes.get("href") ?? [])
        .filter((href) => href.startsWith("#") && href !== "#")
        .map((href) => href.slice(1)),
      ...["aria-controls", "aria-labelledby", "aria-describedby"].flatMap(
        (name) => valuesIn(read, name).flatMap((value) => value.split(" ")),
      ),
    ];
    return named.filter((id) => !ids.has(id)).map((id) => `${file}#${id}`);
  });
  expect(missing).toEqual([]);
});

test("every link from one page to another names a page of the site and an element on it, or a file of the site", async () => {
  const links = Object.values(PAGES).flatMap((read) =>
    read.elements
      .filter(({ tag }) => tag === "a")
      .flatMap(({ attributes }) => attributes.get("href") ?? [])
      .filter((href) => !/^[a-z]+:/.test(href) && !href.startsWith("#")),
  );
  const missing: string[] = [];
  for (const href of new Set(links)) {
    const [rawPath = "", id] = href.split("#");
    const path = stripStamp(rawPath);
    const filePath = path.endsWith("/") ? `${path}index.html` : path;
    const target = PAGES[path === "./" ? "index.html" : path];
    const found = target
      ? id === undefined || valuesIn(target, "id").includes(id)
      : id === undefined && (await Bun.file(join(site, filePath)).exists());
    if (!found) missing.push(href);
  }
  expect(links).toContain("compare.html");
  expect(links).toContain("./#compare");
  expect(links.map(stripStamp)).toContain("media/demo-recording.mp4");
  expect(missing).toEqual([]);
});

test("every picture on the landing page says what it shows, and every screenshot and recording says it is of the demo", () => {
  expect(
    page.figures
      .filter(({ kind, caption }) =>
        kind === "media"
          ? !/(Screenshot|Recording) of the demo/.test(caption)
          : kind === "none" || caption.trim() === "",
      )
      .map(({ caption }) => caption.trim()),
  ).toEqual([]);
});

test("a figure that waits for its benchmark is words, never a number", () => {
  expect(page.measured.length).toBe(0);
  expect(page.measured.filter((text) => /\d/.test(text))).toEqual([]);
});

test("every file each page loads is in the site folder", async () => {
  const local = ALL.flatMap((read) =>
    read.elements.flatMap(({ tag, attributes }) => {
      const href = attributes.get("href");
      return [
        ...["src", "srcset", "poster"].flatMap(
          (name) => attributes.get(name) ?? [],
        ),
        ...(href !== undefined &&
        (tag === "use" ||
          (tag === "link" &&
            ["stylesheet", "preload", "icon", "apple-touch-icon"].includes(
              attributes.get("rel") ?? "",
            )))
          ? [href.split("#")[0]!]
          : []),
      ];
    }),
  )
    .filter((path) => path !== "" && !path.startsWith("data:"))
    .map((path) => stripStamp(path).replace(/^\/manent\//, ""));
  const missing: string[] = [];
  for (const path of new Set(local))
    if (/^[a-z]+:/.test(path) || !(await Bun.file(join(site, path)).exists()))
      missing.push(path);
  expect(missing).toEqual([]);
});

test("every icon a page draws is a symbol of the sprite", () => {
  const symbols = new Set(
    [...sprite.matchAll(/<symbol id="([^"]+)"/g)].map(([, id]) => id),
  );
  const drawn = ALL.flatMap((read) =>
    read.elements
      .filter(({ tag }) => tag === "use")
      .map(({ attributes }) => attributes.get("href")?.split("#")[1] ?? ""),
  );
  expect(drawn.length).toBeGreaterThan(0);
  expect([...new Set(drawn)].filter((id) => !symbols.has(id))).toEqual([]);
});

/** The CSP source for an inline block of `text`. */
const hashOf = (text: string): string =>
  `'sha256-${createHash("sha256").update(text).digest("base64")}'`;

test("each page's content security policy allows the site's own files and its inline blocks, and nothing else", () => {
  const found = ALL.map((read) => {
    const directives = (
      read.elements
        .find(
          ({ attributes }) =>
            attributes.get("http-equiv") === "Content-Security-Policy",
        )
        ?.attributes.get("content") ?? ""
    )
      .split(";")
      .map((part) => part.trim());
    const directive = (name: string): string =>
      directives.find((part) => part.startsWith(`${name} `)) ??
      `${name} 'none'`;
    return {
      policy: [
        directive("default-src"),
        directive("script-src"),
        directive("style-src"),
      ],
      allowed: [
        "default-src 'none'",
        ["script-src 'self'", ...read.scripts.map(hashOf)].join(" "),
        ["style-src 'self'", ...read.styles.map(hashOf)].join(" "),
      ],
    };
  });
  expect(found.map(({ policy }) => policy)).toEqual(
    found.map(({ allowed }) => allowed),
  );
});

test("the landing page's structured data is JSON", () => {
  const data = index.match(
    new RegExp('<script type="application/ld\\+json">([\\s\\S]*?)</script>'),
  )?.[1];
  const parsed: unknown = JSON.parse(data ?? "");
  expect(parsed).toMatchObject({ "@context": "https://schema.org" });
});

test("every length any content page gives the recording is the length its captions run to", async () => {
  const captions = await Bun.file(
    join(site, "media", "demo-recording.vtt"),
  ).text();
  const [, minutes = "", seconds = "", millis = ""] =
    [...captions.matchAll(/--> (\d+):(\d+)\.(\d+)/g)].at(-1) ?? [];
  const length = Number(minutes) * 60 + Number(seconds) + Number(millis) / 1000;
  const expected = String(Math.ceil(length));
  const pages: Record<string, string> = {
    "index.html": index,
    "compare.html": compare,
    "design-system.html": designSystem,
  };
  for (const [file, html] of Object.entries(pages)) {
    const said = [...html.matchAll(/(\d+)(?:\s+seconds|-second)\b/g)].map(
      ([, n]) => n,
    );
    expect(new Set(said), `${file} recording duration mentions`).toEqual(
      new Set([expected]),
    );
  }
});

const SITE_ORIGIN = "https://hmarzban.github.io/manent/";
const BANNED_WORDS = new RegExp(
  String.raw`\b(generation|rebuild|conflict|error|failed)\b`,
  "i",
);
const FDR_IMPORT_CLAIM = new RegExp(
  String.raw`\.fdr\s+files?\s+import|from\s+\.fdr|\.fdr,\s*PDF`,
  "i",
);

const readJsonLd = (html: string): Record<string, unknown> => {
  const raw = html.match(
    new RegExp('<script type="application/ld\\+json">([\\s\\S]*?)</script>'),
  )?.[1];
  expect(raw).toBeDefined();
  return JSON.parse(raw ?? "") as Record<string, unknown>;
};

const graphOf = (doc: Record<string, unknown>): Record<string, unknown>[] => {
  expect(doc["@context"]).toBe("https://schema.org");
  expect(Array.isArray(doc["@graph"])).toBe(true);
  return doc["@graph"] as Record<string, unknown>[];
};

const metaValue = (
  read: PageParts,
  attr: "name" | "property",
  key: string,
): string | undefined =>
  read.elements
    .find(
      ({ tag, attributes }) => tag === "meta" && attributes.get(attr) === key,
    )
    ?.attributes.get("content");

const textOf = async (html: string, selector: string): Promise<string[]> => {
  const out: string[] = [];
  await new HTMLRewriter()
    .on(selector, {
      element: () => void out.push(""),
      text: (t) => void (out[out.length - 1] += t.text),
    })
    .transform(new Response(html))
    .text();
  return out.map((s) => s.replace(/\s+/g, " ").trim());
};

test("social artwork and its accessible text show the sample revision in each language", async () => {
  for (const name of ["og:image:alt", "twitter:image:alt"]) {
    const attr = name.startsWith("og:") ? "property" : "name";
    expect(metaValue(ALL_PAGES["404.html"]!, attr, name)).toBe(
      metaValue(page, attr, name),
    );
  }
  for (const slug of ["compare", "design-system"]) {
    const read = PAGES[`${slug}.html`]!;
    const alt = metaValue(read, "property", "og:image:alt")!;
    expect(metaValue(read, "name", "twitter:image:alt")).toBe(alt);
    expect(alt).toContain(slug === "compare" ? "11 tools" : "24 themes");
    const card = await Bun.file(join(site, `og-${slug}.png`)).bytes();
    expect(
      Buffer.from(card).includes(`iTXtDescription\0\0\0\0\0${alt}`),
      slug,
    ).toBe(true);
  }
  for (const loc of SITE_LOCALES) {
    const read =
      loc === "en"
        ? page
        : await readPage(await Bun.file(join(site, loc, "index.html")).text());
    const alt = metaValue(read, "property", "og:image:alt")!;
    expect(alt, loc).toContain("The Last Ferry");
    expect(alt, loc).toContain("PDF");
    expect(alt, loc).toContain("Two minutes.");
    if (loc === "en") expect(alt).toContain("Write offline. Share a PDF.");
    expect(metaValue(read, "name", "twitter:image:alt"), loc).toBe(alt);
    const card = await Bun.file(
      join(site, loc === "en" ? "og.png" : `og-${loc}.png`),
    ).bytes();
    expect(
      Buffer.from(card).includes(`iTXtDescription\0\0\0\0\0${alt}`),
      loc,
    ).toBe(true);
  }
});

test("the recording describes the edit shown and avoids promises of perfect recovery", async () => {
  const vtt = await Bun.file(join(site, "media", "demo-recording.vtt")).text();
  const cues = vtt.trim().split("\n\n").slice(1);
  expect(cues).toHaveLength(20);
  expect(cues[6]).toBe(
    "00:31.500 --> 00:36.000\nSam keeps writing offline. His edits wait on this computer.",
  );
  expect(cues[7]).toBe(
    "00:36.000 --> 00:42.000\nWhen Sam reconnects, Dana sees his new dialogue.",
  );
  expect(cues.at(-1)).toBe(
    "01:42.000 --> 01:45.000\nManent. Write offline. Share a PDF.",
  );
  expect(vtt).not.toMatch(
    /lose nothing|nothing lost|every line saves|line for line/i,
  );
  for (const ext of ["mp4", "webm"]) {
    const video = await Bun.file(
      join(site, "media", `demo-recording.${ext}`),
    ).bytes();
    expect(
      Buffer.from(video).includes("Write offline. Share a PDF."),
      ext,
    ).toBe(true);
  }
});

test("the transcript follows the recorded edit and the sample page controls make no pixel measurements", async () => {
  for (const loc of SITE_LOCALES) {
    const dir = loc === "en" ? site : join(site, loc);
    for (const spec of SITE_PAGES) {
      const html = await Bun.file(join(dir, spec.sourceFile)).text();
      const [transcript] = await textOf(
        html,
        '.watch-transcript [data-i18n="watch.tr3"]',
      );
      expect(transcript, loc).toContain("Then untie the stern line.");
      expect(
        (await textOf(html, '.watch-transcript [data-i18n="watch.tr8"]'))[0],
        loc,
      ).toContain("PDF");
      if (spec.id === "index") {
        const [sample] = await textOf(
          html,
          '#same-page [data-i18n="deck.c3.footL"]',
        );
        expect(sample, loc).toContain("US Letter");
        expect(sample, loc).not.toMatch(/0 px|۰ پیکسل/);
        const [lab] = await textOf(html, "[data-gl-receipt]");
        expect(lab, loc).toContain(
          LOCALE_META[loc].dir === "rtl" ? "EPUB" : "PDF",
        );
        expect(lab, loc).not.toMatch(/0 px|۰ پیکسل/);
      }
    }
    const files =
      loc === "en" ? ["landing.js", "global-lab.js"] : [`i18n-${loc}.js`];
    for (const file of files) {
      const js = await Bun.file(join(site, "assets", file)).text();
      expect(
        js.match(
          /0 px drift|0 px d’écart|0 px de desvío|0 px\\u2069|۰ پیکسل اختلاف/g,
        ) ?? [],
        file,
      ).toEqual([]);
    }
  }
});

test("robots.txt and sitemap.xml exist and point to the canonical pages", async () => {
  const robots = await Bun.file(join(site, "robots.txt")).text();
  expect(robots).toContain("User-agent: *");
  expect(robots).toContain("Allow: /");
  expect(robots).toContain(`Sitemap: ${SITE_ORIGIN}sitemap.xml`);

  const sitemap = await Bun.file(join(site, "sitemap.xml")).text();
  expect(sitemap).toContain('xmlns:xhtml="http://www.w3.org/1999/xhtml"');
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, u]) => u);
  const expectedLocs = SITE_PAGES.flatMap((spec) =>
    SITE_LOCALES.map((loc) => canonicalUrlFor(spec.id, loc)),
  );
  expect(locs).toEqual(expectedLocs);
  const altLinks = [
    ...sitemap.matchAll(
      new RegExp(
        '<xhtml:link rel="alternate" hreflang="([^"]+)" href="([^"]+)"\\s*/>',
        "g",
      ),
    ),
  ];
  expect(altLinks.length).toBe(expectedLocs.length * 6);
  expect(sitemap).not.toContain("404.html");
});

test("every site page has valid titles, descriptions, canonical/robots directives, OpenGraph and Twitter cards", async () => {
  const files: [string, string, PageParts, string | null][] = [
    ["index.html", index, PAGES["index.html"]!, SITE_ORIGIN],
    [
      "compare.html",
      compare,
      PAGES["compare.html"]!,
      `${SITE_ORIGIN}compare.html`,
    ],
    [
      "design-system.html",
      designSystem,
      PAGES["design-system.html"]!,
      `${SITE_ORIGIN}design-system.html`,
    ],
    ["404.html", notFound, ALL[3]!, null],
  ];

  for (const [name, html, read, canonicalUrl] of files) {
    const [title = ""] = await textOf(html, "title");
    expect(title.length, `${name} <title> length`).toBeGreaterThan(0);
    expect(title.length, `${name} <title> <= 60`).toBeLessThanOrEqual(60);

    const desc = metaValue(read, "name", "description") ?? "";
    expect(desc.length, `${name} description length`).toBeGreaterThanOrEqual(
      50,
    );
    expect(desc.length, `${name} description <= 155`).toBeLessThanOrEqual(155);

    const canonical = read.elements
      .find(
        ({ tag, attributes }) =>
          tag === "link" && attributes.get("rel") === "canonical",
      )
      ?.attributes.get("href");

    if (canonicalUrl === null) {
      expect(canonical, `${name} has no canonical`).toBeUndefined();
      expect(metaValue(read, "name", "robots")).toBe("noindex, follow");
    } else {
      expect(canonical, `${name} canonical`).toBe(canonicalUrl);
      expect(metaValue(read, "property", "og:url")).toBe(canonicalUrl);
    }

    for (const prop of [
      "og:type",
      "og:site_name",
      "og:title",
      "og:description",
      "og:image",
      "og:image:width",
      "og:image:height",
      "og:image:alt",
      "og:locale",
    ]) {
      expect(metaValue(read, "property", prop), `${name} ${prop}`).toBeTruthy();
    }

    for (const key of [
      "twitter:card",
      "twitter:title",
      "twitter:description",
      "twitter:image",
      "twitter:image:alt",
    ]) {
      expect(metaValue(read, "name", key), `${name} ${key}`).toBeTruthy();
    }

    for (const imgUrl of [
      metaValue(read, "property", "og:image"),
      metaValue(read, "name", "twitter:image"),
    ]) {
      expect(imgUrl?.startsWith(SITE_ORIGIN), `${name} image origin`).toBe(
        true,
      );
      const rel = stripStamp(imgUrl!.slice(SITE_ORIGIN.length));
      expect(await Bun.file(join(site, rel)).exists(), `${name} ${rel}`).toBe(
        true,
      );
    }
  }
});

test("both index.html and compare.html carry complete, linked JSON-LD graphs", async () => {
  const indexGraph = graphOf(readJsonLd(index));
  const indexTypes = new Set(indexGraph.map((n) => n["@type"]));
  for (const type of [
    "Organization",
    "WebSite",
    "SoftwareApplication",
    "SoftwareSourceCode",
    "VideoObject",
    "FAQPage",
  ]) {
    expect(indexTypes.has(type), `index.html JSON-LD missing ${type}`).toBe(
      true,
    );
  }

  const faq = indexGraph.find((n) => n["@type"] === "FAQPage")!;
  const entities = faq.mainEntity as {
    name: string;
    acceptedAnswer: { text: string };
  }[];
  expect(entities.length).toBeGreaterThanOrEqual(8);
  const visibleQuestions = await textOf(index, "#faq summary");
  const visibleAnswers = await textOf(index, "#faq details p");
  for (const q of entities) {
    expect(visibleQuestions, "FAQ JSON-LD matches visible #faq").toContain(
      q.name,
    );
  }
  for (const name of [
    "Does it really work with no connection?",
    "Which computers does it run on?",
  ]) {
    const entry = entities.find((q) => q.name === name);
    expect(entry, `FAQ JSON-LD has ${name}`).toBeDefined();
    expect(visibleAnswers, `Visible FAQ matches JSON-LD for ${name}`).toContain(
      entry!.acceptedAnswer.text,
    );
  }

  const video = indexGraph.find((n) => n["@type"] === "VideoObject")!;
  const captions = await Bun.file(
    join(site, "media", "demo-recording.vtt"),
  ).text();
  const [, minutes = "", seconds = "", millis = ""] =
    [...captions.matchAll(/--> (\d+):(\d+)\.(\d+)/g)].at(-1) ?? [];
  const durationSec = Math.ceil(
    Number(minutes) * 60 + Number(seconds) + Number(millis) / 1000,
  );
  expect(video.duration).toBe(`PT${durationSec}S`);

  const compareGraph = graphOf(readJsonLd(compare));
  const compareTypes = new Set(compareGraph.map((n) => n["@type"]));
  for (const type of ["WebPage", "BreadcrumbList", "SoftwareApplication"]) {
    expect(compareTypes.has(type), `compare.html JSON-LD missing ${type}`).toBe(
      true,
    );
  }
  const indexApp = indexGraph.find(
    (n) => n["@type"] === "SoftwareApplication",
  )!;
  const compareApp = compareGraph.find(
    (n) => n["@type"] === "SoftwareApplication",
  )!;
  expect(compareApp["@id"]).toBe(indexApp["@id"]);
});

test("no site page contains banned words or false .fdr import claims", () => {
  const htmlFiles: [string, string][] = [
    ["index.html", index],
    ["compare.html", compare],
    ["design-system.html", designSystem],
    ["404.html", notFound],
  ];
  const violations: string[] = [];
  for (const [file, html] of htmlFiles) {
    for (const [i, line] of html.split(/\r?\n/).entries()) {
      const banned = BANNED_WORDS.exec(line)?.[0];
      if (banned) violations.push(`${file}:${i + 1} banned word "${banned}"`);
      const fdr = FDR_IMPORT_CLAIM.exec(line)?.[0];
      if (fdr) violations.push(`${file}:${i + 1} false .fdr claim "${fdr}"`);
    }
  }
  expect(violations).toEqual([]);
});

test("every site page has one h1, one main landmark, a skip link, and valid heading order", () => {
  for (const [name, read] of [
    ["index.html", PAGES["index.html"]!],
    ["compare.html", PAGES["compare.html"]!],
    ["design-system.html", PAGES["design-system.html"]!],
    ["404.html", ALL[3]!],
  ] as const) {
    const h1s = read.elements.filter(({ tag }) => tag === "h1");
    const mains = read.elements.filter(
      ({ tag, attributes }) =>
        tag === "main" && attributes.get("id") === "main",
    );
    const skips = read.elements.filter(
      ({ tag, attributes }) =>
        tag === "a" &&
        attributes.get("class") === "skip" &&
        attributes.get("href") === "#main",
    );
    expect(h1s.length, `${name} h1 count`).toBe(1);
    expect(mains.length, `${name} main#main count`).toBe(1);
    expect(skips.length, `${name} skip link count`).toBe(1);

    let prev = 0;
    for (const { tag } of read.elements) {
      if (!/^h[1-6]$/.test(tag)) continue;
      const level = Number(tag[1]);
      if (prev > 0) {
        expect(
          level,
          `${name} skipped heading h${prev} -> h${level}`,
        ).toBeLessThanOrEqual(prev + 1);
      }
      prev = level;
    }
  }
  // No <nav> nested inside a role="img" vignette
  expect(index).not.toContain('<nav class="mv-side">');
});

const makeDownloadButton = (installer: boolean) => ({
  href: "",
  hidden: false,
  querySelector: () => null,
  hasAttribute: (name: string) => installer && name === "data-installer",
});

test("the download section gives phones one handoff and never links to itself on unsupported desktops", async () => {
  const js = await Bun.file(join(site, "assets", "site.js")).text();
  const latest = "https://github.com/HMarzban/manent/releases/latest";
  for (const [platform, arch, expected] of [
    ["iPhone", "arm", null],
    ["FreeBSD", "x86", latest],
    ["Linux", "arm", latest],
    ["MacIntel", "x86", latest],
    ["MacIntel", "arm", latest + "/download/Manent-macos-arm64.dmg"],
    ["Linux", "x86", latest + "/download/Manent-linux-x64.tar.gz"],
    ["Win32", "x86", latest + "/download/Manent-windows-x64-setup.zip"],
  ] as const) {
    const hero = makeDownloadButton(false);
    const installer = makeDownloadButton(true);
    const handoff = { hidden: true };
    const platforms = {
      hidden: false,
      dataset: {},
      prepend() {},
      querySelector: () => ({ classList: { remove() {} } }),
    };
    const selectors: Record<string, unknown[]> = {
      "[data-get]": [hero, installer],
      "[data-get-phone]": [handoff],
      "[data-downloads]": [platforms],
    };
    runInNewContext(js, {
      navigator: {
        platform,
        userAgent: platform,
        userAgentData: {
          getHighEntropyValues: async () => ({ architecture: arch }),
        },
      },
      window: { addEventListener() {} },
      document: {
        querySelector: () => null,
        querySelectorAll: (s: string) => selectors[s] ?? [],
      },
    });
    await Promise.resolve();
    expect(hero.href, platform).toBe("#download");
    expect(installer.hidden, platform).toBe(expected === null);
    if (expected) expect(installer.href, platform).toBe(expected);
    expect(handoff.hidden, platform).toBe(expected !== null);
    expect(platforms.hidden, platform).toBe(expected === null);
  }
});

test("site.js links to shipped release artifacts and never non-existent .AppImage, .exe or Intel macOS installers", async () => {
  const js = await Bun.file(join(site, "assets", "site.js")).text();
  expect(js).not.toMatch(/\.AppImage\b/);
  expect(js).not.toMatch(/Manent-windows\.exe\b/);
  expect(js).not.toMatch(/Manent-mac\.dmg\b/);
  expect(js).not.toContain("Manent-macos-x64.dmg");
  expect(js).toContain("Manent-macos-arm64.dmg");
  expect(js).toContain("Manent-windows-x64-setup.zip");
  expect(js).toContain("Manent-linux-x64.tar.gz");
  expect(js).toContain("const DIRECT_DOWNLOADS = true;");
  expect(js).toContain('defaultFile: "Manent-macos-arm64.dmg"');
  expect(js).toContain("x86: null");
  expect(index).toContain(
    'href="https://github.com/HMarzban/manent/releases/latest/download/Manent-macos-arm64.dmg"',
  );
  expect(index).toContain(
    'href="https://github.com/HMarzban/manent/releases/latest/download/Manent-windows-x64-setup.zip"',
  );
  expect(index).toContain(
    'href="https://github.com/HMarzban/manent/releases/latest/download/Manent-linux-x64.tar.gz"',
  );
  expect(index).toContain(
    'href="https://github.com/HMarzban/manent/releases/latest"',
  );
  const indexNorm = index.replace(/\s+/g, " ");
  expect(indexNorm).toContain("Mac (Apple Silicon) · .dmg");
  expect(indexNorm).toContain("<b>Mac (Apple Silicon <code>.dmg</code>).</b>");
  expect(indexNorm).toContain("drag Manent into Applications first");
  expect(indexNorm).not.toContain("Apple Silicon or Intel");
  expect(indexNorm).toContain("GTK 3, WebKitGTK 4.1 and the Ayatana");
  expect(indexNorm).toContain("Run locally from source · Git only");
  expect(indexNorm).toContain("Local developer test guide");
  expect(indexNorm).toContain('data-copy-text="make desktop"');
  expect(indexNorm).toContain('data-copy-text="bun run verify"');
});

test("neither index.html nor compare.html contains stale MOS refusal claims", async () => {
  const staleMos = new RegExp(
    String.raw`talk to mos|drive a particular maker`,
    "i",
  );
  const [indexMain = ""] = await textOf(index, "main");
  const [compareMain = ""] = await textOf(compare, "main");
  expect(staleMos.test(index)).toBe(false);
  expect(staleMos.test(indexMain)).toBe(false);
  expect(staleMos.test(compare)).toBe(false);
  expect(staleMos.test(compareMain)).toBe(false);

  const indexGraph = graphOf(readJsonLd(index));
  const faq = indexGraph.find((n) => n["@type"] === "FAQPage")!;
  const wont = (
    faq.mainEntity as { name: string; acceptedAnswer: { text: string } }[]
  ).find((q) => q.name === "What won't Manent do?");
  expect(wont).toBeDefined();
  expect(wont!.acceptedAnswer.text).toContain("MOS 2.8.5");
  expect(wont!.acceptedAnswer.text).toContain("Autoscript WinPlus-IP");
  expect(wont!.acceptedAnswer.text).toContain("Desktop LAN MOS relay");
  expect(wont!.acceptedAnswer.text).toContain("mock MOS prompter");
});

test("site backups cover the selected person's script projects in the FAQ, metadata and comparison", async () => {
  const commands = {
    en: ["Back up script projects", "Export script projects…", "full history"],
    fr: [
      "Sauvegarder les projets de scénario",
      "Exporter les projets de scénario…",
      "historique complet",
    ],
    es: [
      "Guardar copia de los proyectos de guion",
      "Exportar proyectos de guion…",
      "historial completo",
    ],
    ar: [
      "نسخ مشاريع النصوص احتياطياً",
      "تصدير مشاريع النصوص…",
      "سجلّ النسخ الكامل",
    ],
    fa: [
      "پشتیبان‌گیری از پروژه‌های متن",
      "خروجی گرفتن از پروژه‌های متن…",
      "تاریخچهٔ کامل",
    ],
  } as const;
  for (const loc of SITE_LOCALES) {
    const [browser, desktop, excluded] = commands[loc];
    const folder = loc === "en" ? site : join(site, loc);
    const landing = await Bun.file(join(folder, "index.html")).text();
    const comparison = await Bun.file(join(folder, "compare.html")).text();
    expect(await textOf(landing, '[data-i18n="studio.files.footR"]')).toEqual([
      desktop,
    ]);
    const [answer] = await textOf(landing, '[data-i18n="faq.a1"]');
    for (const phrase of [browser, desktop, excluded])
      expect(answer, loc).toContain(phrase);
    const faq = graphOf(readJsonLd(landing)).find(
      (n) => n["@type"] === "FAQPage",
    )!;
    const [first] = faq.mainEntity as { acceptedAnswer: { text: string } }[];
    expect(first!.acceptedAnswer.text, loc).toBe(answer!);
    const notes = await textOf(comparison, '[data-i18n="cmp.n.065"]');
    expect(notes).toHaveLength(4);
    for (const note of notes) expect(note, loc).toContain(excluded);
  }
  expect(index.toLowerCase()).not.toContain("export everything");
  expect(compare.toLowerCase()).not.toContain("export everything");
});

test("the download lists left-to-right PDF and keeps RTL Word and EPUB in the preview", async () => {
  const limits = {
    en: ["left-to-right PDF", "The source preview includes"],
    fr: [
      "PDF pour les textes de gauche à droite",
      "La préversion depuis les sources inclut",
    ],
    es: [
      "PDF para texto de izquierda a derecha",
      "La versión preliminar desde el código fuente incluye",
    ],
    ar: ["PDF للنصوص من اليسار إلى اليمين", "تدعم نسخة المصدر"],
    fa: ["PDF برای متن چپ‌به‌راست", "پیش‌نمایش کد منبع از"],
  } as const;
  for (const loc of SITE_LOCALES) {
    const [pdf, preview] = limits[loc];
    const folder = loc === "en" ? site : join(site, loc);
    const landing = await Bun.file(join(folder, "index.html")).text();
    const comparison = await Bun.file(join(folder, "compare.html")).text();
    const graph = graphOf(readJsonLd(landing));
    const app = graph.find((n) => n["@type"] === "SoftwareApplication")!;
    const faq = graph.find((n) => n["@type"] === "FAQPage")!;
    const answers = faq.mainEntity as { acceptedAnswer: { text: string } }[];
    const [imports] = await textOf(landing, '[data-i18n="faq.a7"]');
    const [books] = await textOf(landing, '[data-i18n="faq.a9"]');
    const [files] = await textOf(landing, '[data-i18n="studio.files.body"]');
    const [publishing] = await textOf(landing, '[data-i18n="write.books.b3"]');
    for (const claim of [
      files,
      publishing,
      imports,
      answers[6]!.acceptedAnswer.text,
    ]) {
      expect(claim, loc).toContain(pdf);
      expect(claim, loc).not.toMatch(/\bRTL\b|راست‌به‌چپ|من اليمين إلى اليسار/);
    }
    const notes = await textOf(comparison, '[data-i18n="cmp.n.045"]');
    expect(notes, loc).toHaveLength(4);
    for (const note of notes)
      expect(note, loc).not.toMatch(/RTL|w:bidi|راست‌به‌چپ/);
    const features = app.featureList as string[];
    expect(features.join(" "), loc).toContain(pdf);
    const print = await textOf(comparison, '[data-i18n="cmp.n.053"]');
    expect(print, loc).toHaveLength(4);
    const localized =
      Bun.semver.order(`v${app.softwareVersion}`, FIRST_LOCALIZED_RELEASE) >= 0;
    for (const claim of [books, answers[8]!.acceptedAnswer.text, ...print]) {
      expect(claim?.includes(preview), loc).toBe(!localized);
      expect(claim, loc).toContain("EPUB 3");
    }
    if (loc === "en") {
      const rtl = features.find((line) =>
        line.includes("page-progression-direction"),
      );
      expect(rtl?.includes(preview)).toBe(!localized);
    }
  }
});

test("history distinguishes named drafts from automatic versions in every language", async () => {
  const claims = {
    en: [
      "NAMED DRAFTS",
      "The server keeps fewer automatic versions as they age.",
    ],
    fr: [
      "VERSIONS NOMMÉES",
      "Avec le temps, le serveur conserve moins de versions automatiques.",
    ],
    es: [
      "BORRADORES CON NOMBRE",
      "Con el tiempo, el servidor conserva menos versiones automáticas.",
    ],
    ar: [
      "مسودات مسمّاة",
      "يحتفظ الخادم بعدد أقل من الإصدارات التلقائية بمرور الوقت.",
    ],
    fa: [
      "پیش‌نویس‌های نام‌گذاری‌شده",
      "سرور به‌مرور زمان نسخه‌های خودکار کمتری نگه می‌دارد.",
    ],
  } as const;
  for (const loc of SITE_LOCALES) {
    const folder = loc === "en" ? site : join(site, loc);
    const landing = await Bun.file(join(folder, "index.html")).text();
    const comparison = await Bun.file(join(folder, "compare.html")).text();
    const [label, limit] = claims[loc];
    expect(await textOf(landing, '[data-i18n="prod.hist.matR"]'), loc).toEqual([
      label,
    ]);
    const [history] = await textOf(landing, '[data-i18n="prod.call2.body"]');
    expect(history, loc).toContain(limit);
    const app = graphOf(readJsonLd(landing)).find(
      (n) => n["@type"] === "SoftwareApplication",
    )!;
    expect((app.featureList as string[]).join(" "), loc).toContain(limit);
    const notes = await textOf(comparison, '[data-i18n="cmp.n.029"]');
    expect(notes, loc).toHaveLength(4);
    for (const note of notes) expect(note, loc).toContain(limit);
  }
  expect(index.toLowerCase()).not.toContain("every draft kept");
  for (const html of [index, compare])
    expect(html.toLowerCase()).not.toContain("every session");
});

test("each comparison ties server retention to the measured run and links the conditions", async () => {
  for (const loc of SITE_LOCALES) {
    const html =
      loc === "en"
        ? compare
        : await Bun.file(join(site, loc, "compare.html")).text();
    const [result] = await textOf(html, '[data-i18n="cmp.cta.p1Body"]');
    expect(result, loc).toContain("D-small");
    expect(result, loc).toContain(loc === "fa" ? "۲۰۰" : "200");
    const reports = await textOf(
      html,
      '.cmp-proof-item a[href="https://github.com/HMarzban/manent/blob/main/docs/benchmark/report.md"]',
    );
    const landing =
      loc === "en"
        ? index
        : await Bun.file(join(site, loc, "index.html")).text();
    expect(reports, loc).toHaveLength(1);
    expect(reports, loc).toEqual(
      await textOf(landing, '#never-lose [data-i18n="deck.c1.benchLink"]'),
    );
    const [formats] = await textOf(html, '[data-i18n="cmp.cta.p4Body"]');
    expect(formats, loc).toContain("LTR");
  }
  expect(await textOf(compare, '[data-i18n="cmp.cta.p1Body"]')).toEqual([
    "In one D-small test, the server retained all acknowledged updates across 200 forced stops. Power cuts were not tested.",
  ]);
});

test("each locale offers a revision exercise and scopes the download, benchmark and room claims", async () => {
  const stable = graphOf(readJsonLd(index)).find(
    (n) => n["@type"] === "SoftwareApplication",
  )!;
  expect(stable.softwareVersion).toMatch(/^\d+\.\d+\.\d+$/);
  const tag = `v${stable.softwareVersion}`;
  const allLanguages = SITE_LOCALES.map((loc) => LOCALE_META[loc].bcp47);
  const localized = Bun.semver.order(tag, FIRST_LOCALIZED_RELEASE) >= 0;
  expect(tag).toBe(localized ? "v0.1.2" : "v0.1.1");
  expect(allLanguages).toEqual(["en-GB", "ar", "fa-IR", "fr-FR", "es-ES"]);
  const notice = '[data-i18n="dl.sub"]';
  for (const loc of SITE_LOCALES) {
    const folder = loc === "en" ? site : join(site, loc);
    const landing = await Bun.file(join(folder, "index.html")).text();
    const comparison = await Bun.file(join(folder, "compare.html")).text();
    const system = await Bun.file(join(folder, "design-system.html")).text();
    expect((await textOf(system, ".ds-cta-copy"))[0]).toContain(tag);
    expect((await textOf(comparison, ".cmp-hero-lede"))[0]).toContain(tag);
    const [message] = await textOf(landing, notice);
    expect(message).toBeTruthy();
    for (const [html, count] of [
      [landing, 2],
      [comparison, 2],
      [system, 1],
    ] as const) {
      const app = graphOf(readJsonLd(html)).find(
        (n) => n["@type"] === "SoftwareApplication",
      )!;
      expect(app.softwareVersion, loc).toBe(stable.softwareVersion);
      expect(app.inLanguage, loc).toEqual(localized ? allLanguages : ["en-GB"]);
      expect(app.isBasedOn, loc).toEqual({
        "@type": "SoftwareSourceCode",
        "@id": `${SITE_ORIGIN}#code`,
        inLanguage: allLanguages,
      });
      expect(await textOf(html, "bdi[data-release]"), loc).toEqual(
        Array(count).fill(tag),
      );
      expect(await textOf(html, notice), loc).toEqual(
        Array(count).fill(message),
      );
    }
    const howTo = graphOf(readJsonLd(landing)).find(
      (n) => n["@type"] === "HowTo",
    )!;
    expect((howTo.step as { text: string }[])[0]!.text, loc).toContain(
      message!,
    );
    if (loc !== "en") {
      for (const packPrefix of ["", "compare-", "ds-"]) {
        const pack = await Bun.file(
          join(site, "assets", `i18n-${packPrefix}${loc}.js`),
        ).text();
        expect(pack.includes(tag), loc).toBe(false);
      }
    }
    const prefix = loc === "en" ? "./" : "../";
    const links: string[] = [];
    await new HTMLRewriter()
      .on("#sample a", {
        element(el) {
          links.push(el.getAttribute("href")!);
        },
      })
      .transform(new Response(landing))
      .text();
    expect(links, loc).toEqual([
      prefix + "sample.fountain",
      prefix + "sample.pdf",
    ]);
    const [task] = await textOf(landing, "#sample");
    expect(task).toContain("Five minutes.");
    expect(task).toContain("Two minutes.");
    for (const selector of [".lp-hero", "#download"]) {
      expect((await textOf(landing, selector))[0]).toContain(tag);
    }
    const [typing] = await textOf(landing, '[data-i18n="write.books.bench"]');
    for (const value of ["D-modest", "120", "117", "342"])
      expect(typing).toContain(value);
    for (const html of [landing, comparison]) {
      const [main] = await textOf(html, "main");
      expect(main).toContain("localhost");
      expect(main).toContain("HTTP");
      expect(main).not.toContain("HTTPS");
      expect(main).toContain(tag);
      expect(main).not.toMatch(/\b0[.,]1\s?ms/);
    }
  }
  expect(index).not.toContain("Lose nothing");
  expect(await textOf(index, ".masthead .lp-star-btn")).toEqual([]);
  expect(await textOf(index, ".m-sheet-foot .lp-star-btn")).toEqual([]);
  expect(await textOf(index, "#download [data-installer]")).toHaveLength(1);
  expect(await textOf(index, "[data-installer]")).toHaveLength(1);
  expect(index).not.toContain("0 words lost");
  expect(index).toContain("Replay the benchmark");
  const replay = await Bun.file(join(site, "assets", "landing.js")).text();
  expect(replay).not.toContain("Running 200-kill");
  expect(replay).not.toContain("0.1 ms");
});

test("index.html and compare.html reflect Stage 5 and Ghost Follow capabilities", async () => {
  const indexGraph = graphOf(readJsonLd(index));
  const app = indexGraph.find((n) => n["@type"] === "SoftwareApplication")!;
  const features = (app.featureList as string[]).join("\n");
  const [indexMain = ""] = await textOf(index, "main");
  const [compareMain = ""] = await textOf(compare, "main");

  expect(page.measured.length).toBe(0);
  expect(indexMain).toContain("3.9% spread across the start, middle and end");
  expect(indexMain).toContain("Book typing was not measured");
  expect(indexMain).not.toContain("within 3.9% of page 1");
  expect(indexMain).toContain("D-modest");
  expect(indexMain).toContain("10.1 ms p50 at 120 pages");
  expect(indexMain).toContain("200 times in a row");
  expect(indexMain).toContain("D-small");
  expect(index).not.toContain("/tree/main/bench");
  expect(compare).not.toContain("/tree/main/bench");
  expect(notFound).not.toContain("/tree/main/bench");

  for (const needle of [
    "MOS 2.8.5",
    "Autoscript WinPlus-IP",
    "Desktop LAN MOS relay",
    "mock MOS prompter",
    "Take control",
    "Take over",
    "Stop controlling",
    "Free scroll",
    "Lower third",
    "Over the shoulder",
    "Full screen",
    "Save template…",
    "Project settings → Templates",
    "Can view",
    "In the grid",
    "Side by side",
    "As it was",
    "Ghost Follow",
    "Back to …",
    "EPUB 3",
    "Markdown",
  ]) {
    expect(features, `JSON-LD featureList includes "${needle}"`).toContain(
      needle,
    );
    expect(indexMain, `index.html <main> includes "${needle}"`).toContain(
      needle,
    );
    expect(compareMain, `compare.html <main> includes "${needle}"`).toContain(
      needle,
    );
  }
  for (const needle of [
    "Source Serif 4",
    "facing spreads",
    "Table of Contents",
    "Book checks",
  ]) {
    expect(features, `JSON-LD featureList includes "${needle}"`).toContain(
      needle,
    );
    expect(indexMain, `index.html <main> includes "${needle}"`).toContain(
      needle,
    );
  }
});

test("index.html, compare.html and design-system.html reflect 5-language, RTL and multi-calendar capabilities", async () => {
  const indexGraph = graphOf(readJsonLd(index));
  const app = indexGraph.find((n) => n["@type"] === "SoftwareApplication")!;
  const features = (app.featureList as string[]).join("\n");
  const faq = indexGraph.find((n) => n["@type"] === "FAQPage")!;
  const wont = (
    faq.mainEntity as { name: string; acceptedAnswer: { text: string } }[]
  ).find((q) => q.name === "What won't Manent do?")!;
  const [indexMain = ""] = await textOf(index, "main");
  const [compareMain = ""] = await textOf(compare, "main");
  const [dsMain = ""] = await textOf(designSystem, "main");

  for (const needle of [
    "GCC Arabic",
    "Persian",
    "Solar Hijri",
    "Lunar Hijri",
    "script.direction",
    "Layout Engine v4",
  ]) {
    expect(indexMain, `index.html <main> includes "${needle}"`).toContain(
      needle,
    );
    expect(compareMain, `compare.html <main> includes "${needle}"`).toContain(
      needle,
    );
  }
  for (const needle of [
    "IBM Plex Sans Arabic",
    "Vazirmatn Variable",
    "Solar Hijri",
    "Lunar Hijri",
    "script.direction",
    "U+202F",
    "page-progression-direction",
  ]) {
    expect(features, `JSON-LD featureList includes "${needle}"`).toContain(
      needle,
    );
  }
  for (const needle of [
    "IBM Plex Sans Arabic",
    "Vazirmatn Variable",
    "DirectionProvider",
    "stock-rtl",
    ".mn-dir-icon",
    "Solar Hijri",
    "Lunar Hijri",
  ]) {
    expect(dsMain, `design-system.html <main> includes "${needle}"`).toContain(
      needle,
    );
  }
  expect(wont.acceptedAnswer.text).toContain("Layout Engine v4");
  expect(wont.acceptedAnswer.text).not.toContain("HarfBuzz");
  expect(indexMain).not.toContain("HarfBuzz");
});

const toSiteRel = (ref: string): string => {
  const bare = stripStamp(ref).split("#")[0]!;
  if (bare.startsWith(SITE_ORIGIN)) return bare.slice(SITE_ORIGIN.length);
  if (bare.startsWith(SITE_BASE_PATH)) return bare.slice(SITE_BASE_PATH.length);
  return bare;
};

test("every mutable local asset reference across all site/*.html pages carries its exact ?v=<sha256> stamp and font preload matches site.css verbatim", async () => {
  const htmlFiles = (await readdir(site, { withFileTypes: true }))
    .filter((entry) => entry.isFile() && entry.name.endsWith(".html"))
    .map((entry) => entry.name)
    .toSorted();
  expect(htmlFiles).toContain("index.html");
  expect(htmlFiles).toContain("compare.html");
  expect(htmlFiles).toContain("404.html");

  const hashCache = new Map<string, string>();
  const expectedHash = async (relPath: string): Promise<string> => {
    const hit = hashCache.get(relPath);
    if (hit !== undefined) return hit;
    const hash = await hashFile(join(site, relPath));
    hashCache.set(relPath, hash);
    return hash;
  };

  const css = await Bun.file(join(site, "assets", "site.css")).text();
  const landingCss = await Bun.file(join(site, "assets", "landing.css")).text();
  const cssFontUrlRe = new RegExp(
    "url\\(['\"]?(\\.\\./fonts/[^)'\"]+)['\"]?\\)",
    "g",
  );
  const cssFontUrls = [...css.matchAll(cssFontUrlRe)].map(([, u]) =>
    u!.replace(/^\.\.\//, ""),
  );
  const landingFontUrls = [...landingCss.matchAll(cssFontUrlRe)].map(([, u]) =>
    u!.replace(/^\.\.\//, ""),
  );
  expect(cssFontUrls.length).toBeGreaterThan(0);
  expect(landingFontUrls.length).toBeGreaterThan(0);
  for (const [label, urls] of [
    ["site.css", cssFontUrls],
    ["landing.css", landingFontUrls],
  ] as const) {
    for (const fontUrl of urls) {
      const rel = stripStamp(fontUrl);
      expect(stampOf(fontUrl), `${label} ${fontUrl}`).toBe(
        await expectedHash(rel),
      );
    }
  }
  const landingFontRels = landingFontUrls.map(stripStamp);
  for (const rtlFont of [
    "fonts/inter-latin-ext-var.woff2",
    "fonts/ibm-plex-sans-arabic-400.woff2",
    "fonts/ibm-plex-sans-arabic-500.woff2",
    "fonts/ibm-plex-sans-arabic-600.woff2",
    "fonts/ibm-plex-sans-arabic-700.woff2",
    "fonts/vazirmatn-arabic-var.woff2",
  ]) {
    expect(landingFontRels, `landing.css declares ${rtlFont}`).toContain(
      rtlFont,
    );
  }

  const preloadFontUrls: string[] = [];
  const checkedRefs: string[] = [];

  const assertStamped = async (label: string, ref: string): Promise<void> => {
    checkedRefs.push(label);
    const rel = toSiteRel(ref);
    expect(stampOf(ref), `${label} (${ref})`).toBe(await expectedHash(rel));
  };

  for (const file of htmlFiles) {
    const html = await Bun.file(join(site, file)).text();
    const read = await readPage(html);

    for (const { tag, attributes } of read.elements) {
      if (tag === "html") {
        const spriteRef = attributes.get("data-m-sprite");
        if (spriteRef) await assertStamped(`${file} data-m-sprite`, spriteRef);
        for (const loc of ["ar", "fa", "fr", "es"] as const) {
          const packRef = attributes.get(`data-i18n-${loc}`);
          expect(packRef, `${file} declares data-i18n-${loc}`).toBeTruthy();
          await assertStamped(`${file} data-i18n-${loc}`, packRef!);
          const pagePackRef = attributes.get(`data-i18n-page-${loc}`);
          if (pagePackRef) {
            await assertStamped(`${file} data-i18n-page-${loc}`, pagePackRef);
          }
        }
      } else if (tag === "link") {
        const rel = attributes.get("rel") ?? "";
        const href = attributes.get("href") ?? "";
        if (
          ["stylesheet", "preload", "icon", "apple-touch-icon"].includes(rel) &&
          href &&
          !href.startsWith("data:")
        ) {
          await assertStamped(`${file} link[rel=${rel}]`, href);
          if (rel === "preload" && attributes.get("as") === "font") {
            preloadFontUrls.push(
              href.startsWith(SITE_BASE_PATH)
                ? href.slice(SITE_BASE_PATH.length)
                : href,
            );
          }
        }
      } else if (tag === "script") {
        const src = attributes.get("src");
        if (src) await assertStamped(`${file} script[src]`, src);
      } else if (tag === "use") {
        const href = attributes.get("href") ?? "";
        expect(href, `${file} <use> places ?v= before #`).toMatch(
          /\?v=[0-9a-f]{8}#/,
        );
        await assertStamped(`${file} use[href]`, href);
      } else if (tag === "meta") {
        const prop = attributes.get("property");
        const name = attributes.get("name");
        const content = attributes.get("content") ?? "";
        if (prop === "og:image" || name === "twitter:image") {
          expect(
            content.startsWith(SITE_ORIGIN),
            `${file} ${prop ?? name}`,
          ).toBe(true);
          await assertStamped(`${file} ${prop ?? name}`, content);
        }
      } else if (tag === "video") {
        const poster = attributes.get("poster");
        if (poster) await assertStamped(`${file} video[poster]`, poster);
      } else if (tag === "source" || tag === "track") {
        const src = attributes.get("src");
        if (src) await assertStamped(`${file} ${tag}[src]`, src);
      } else if (tag === "a" && attributes.has("data-watch")) {
        const href = attributes.get("href") ?? "";
        await assertStamped(`${file} a[data-watch]`, href);
      }
    }

    const ldMatch = html.match(
      new RegExp('<script type="application/ld\\+json">([\\s\\S]*?)</script>'),
    );
    if (ldMatch?.[1]) {
      const graph = graphOf(JSON.parse(ldMatch[1]) as Record<string, unknown>);
      for (const node of graph) {
        for (const key of [
          "image",
          "screenshot",
          "thumbnailUrl",
          "contentUrl",
        ]) {
          const value = node[key];
          if (typeof value === "string") {
            expect(
              value.startsWith(SITE_ORIGIN),
              `${file} JSON-LD ${key}`,
            ).toBe(true);
            await assertStamped(`${file} JSON-LD ${key}`, value);
          }
        }
        const primary = node.primaryImageOfPage as
          { url?: unknown } | undefined;
        if (typeof primary?.url === "string") {
          expect(
            primary.url.startsWith(SITE_ORIGIN),
            `${file} JSON-LD primaryImageOfPage.url`,
          ).toBe(true);
          await assertStamped(
            `${file} JSON-LD primaryImageOfPage.url`,
            primary.url,
          );
        }
      }
    }
  }

  expect(checkedRefs.length).toBeGreaterThan(20);
  expect(preloadFontUrls.length).toBe(htmlFiles.length);
  for (const fontUrl of preloadFontUrls) {
    expect(cssFontUrls).toContain(fontUrl);
    expect(landingFontUrls).toContain(fontUrl);
  }
});

test("site stylesheets keep tab selectors scoped, directional accent borders square, and .closing theme-driven", async () => {
  const siteCss = await Bun.file(join(site, "assets", "site.css")).text();
  const landingCss = await Bun.file(join(site, "assets", "landing.css")).text();
  const compareCss = await Bun.file(join(site, "assets", "compare.css")).text();
  const playgroundsCss = await Bun.file(
    join(site, "assets", "playgrounds.css"),
  ).text();
  const dsCss = await Bun.file(
    join(site, "assets", "design-system.css"),
  ).text();

  // Never declare an unscoped [role="tab"] rule that can leak into modal palettes.
  const unscopedTab = new RegExp('^\\s*\\[role="tab"\\]', "m");
  expect(unscopedTab.test(siteCss)).toBe(false);

  // .closing must inherit active studio theme tokens rather than forcing a dark slab.
  const closingBlock = siteCss.match(/\.closing\s*\{([^}]*)\}/)?.[1] ?? "";
  expect(closingBlock).not.toContain("--code-bg");
  expect(closingBlock).not.toContain("--code-fg");

  // All active in-page spy surfaces standardize on aria-current="location" (never "true").
  for (const [label, css] of [
    ["landing.css", landingCss],
    ["compare.css", compareCss],
    ["design-system.css", dsCss],
  ] as const) {
    expect(css, `${label} styles aria-current=location`).toContain(
      'aria-current="location"',
    );
    expect(css, `${label} retires aria-current=true`).not.toContain(
      'aria-current="true"',
    );
  }

  // Elements with directional accent borders stay strictly square (border-radius: 0).
  const squareSelectors: [string, string, RegExp][] = [
    ["site.css .pledge", siteCss, /\.pledge\s*\{([^}]*)\}/],
    ["landing.css .m-sheet-link", landingCss, /\.m-sheet-link\s*\{([^}]*)\}/],
    [
      "playgrounds.css .pg-pal-item",
      playgroundsCss,
      /\.pg-pal-item\s*\{([^}]*)\}/,
    ],
    [
      "playgrounds.css .inst-hist-snap",
      playgroundsCss,
      /\.inst-hist-snap\s*\{([^}]*)\}/,
    ],
    [
      "playgrounds.css .inst-rev-sheet",
      playgroundsCss,
      /\.inst-rev-sheet\s*\{([^}]*)\}/,
    ],
    [
      "playgrounds.css .inst-files-sheet[data-kind=notice]",
      playgroundsCss,
      new RegExp(
        '\\.inst-files-sheet\\[data-kind="notice"\\]\\s*\\{([^}]*)\\}',
      ),
    ],
    ["design-system.css .ds-spec-note", dsCss, /\.ds-spec-note\s*\{([^}]*)\}/],
  ];
  for (const [label, css, pattern] of squareSelectors) {
    const body = css.match(pattern)?.[1] ?? "";
    expect(body, `${label} exists`).toBeTruthy();
    expect(body, `${label} uses border-radius: 0`).toMatch(
      /border-radius:\s*0\s*;/,
    );
  }
});

test("all four site pages share unified navigation landmarks, masthead/sheet parity, unique scenes, and exact aria-current", async () => {
  const htmlByFile: Record<string, string> = {
    "index.html": index,
    "compare.html": compare,
    "design-system.html": designSystem,
    "404.html": notFound,
  };
  const expectedCurrentHref: Record<string, string | null> = {
    "index.html": "#top",
    "compare.html": "compare.html",
    "design-system.html": "design-system.html",
    "404.html": null,
  };

  for (const [file, read] of Object.entries(ALL_PAGES)) {
    const html = htmlByFile[file]!;

    // Every <nav> has a non-empty accessible name and all <nav> names on the page are unique.
    const navNames: string[] = [];
    for (const { tag, attributes } of read.elements) {
      if (tag !== "nav") continue;
      const ariaLabel = attributes.get("aria-label")?.trim() ?? "";
      const labelledBy = attributes.get("aria-labelledby")?.trim() ?? "";
      const name = ariaLabel || (labelledBy ? `#${labelledBy}` : "");
      expect(name.length, `${file} <nav> accessible name`).toBeGreaterThan(0);
      navNames.push(name);
    }
    expect(
      new Set(navNames).size,
      `${file} unique <nav> names (${navNames.join(", ")})`,
    ).toBe(navNames.length);

    // Zero prohibited aria-label on generic <div> elements without an explicit ARIA role.
    const bareLabeledDivs = read.elements.filter(
      ({ tag, attributes }) =>
        tag === "div" &&
        attributes.has("aria-label") &&
        !attributes.has("role"),
    );
    expect(bareLabeledDivs.length, `${file} bare <div aria-label>`).toBe(0);

    // main#main carries tabindex="-1" for programmatic skip-link focus transfer.
    const mainEl = read.elements.find(
      ({ tag, attributes }) =>
        tag === "main" && attributes.get("id") === "main",
    );
    expect(
      mainEl?.attributes.get("tabindex"),
      `${file} main#main tabindex`,
    ).toBe("-1");

    // Shared runtime & masthead/drawer parity across all 4 pages.
    const scripts = read.elements
      .filter(({ tag }) => tag === "script")
      .map(({ attributes }) => attributes.get("src") ?? "");
    expect(
      scripts.some((src) => stripStamp(src).endsWith("assets/nav.js")),
      `${file} loads nav.js`,
    ).toBe(true);
    expect(
      read.elements.some(({ attributes }) =>
        attributes.has("data-pg-palette-open"),
      ),
      `${file} has command palette trigger`,
    ).toBe(true);
    expect(
      read.elements.some(({ attributes }) =>
        attributes.has("data-motion-toggle"),
      ),
      `${file} has motion toggle`,
    ).toBe(true);
    expect(
      read.elements.some(
        ({ tag, attributes }) =>
          tag === "a" &&
          attributes.get("href") === "https://github.com/HMarzban/manent" &&
          (attributes.get("class") ?? "").includes("lp-star-btn"),
      ),
      `${file} has Star on GitHub button`,
    ).toBe(true);
    expect(
      read.elements.some(({ attributes }) => attributes.has("data-get")),
      `${file} has Download CTA`,
    ).toBe(true);
    expect(
      read.elements.some(
        ({ tag, attributes }) =>
          tag === "button" &&
          attributes.get("aria-controls") === "site-nav-drawer",
      ),
      `${file} has mobile sheet button`,
    ).toBe(true);
    expect(
      read.elements.some(
        ({ tag, attributes }) =>
          tag === "dialog" &&
          attributes.get("id") === "site-nav-drawer" &&
          (attributes.get("class") ?? "").includes("m-nav-sheet"),
      ),
      `${file} has top-layer mobile sheet dialog`,
    ).toBe(true);

    // Appearance control contract: theme popover on non-DS pages, stateless Sun/Moon on DS.
    if (file === "design-system.html") {
      const dsScheme = read.elements.find(({ attributes }) =>
        attributes.has("data-ds-masthead-scheme"),
      );
      expect(dsScheme, `${file} has stateless scheme button`).toBeDefined();
      expect(
        dsScheme?.attributes.has("aria-pressed"),
        `${file} stateless scheme button omits aria-pressed`,
      ).toBe(false);
    } else {
      expect(
        read.elements.some(({ attributes }) =>
          attributes.has("data-theme-picker"),
        ),
        `${file} has studio theme picker`,
      ).toBe(true);
    }

    // Zero legacy drawer drift or inline style attributes.
    expect(html, `${file} retires .lp-drawer-star`).not.toContain(
      "lp-drawer-star",
    );
    expect(html, `${file} retires details.nav-drawer`).not.toContain(
      'class="nav-drawer"',
    );
    expect(
      read.elements.some(({ attributes }) => attributes.has("style")),
      `${file} zero inline style attributes`,
    ).toBe(false);

    // Exact aria-current="page" links per page (none on 404.html).
    const currentPageLinks = read.elements.filter(
      ({ tag, attributes }) =>
        tag === "a" && attributes.get("aria-current") === "page",
    );
    const expectedHref = expectedCurrentHref[file];
    if (expectedHref === null) {
      expect(
        currentPageLinks.length,
        `${file} has zero aria-current=page`,
      ).toBe(0);
    } else {
      expect(
        currentPageLinks.length,
        `${file} marks active page in primary nav, footer, sheet, and footer langs`,
      ).toBe(4);
      for (const link of currentPageLinks) {
        const want = link.attributes.has("hreflang")
          ? file === "index.html"
            ? "./"
            : expectedHref
          : expectedHref;
        expect(link.attributes.get("href"), `${file} aria-current href`).toBe(
          want,
        );
      }
    }

    // Zero duplicate [data-scene] or [data-footer-scene] labels within any page.
    const scenes = [
      ...valuesIn(read, "data-scene"),
      ...valuesIn(read, "data-footer-scene"),
    ];
    expect(
      scenes.length,
      `${file} declares scene labels`,
    ).toBeGreaterThanOrEqual(2);
    expect(
      new Set(scenes).size,
      `${file} unique scene labels (${scenes.join(" | ")})`,
    ).toBe(scenes.length);
  }
});

test("watch recording theatre shares audio toggle, SR live track, 8 chapter seek points, 1920x928 video, and token-only CSS across content pages", async () => {
  for (const [file, read] of Object.entries(PAGES)) {
    const dialog = read.elements.find(
      ({ tag, attributes }) =>
        tag === "dialog" && attributes.get("id") === "watch",
    );
    expect(dialog, `${file} has #watch dialog`).toBeDefined();

    const video = read.elements.find(
      ({ tag, attributes }) =>
        tag === "video" &&
        (attributes.get("class") ?? "").includes("watch-video"),
    );
    expect(video?.attributes.get("width"), `${file} video width`).toBe("1920");
    expect(video?.attributes.get("height"), `${file} video height`).toBe("928");
    expect(
      video?.attributes.has("muted"),
      `${file} video omits hardcoded muted attr`,
    ).toBe(false);

    const track = read.elements.find(
      ({ tag, attributes }) =>
        tag === "track" && attributes.get("kind") === "captions",
    );
    expect(track, `${file} keeps WebVTT captions track`).toBeDefined();
    expect(
      track?.attributes.has("default"),
      `${file} captions track omits default attr`,
    ).toBe(false);

    const audioBtn = read.elements.find(
      ({ tag, attributes }) =>
        tag === "button" && attributes.has("data-watch-audio"),
    );
    const liveCue = read.elements.find(({ attributes }) =>
      attributes.has("data-watch-live"),
    );
    const controlsBar = read.elements.find(({ attributes }) =>
      attributes.has("data-watch-controls"),
    );
    const rangeInput = read.elements.find(
      ({ tag, attributes }) =>
        tag === "input" && attributes.has("data-watch-range"),
    );
    expect(
      audioBtn?.attributes.get("aria-pressed"),
      `${file} audio default`,
    ).toBe("true");
    expect(
      liveCue,
      `${file} has visually-hidden live cue status`,
    ).toBeDefined();
    expect(
      controlsBar,
      `${file} has custom archival transport strip`,
    ).toBeDefined();
    expect(
      controlsBar?.attributes.has("hidden"),
      `${file} transport strip hidden until JS hydrates`,
    ).toBe(true);
    expect(rangeInput?.attributes.get("type"), `${file} seek range`).toBe(
      "range",
    );
    expect(rangeInput?.attributes.get("max"), `${file} seek range max`).toBe(
      "105",
    );
    expect(
      read.elements.some(({ attributes }) =>
        attributes.has("data-watch-caption-bar"),
      ),
      `${file} retires redundant caption bar`,
    ).toBe(false);

    const chapGroup = read.elements.find(
      ({ tag, attributes }) =>
        tag === "div" && attributes.has("data-watch-chapters"),
    );
    expect(chapGroup?.attributes.get("role"), `${file} chapters role`).toBe(
      "group",
    );
    const chapButtons = read.elements.filter(
      ({ tag, attributes }) =>
        tag === "button" && attributes.has("data-watch-seek"),
    );
    expect(
      chapButtons.map(({ attributes }) => attributes.get("data-watch-seek")),
      `${file} 8 chapter timestamps`,
    ).toEqual(["0", "15", "27", "42", "54", "66", "81", "90"]);
    expect(
      chapButtons[0]?.attributes.get("aria-current"),
      `${file} first chapter active step`,
    ).toBe("step");
    expect(
      chapButtons.some(
        ({ attributes }) => attributes.get("aria-current") === "true",
      ),
      `${file} never uses aria-current=true on chapters`,
    ).toBe(false);
  }

  const landingCss = await Bun.file(join(site, "assets", "landing.css")).text();
  const watchSection =
    landingCss.match(
      new RegExp(
        "17\\. Recording Modal Dialog \\(#watch\\)([\\s\\S]*?)18\\. Progressive Native CSS",
      ),
    )?.[1] ?? "";
  expect(
    watchSection.length,
    "landing.css has Section 17 watch CSS",
  ).toBeGreaterThan(200);
  expect(watchSection, "landing.css styles aria-current=step").toContain(
    'aria-current="step"',
  );
  expect(watchSection, "landing.css styles .watch-audio-btn").toContain(
    ".watch-audio-btn",
  );
  expect(watchSection, "landing.css styles .watch-controls").toContain(
    ".watch-controls",
  );
  expect(watchSection, "landing.css styles .watch-range").toContain(
    ".watch-range",
  );
  expect(watchSection, "landing.css retires .watch-caption-bar").not.toContain(
    ".watch-caption-bar",
  );
  expect(watchSection, "watch CSS has zero hardcoded #08090a").not.toContain(
    "#08090a",
  );
  expect(watchSection, "watch CSS has zero hardcoded hex or rgb()").not.toMatch(
    /#[0-9a-f]{3,8}\b|rgb\(/i,
  );
  expect(
    watchSection,
    "landing.css locks scroll for sheet and palette dialogs too",
  ).toContain("dialog.m-nav-sheet[open]");
  expect(watchSection, "landing.css locks scroll for palette dialog").toContain(
    "dialog.pg-palette[open]",
  );
  expect(
    landingCss,
    "landing.css gates .m-nav-sep behind visible .m-nav-utils",
  ).toContain(".m-nav-utils:not([hidden]) + .m-nav-sep");

  const navJs = await Bun.file(join(site, "assets", "nav.js")).text();
  expect(navJs, "nav.js coordinates #watch in closeOverlays").toContain(
    'doc.getElementById("watch")',
  );
  expect(navJs, "nav.js guards palMode === demo for handleQuery").toContain(
    'palMode === "demo" && q ? palProv?.handleQuery',
  );
  expect(navJs, "nav.js keeps invariant Pause animations label").not.toContain(
    '"Resume animations"',
  );

  const siteJs = await Bun.file(join(site, "assets", "site.js")).text();
  expect(siteJs, "site.js guards showModal against open dialog").toContain(
    "if (!dialog.open) dialog.showModal()",
  );
  expect(
    siteJs,
    "site.js compares expectedMuted instead of synchronous syncingAudio",
  ).not.toContain("syncingAudio");
});

test("self-hosted RTL and Latin-Ext fonts carry OFL notices and stay strictly off English cold boot in landing.css", async () => {
  const ofl = await Bun.file(join(site, "fonts", "OFL.txt")).text();
  expect(ofl).toContain("Inter Project Authors");
  expect(ofl).toContain("IBM Corp.");
  expect(ofl).toContain("Vazirmatn Project Authors");
  expect(ofl).toContain("SIL OPEN FONT LICENSE Version 1.1");

  expect(
    await Bun.file(join(site, "fonts", "inter-latin-ext-var.woff2")).exists(),
    "inter-latin-ext-var.woff2 exists in site/fonts/",
  ).toBe(true);

  const rawCss = await Bun.file(join(site, "assets", "landing.css")).text();
  expect(
    rawCss,
    "landing.css avoids deprecated woff2-variations",
  ).not.toContain("woff2-variations");
  const css = rawCss.replace(new RegExp("/\\*[\\s\\S]*?\\*/", "g"), "");
  const blockRe = /([^{}]+)\{([^{}]+)\}/g;
  const rtlFontRe = /IBM Plex Sans Arabic|Vazirmatn Variable/;
  const latinExtRe = /Inter Latin-Ext/;
  const allowedAr = new Set([
    "html:lang(ar)",
    '[data-inst-global][data-gl-studio="ar"]',
    '[data-ds-typo][data-ds-script="ar"]',
  ]);
  const allowedFa = new Set([
    "html:lang(fa)",
    '[data-inst-global][data-gl-studio="fa"]',
    '[data-ds-typo][data-ds-script="fa"]',
  ]);
  const allowedLatinExt = new Set([
    "html:is(:lang(fr), :lang(es))",
    '[data-ds-typo]:is([data-ds-script="fr"], [data-ds-script="es"])',
  ]);
  const leakedSelectors: string[] = [];
  const leakedLatinExt: string[] = [];
  const scopedSeen = new Set<string>();
  const latinExtSeen = new Set<string>();
  let fontFaces = 0;
  let latinExtFontFaces = 0;
  let vazirFormatOk = false;
  let latinExtFormatOk = false;

  for (const [, rawSel = "", body = ""] of css.matchAll(blockRe)) {
    const sel = rawSel.trim();
    if (rtlFontRe.test(body)) {
      if (sel === "@font-face") {
        fontFaces += 1;
        if (
          body.includes("Vazirmatn Variable") &&
          body.includes('format("woff2")')
        ) {
          vazirFormatOk = true;
        }
      } else {
        const parts = sel.split(",").map((s) => s.trim());
        if (parts.every((p) => allowedAr.has(p))) {
          expect(body, `${sel} uses IBM Plex Sans Arabic`).toContain(
            "IBM Plex Sans Arabic",
          );
          expect(body, `${sel} omits Vazirmatn Variable`).not.toContain(
            "Vazirmatn Variable",
          );
          for (const p of parts) scopedSeen.add(p);
        } else if (parts.every((p) => allowedFa.has(p))) {
          expect(body, `${sel} uses Vazirmatn Variable`).toContain(
            "Vazirmatn Variable",
          );
          expect(body, `${sel} omits IBM Plex Sans Arabic`).not.toContain(
            "IBM Plex Sans Arabic",
          );
          for (const p of parts) scopedSeen.add(p);
        } else {
          leakedSelectors.push(sel);
        }
      }
    }
    if (latinExtRe.test(body)) {
      if (sel === "@font-face") {
        latinExtFontFaces += 1;
        if (
          body.includes("inter-latin-ext-var.woff2") &&
          body.includes('format("woff2")')
        ) {
          latinExtFormatOk = true;
        }
      } else if (allowedLatinExt.has(sel)) {
        latinExtSeen.add(sel);
      } else {
        leakedLatinExt.push(sel);
      }
    }
  }

  expect(fontFaces).toBe(5);
  expect(vazirFormatOk, 'Vazirmatn Variable uses format("woff2")').toBe(true);
  expect([...scopedSeen].toSorted()).toEqual([
    '[data-ds-typo][data-ds-script="ar"]',
    '[data-ds-typo][data-ds-script="fa"]',
    '[data-inst-global][data-gl-studio="ar"]',
    '[data-inst-global][data-gl-studio="fa"]',
    "html:lang(ar)",
    "html:lang(fa)",
  ]);
  expect(leakedSelectors).toEqual([]);

  expect(latinExtFontFaces).toBe(1);
  expect(
    latinExtFormatOk,
    'Inter Latin-Ext uses inter-latin-ext-var.woff2 with format("woff2")',
  ).toBe(true);
  expect([...latinExtSeen].toSorted()).toEqual([
    '[data-ds-typo]:is([data-ds-script="fr"], [data-ds-script="es"])',
    "html:is(:lang(fr), :lang(es))",
  ]);
  expect(leakedLatinExt).toEqual([]);
});

test("all four site pages share 5-locale switcher parity, #languages workbench, and full per-page locale packs", () => {
  const allLocales = ["en", "ar", "fa", "fr", "es"];

  for (const [file, read] of Object.entries(ALL_PAGES)) {
    const scripts = read.elements
      .filter(({ tag }) => tag === "script")
      .map(({ attributes }) => stripStamp(attributes.get("src") ?? ""));
    expect(
      scripts.some((src) => src.endsWith("assets/i18n.js")),
      `${file} loads assets/i18n.js`,
    ).toBe(true);

    const htmlEl = read.elements.find(({ tag }) => tag === "html")!;
    for (const loc of ["ar", "fa", "fr", "es"] as const) {
      const ref = htmlEl.attributes.get(`data-i18n-${loc}`) ?? "";
      expect(stripStamp(ref), `${file} data-i18n-${loc} path`).toBe(
        file === "404.html"
          ? `/manent/assets/i18n-${loc}.js`
          : `assets/i18n-${loc}.js`,
      );
    }

    expect(
      read.elements.some(({ attributes }) =>
        attributes.has("data-lang-picker"),
      ),
      `${file} has desktop [data-lang-picker]`,
    ).toBe(true);
    expect(
      read.elements.some(({ attributes }) => attributes.has("data-lang-strip")),
      `${file} has mobile [data-lang-strip]`,
    ).toBe(true);

    const opts = read.elements
      .filter(({ attributes }) => attributes.has("data-lang-opt"))
      .map(({ attributes }) => attributes.get("data-lang-opt"));
    expect(opts.length, `${file} has 10 language radio options (5+5)`).toBe(10);
    for (const loc of allLocales) {
      expect(
        opts.filter((v) => v === loc).length,
        `${file} option ${loc} in both desktop and mobile switchers`,
      ).toBe(2);
    }
  }

  const indexScripts = PAGES["index.html"]!.elements.filter(
    ({ tag }) => tag === "script",
  ).map(({ attributes }) => stripStamp(attributes.get("src") ?? ""));
  expect(indexScripts).toContain("assets/global-lab.js");
  expect(
    PAGES["index.html"]!.elements.some(
      ({ tag, attributes }) =>
        tag === "section" && attributes.get("id") === "languages",
    ),
  ).toBe(true);
  expect(
    PAGES["index.html"]!.elements.some(({ attributes }) =>
      attributes.has("data-inst-global"),
    ),
  ).toBe(true);

  const pagePackFiles: readonly (readonly [string, string])[] = [
    ["compare.html", "compare"],
    ["design-system.html", "ds"],
  ];
  for (const [secFile, slug] of pagePackFiles) {
    const read = PAGES[secFile]!;
    const htmlEl = read.elements.find(({ tag }) => tag === "html")!;
    for (const loc of ["ar", "fa", "fr", "es"] as const) {
      const ref = htmlEl.attributes.get(`data-i18n-page-${loc}`) ?? "";
      expect(stripStamp(ref), `${secFile} data-i18n-page-${loc} path`).toBe(
        `assets/i18n-${slug}-${loc}.js`,
      );
      expect(
        stampOf(ref),
        `${secFile} data-i18n-page-${loc} stamped`,
      ).not.toBeNull();
    }
    const mainEl = read.elements.find(
      ({ tag, attributes }) =>
        tag === "main" && attributes.get("id") === "main",
    )!;
    expect(
      mainEl.attributes.get("lang"),
      `${secFile} main drops English-only lang lock`,
    ).toBeUndefined();
    expect(
      mainEl.attributes.get("dir"),
      `${secFile} main drops LTR-only dir lock`,
    ).toBeUndefined();
    expect(
      read.elements.some(({ attributes }) => attributes.has("data-lang-note")),
      `${secFile} retires temporary [data-lang-note] banner`,
    ).toBe(false);
  }

  const dsPage = PAGES["design-system.html"]!;
  for (const sectionId of [
    "brand",
    "themes",
    "typography",
    "surfaces",
    "language-rtl",
    "eye-health",
    "rules",
  ]) {
    expect(
      dsPage.elements.some(
        ({ tag, attributes }) =>
          tag === "section" && attributes.get("id") === sectionId,
      ),
      `design-system.html declares #${sectionId} section`,
    ).toBe(true);
  }
  for (const attr of [
    "data-ds-typo",
    "data-ds-cal",
    "data-ds-prompter",
    "data-ds-bidi",
  ]) {
    expect(
      dsPage.elements.some(({ attributes }) => attributes.has(attr)),
      `design-system.html includes interactive [${attr}] workbench`,
    ).toBe(true);
  }
});

interface SitePack {
  meta: Record<string, string>;
  text: Record<string, string>;
  attr: Record<string, string>;
  ui: Record<string, string>;
}

const collectPageI18nKeys = (
  read: PageParts,
): { text: Set<string>; attr: Set<string> } => {
  const text = new Set<string>();
  const attr = new Set<string>();
  for (const { attributes } of read.elements) {
    const textKey = attributes.get("data-i18n")?.trim();
    if (textKey) text.add(textKey);
    const attrSpec = attributes.get("data-i18n-attr");
    if (attrSpec) {
      for (const pair of attrSpec.split(",")) {
        const idx = pair.indexOf(":");
        if (idx > 0) attr.add(pair.slice(idx + 1).trim());
      }
    }
  }
  return { text, attr };
};

const loadSitePackInVm = (
  code: string,
  expectedLoc: string,
  kind: "base" | "page",
): SitePack => {
  let captured: SitePack | null = null;
  runInNewContext(code, {
    window: {
      ManentI18n: {
        register: (id: string, payload: SitePack) => {
          expect(kind).toBe("base");
          expect(id).toBe(expectedLoc);
          captured = payload;
        },
        registerPage: (
          id: string,
          pageIdOrPayload: string | SitePack,
          maybePayload?: SitePack,
        ) => {
          expect(kind).toBe("page");
          expect(id).toBe(expectedLoc);
          captured =
            typeof pageIdOrPayload === "string"
              ? (maybePayload ?? null)
              : pageIdOrPayload;
        },
      },
    },
  });
  expect(captured, `${expectedLoc} (${kind}) registers payload`).not.toBeNull();
  return captured!;
};

const placeholdersOf = (value: string): string[] =>
  [...value.matchAll(/\{(\w+)\}/g)].map(([, name]) => name!).toSorted();

const makeVmEl = (
  tag: string,
  attrs: Record<string, string> = {},
  text = "",
) => {
  const map = new Map(Object.entries(attrs));
  const listeners = new Map<string, ((ev: { type: string }) => void)[]>();
  return {
    tagName: tag.toUpperCase(),
    lang: attrs.lang ?? "",
    dir: attrs.dir ?? "",
    src: "",
    async: false,
    textContent: text,
    hidden: map.has("hidden"),
    tabIndex: 0,
    dataset: new Proxy<Record<string, string>>(
      {},
      {
        get: (_t, k) =>
          map.get(
            `data-${String(k).replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}`,
          ) ?? "",
        set: (_t, k, v) => {
          map.set(
            `data-${String(k).replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}`,
            String(v),
          );
          return true;
        },
      },
    ),
    getAttribute: (k: string) => (map.has(k) ? map.get(k)! : null),
    setAttribute: (k: string, v: string) => void map.set(k, String(v)),
    removeAttribute: (k: string) => void map.delete(k),
    addEventListener: (t: string, fn: (ev: { type: string }) => void) => {
      const list = listeners.get(t) ?? [];
      list.push(fn);
      listeners.set(t, list);
    },
    dispatchEvent: (ev: { type: string }) => {
      for (const fn of listeners.get(ev.type) ?? []) fn(ev);
    },
    querySelector: (_s: string) => null as unknown,
    querySelectorAll: (_s: string) => [] as unknown[],
    focus: () => {},
    remove: () => {},
  };
};

test("site i18n runtime, all 12 locale packs, and interactive scripts are CSP-safe, key-complete, placeholder-matched, and free of ADR 0032 banned words", async () => {
  const packLocales: readonly Exclude<LocaleId, "en">[] = [
    "ar",
    "fa",
    "fr",
    "es",
  ];
  const strictJsFiles = [
    "assets/i18n.js",
    "assets/global-lab.js",
    "assets/playgrounds.js",
    "assets/compare.js",
    "assets/design-system.js",
    "assets/landing.js",
    ...packLocales.map((loc) => `assets/i18n-${loc}.js`),
    ...packLocales.map((loc) => `assets/i18n-ds-${loc}.js`),
    ...packLocales.map((loc) => `assets/i18n-compare-${loc}.js`),
  ];
  const forbiddenRuntime = new RegExp(
    "\\bfetch\\s*\\(|XMLHttpRequest|\\.innerHTML\\b",
  );

  for (const rel of strictJsFiles) {
    const code = await Bun.file(join(site, rel)).text();
    expect(() => assertCspSafe(code), `${rel} CSP check`).not.toThrow();
    expect(
      forbiddenRuntime.test(code),
      `${rel} forbids fetch/XHR/innerHTML`,
    ).toBe(false);
  }

  // Collect per-page data-i18n and data-i18n-attr keys across all 4 HTML pages.
  const indexKeys = collectPageI18nKeys(ALL_PAGES["index.html"]!);
  const notFoundKeys = collectPageI18nKeys(ALL_PAGES["404.html"]!);
  const dsHtmlKeys = collectPageI18nKeys(ALL_PAGES["design-system.html"]!);
  const cmpHtmlKeys = collectPageI18nKeys(ALL_PAGES["compare.html"]!);

  const baseTextKeys = new Set([...indexKeys.text, ...notFoundKeys.text]);
  const baseAttrKeys = new Set([...indexKeys.attr, ...notFoundKeys.attr]);
  const dsOnlyTextKeys = new Set(
    [...dsHtmlKeys.text].filter((k) => !baseTextKeys.has(k)),
  );
  const dsOnlyAttrKeys = new Set(
    [...dsHtmlKeys.attr].filter((k) => !baseAttrKeys.has(k)),
  );
  const cmpOnlyTextKeys = new Set(
    [...cmpHtmlKeys.text].filter((k) => !baseTextKeys.has(k)),
  );
  const cmpOnlyAttrKeys = new Set(
    [...cmpHtmlKeys.attr].filter((k) => !baseAttrKeys.has(k)),
  );

  // Load all 12 locale packs in isolated node:vm sandboxes.
  const basePacks = new Map<Exclude<LocaleId, "en">, SitePack>();
  const dsPacks = new Map<Exclude<LocaleId, "en">, SitePack>();
  const cmpPacks = new Map<Exclude<LocaleId, "en">, SitePack>();

  for (const loc of packLocales) {
    basePacks.set(
      loc,
      loadSitePackInVm(
        await Bun.file(join(site, "assets", `i18n-${loc}.js`)).text(),
        loc,
        "base",
      ),
    );
    dsPacks.set(
      loc,
      loadSitePackInVm(
        await Bun.file(join(site, "assets", `i18n-ds-${loc}.js`)).text(),
        loc,
        "page",
      ),
    );
    cmpPacks.set(
      loc,
      loadSitePackInVm(
        await Bun.file(join(site, "assets", `i18n-compare-${loc}.js`)).text(),
        loc,
        "page",
      ),
    );
  }

  const verifyPackGroup = (
    groupLabel: string,
    group: Map<Exclude<LocaleId, "en">, SitePack>,
    expectedMeta: readonly string[],
    expectedText: ReadonlySet<string>,
    expectedAttr: ReadonlySet<string>,
    expectedTotalKeys: number,
  ) => {
    const refPack = group.get("ar")!;
    const refUiKeys = Object.keys(refPack.ui).toSorted();
    expect(Object.keys(refPack.meta).toSorted(), `${groupLabel} meta`).toEqual([
      ...expectedMeta,
    ]);
    expect(Object.keys(refPack.text).toSorted(), `${groupLabel} text`).toEqual(
      [...expectedText].toSorted(),
    );
    expect(Object.keys(refPack.attr).toSorted(), `${groupLabel} attr`).toEqual(
      [...expectedAttr].toSorted(),
    );

    for (const loc of packLocales) {
      const pack = group.get(loc)!;
      expect(
        Object.keys(pack.meta).toSorted(),
        `${groupLabel}:${loc} meta keys`,
      ).toEqual([...expectedMeta]);
      expect(
        Object.keys(pack.text).toSorted(),
        `${groupLabel}:${loc} text keys`,
      ).toEqual([...expectedText].toSorted());
      expect(
        Object.keys(pack.attr).toSorted(),
        `${groupLabel}:${loc} attr keys`,
      ).toEqual([...expectedAttr].toSorted());
      expect(
        Object.keys(pack.ui).toSorted(),
        `${groupLabel}:${loc} ui keys`,
      ).toEqual(refUiKeys);

      const total =
        Object.keys(pack.meta).length +
        Object.keys(pack.text).length +
        Object.keys(pack.attr).length +
        Object.keys(pack.ui).length;
      expect(total, `${groupLabel}:${loc} total keys`).toBe(expectedTotalKeys);

      const entries: { path: string; text: string }[] = [];
      for (const section of ["meta", "text", "attr", "ui"] as const) {
        for (const [key, val] of Object.entries(pack[section])) {
          expect(
            typeof val,
            `${groupLabel}:${loc}.${section}.${key} is string`,
          ).toBe("string");
          expect(
            val.trim().length,
            `${groupLabel}:${loc}.${section}.${key} non-empty`,
          ).toBeGreaterThan(0);
          expect(
            placeholdersOf(val),
            `${groupLabel}:${loc}.${section}.${key} placeholders`,
          ).toEqual(placeholdersOf(refPack[section][key]!));
          expect(
            val,
            `${groupLabel}:${loc}.${section}.${key} omits HarfBuzz`,
          ).not.toMatch(/harfbuzz/i);
          if (loc === "fa") {
            expect(
              /[\u0643\u064A\u0649\u0629\u0640\u0660-\u0669]/.test(val),
              `${groupLabel}:fa.${section}.${key} zero Arabic glyph contamination`,
            ).toBe(false);
            expect(
              val.includes("—"),
              `${groupLabel}:fa.${section}.${key} omits Western em-dash`,
            ).toBe(false);
          }
          if (loc === "ar") {
            expect(
              /[٠-٩۰-۹]/.test(val),
              `${groupLabel}:ar.${section}.${key} uses Western 0-9 digits`,
            ).toBe(false);
          }
          entries.push({
            path: `${groupLabel}:${loc}.${section}.${key}`,
            text: val,
          });
        }
      }

      expect(
        checkLabeledBannedWords(loc, entries),
        `${groupLabel}:${loc} ADR 0032 banned words`,
      ).toEqual([]);
      expect(
        checkLabeledBannedWords("en", entries),
        `${groupLabel}:${loc} English ADR 0032 banned words`,
      ).toEqual([]);
    }
  };

  verifyPackGroup(
    "base",
    basePacks,
    ["description", "description404", "title", "title404"],
    baseTextKeys,
    baseAttrKeys,
    1369,
  );
  verifyPackGroup(
    "ds",
    dsPacks,
    ["description", "title"],
    dsOnlyTextKeys,
    dsOnlyAttrKeys,
    331,
  );
  for (const loc of packLocales) {
    const pack = dsPacks.get(loc)!;
    expect(
      pack.ui["dsjs.revBadge"],
      `ds:${loc} revBadge omits duplicate trailing asterisk`,
    ).not.toContain("*");
    expect(
      pack.text["ds.surfaces.revChipInit"],
      `ds:${loc} revChipInit omits duplicate trailing asterisk`,
    ).not.toContain("*");
  }
  verifyPackGroup(
    "compare",
    cmpPacks,
    ["description", "title"],
    cmpOnlyTextKeys,
    cmpOnlyAttrKeys,
    386,
  );

  // Execute site/assets/i18n.js end-to-end with real i18n-ar.js + parallel i18n-fa.js & i18n-compare-fa.js in node:vm.
  const basePack = basePacks.get("ar")!;
  const faBasePack = basePacks.get("fa")!;
  const faCmpPack = cmpPacks.get("fa")!;
  const rootEl = makeVmEl("html", {
    lang: "en-GB",
    dir: "ltr",
    "data-m-sprite": "assets/icons.svg?v=11111111",
    "data-i18n-ar": "assets/i18n-ar.js?v=22222222",
    "data-i18n-fa": "assets/i18n-fa.js?v=33333333",
    "data-i18n-page-fa": "assets/i18n-compare-fa.js?v=44444444",
  });
  const descEl = makeVmEl("meta", {
    name: "description",
    content: "English desc",
  });
  const h1El = makeVmEl("h1", { "data-i18n": "hero.h1.a" }, "Write anywhere.");
  const cmpEl = makeVmEl(
    "h2",
    { "data-i18n": "cmp.hero.h1.a" },
    "Compare Manent",
  );
  const langBtn = makeVmEl("button", {
    "data-lang-trigger": "",
    "data-i18n-attr": "aria-label:nav.langAria",
    "aria-label": "Choose language — EN",
  });
  const codeEl = makeVmEl("span", { "data-lang-code": "" }, "EN");

  const loadedSrcs: string[] = [];
  const localeEvents: { locale: string; dir: string; bcp47: string }[] = [];
  const arCode = await Bun.file(join(site, "assets", "i18n-ar.js")).text();
  const faCode = await Bun.file(join(site, "assets", "i18n-fa.js")).text();
  const faCmpCode = await Bun.file(
    join(site, "assets", "i18n-compare-fa.js"),
  ).text();

  const vmSandbox: Record<string, unknown> = {
    console,
    URL,
    URLSearchParams,
    Intl,
    CustomEvent: class CustomEvent {
      type: string;
      detail: { locale: string; dir: string; bcp47: string };
      constructor(
        type: string,
        init: { detail: { locale: string; dir: string; bcp47: string } },
      ) {
        this.type = type;
        this.detail = init.detail;
      }
    },
    location: { href: SITE_ORIGIN, search: "" },
    history: { replaceState: () => {} },
    localStorage: { getItem: () => null, setItem: () => {} },
    addEventListener: () => {},
    dispatchEvent: (ev: {
      detail?: { locale: string; dir: string; bcp47: string };
    }) => {
      if (ev.detail) localeEvents.push(ev.detail);
    },
    document: {
      readyState: "complete",
      title: "Manent EN",
      documentElement: rootEl,
      head: {
        append: (node: ReturnType<typeof makeVmEl>) => {
          loadedSrcs.push(node.src);
          queueMicrotask(() => {
            if (node.src.includes("i18n-ar.js"))
              runInNewContext(arCode, vmSandbox);
            else if (node.src.includes("i18n-compare-fa.js"))
              runInNewContext(faCmpCode, vmSandbox);
            else if (node.src.includes("i18n-fa.js"))
              runInNewContext(faCode, vmSandbox);
            node.dispatchEvent({ type: "load" });
          });
        },
      },
      getElementById: () => null,
      querySelector: (s: string) =>
        s === 'meta[name="description"]' ? descEl : null,
      querySelectorAll: (s: string) =>
        ({
          "[data-i18n]": [h1El, cmpEl],
          "[data-i18n-attr]": [langBtn],
          "[data-lang-trigger]": [langBtn],
          "[data-lang-code]": [codeEl],
          "[data-lang-note]": [],
          "[data-lang-opt]": [],
          "[data-lang-strip]": [],
        })[s] ?? [],
      createElement: (tag: string) => makeVmEl(tag),
      addEventListener: () => {},
    },
  };
  vmSandbox.window = vmSandbox;
  vmSandbox.globalThis = vmSandbox;

  runInNewContext(
    await Bun.file(join(site, "assets", "i18n.js")).text(),
    vmSandbox,
  );
  const api = vmSandbox.ManentI18n as {
    getLocale: () => string;
    getDir: () => string;
    formatNumber: (n: number) => string;
    setLocale: (loc: string) => Promise<string>;
    t: (k: string, fb: string, vars?: Record<string, string>) => string;
  };
  expect(api.getLocale()).toBe("en");
  expect(loadedSrcs).toEqual([]);

  await api.setLocale("ar");
  expect(rootEl.lang).toBe("ar");
  expect(rootEl.dir).toBe("rtl");
  expect(rootEl.getAttribute("data-lang-loading")).toBeNull();
  expect(h1El.textContent).toBe(basePack.text["hero.h1.a"]!);
  expect(langBtn.getAttribute("aria-label")).toBe(
    `${basePack.attr["nav.langAria"]!.replace(/\s*—\s*[A-Z]{2}$/, "")} — AR`,
  );
  expect(codeEl.textContent).toBe("AR");
  expect(api.formatNumber(14)).toBe("14");
  expect(api.t("ui.dl.forSystem", "for {name}", { name: "Mac" })).toBe(
    basePack.ui["ui.dl.forSystem"]!.replace("{name}", "Mac"),
  );
  expect(loadedSrcs).toEqual(["assets/i18n-ar.js?v=22222222"]);

  await api.setLocale("fa");
  expect(rootEl.lang).toBe("fa-IR");
  expect(rootEl.dir).toBe("rtl");
  expect(rootEl.getAttribute("data-lang-loading")).toBeNull();
  expect((vmSandbox.document as { title: string }).title).toBe(
    faCmpPack.meta.title!,
  );
  expect(h1El.textContent).toBe(faBasePack.text["hero.h1.a"]!);
  expect(cmpEl.textContent).toBe(faCmpPack.text["cmp.hero.h1.a"]!);
  expect(api.formatNumber(104)).toBe("۱۰۴");
  expect(api.t("cmpjs.rowsAll", "", { total: api.formatNumber(104) })).toBe(
    faCmpPack.ui["cmpjs.rowsAll"]!.replace("{total}", "۱۰۴"),
  );
  expect(loadedSrcs).toEqual([
    "assets/i18n-ar.js?v=22222222",
    "assets/i18n-fa.js?v=33333333",
    "assets/i18n-compare-fa.js?v=44444444",
  ]);

  await api.setLocale("en");
  expect(rootEl.lang).toBe("en-GB");
  expect(rootEl.dir).toBe("ltr");
  expect((vmSandbox.document as { title: string }).title).toBe("Manent EN");
  expect(h1El.textContent).toBe("Write anywhere.");
  expect(cmpEl.textContent).toBe("Compare Manent");
  expect(langBtn.getAttribute("aria-label")).toBe("Choose language — EN");
  expect(api.formatNumber(104)).toBe("104");
  expect(loadedSrcs).toEqual([
    "assets/i18n-ar.js?v=22222222",
    "assets/i18n-fa.js?v=33333333",
    "assets/i18n-compare-fa.js?v=44444444",
  ]);
  expect(localeEvents).toEqual([
    { locale: "ar", dir: "rtl", bcp47: "ar" },
    { locale: "fa", dir: "rtl", bcp47: "fa-IR" },
    { locale: "en", dir: "ltr", bcp47: "en-GB" },
  ]);
});

test("footer scenes, native specimen containers, WGA revision chip, and global-lab.js cached-pack boot honour active locale without English snap-back", async () => {
  for (const [file, read] of Object.entries(ALL_PAGES)) {
    const footer = read.elements.find(
      ({ tag, attributes }) =>
        tag === "footer" && attributes.has("data-footer-scene"),
    );
    expect(footer, `${file} has footer[data-footer-scene]`).toBeDefined();
    expect(
      footer!.attributes.get("data-i18n-attr") ?? "",
      `${file} localises data-footer-scene`,
    ).toContain("data-footer-scene:scene.footer");

    const horizon = read.elements.find(({ attributes }) =>
      (attributes.get("class") ?? "")
        .split(/\s+/)
        .includes("lp-footer-horizon"),
    );
    expect(horizon, `${file} has .lp-footer-horizon`).toBeDefined();
    expect(
      horizon!.attributes.get("dir"),
      `${file} .lp-footer-horizon drops hardcoded dir=ltr`,
    ).toBeUndefined();
    expect(
      horizon!.attributes.get("translate"),
      `${file} .lp-footer-horizon drops translate=no`,
    ).toBeUndefined();
  }

  const indexNativeClasses = [
    "lp-hero-sheet",
    "lp-room-sheet",
    "lp-caliper-stage",
    "lp-film-sheet",
    "lp-prompter-copy",
    "lp-stage-split",
    "inst-book-stage",
    "lp-game-sheet",
    "inst-rev-pages",
    "inst-hist-desk",
    "inst-files-desk",
    "lp-prism-minisheet",
    "lp-scene-meta",
  ];
  for (const cls of indexNativeClasses) {
    const matches = PAGES["index.html"]!.elements.filter(({ attributes }) =>
      (attributes.get("class") ?? "").split(/\s+/).includes(cls),
    );
    expect(matches.length, `index.html has .${cls}`).toBeGreaterThan(0);
    for (const el of matches) {
      expect(
        el.attributes.get("dir"),
        `index.html .${cls} omits hardcoded dir=ltr`,
      ).toBeUndefined();
    }
  }
  for (const el of PAGES["index.html"]!.elements.filter(
    ({ attributes }) =>
      (attributes.get("class") ?? "").split(/\s+/).includes("lp-sheet") ||
      attributes.has("data-rd-foot"),
  )) {
    expect(
      el.attributes.get("dir"),
      "index.html .lp-sheet / [data-rd-foot] omits hardcoded dir=ltr",
    ).toBeUndefined();
  }

  for (const cls of ["ds-proof-sheet", "ds-spec-title"]) {
    const matches = PAGES["design-system.html"]!.elements.filter(
      ({ attributes }) =>
        (attributes.get("class") ?? "").split(/\s+/).includes(cls),
    );
    expect(matches.length, `design-system.html has .${cls}`).toBeGreaterThan(0);
    for (const el of matches) {
      expect(
        el.attributes.get("dir"),
        `design-system.html .${cls} omits hardcoded dir=ltr`,
      ).toBeUndefined();
    }
  }
  const dsScriptRow = PAGES["design-system.html"]!.elements.find(
    ({ attributes }) => attributes.get("data-role") === "script",
  );
  expect(
    dsScriptRow,
    "design-system.html has [data-role=script]",
  ).toBeDefined();
  expect(
    dsScriptRow!.attributes.get("dir"),
    "design-system.html [data-role=script] omits hardcoded dir=ltr",
  ).toBeUndefined();

  const [revChipText = ""] = await textOf(
    designSystem,
    "[data-ds-rev-chip-label]",
  );
  expect(revChipText.trim()).toBe("Blue Rev. · 12A");
  expect(revChipText).not.toContain("*");

  // Cached-pack boot-race check: global-lab.js executes AFTER ManentI18n already resolved "fa".
  const bench = makeVmEl("div", {
    "data-gl-studio": "en",
    "data-gl-view": "reflow",
    "data-gl-cal": "gregory",
    "data-gl-mode": "prompter",
    "data-gl-mirror": "off",
  });
  const applyBtn = makeVmEl("button");
  const searchInput = Object.assign(makeVmEl("input"), { value: "" });
  const studioNameEl = makeVmEl("span");
  const formattedDateEl = makeVmEl("strong");
  const cueEl = makeVmEl("p");
  const glElements: Record<string, ReturnType<typeof makeVmEl>> = {
    "[data-gl-apply-locale]": applyBtn,
    "[data-gl-search-input]": searchInput,
    "[data-gl-studio-name]": studioNameEl,
    "[data-gl-date-formatted]": formattedDateEl,
    "[data-gl-cue]": cueEl,
  };
  bench.querySelector = (s: string) => glElements[s] ?? null;

  const glRoot = makeVmEl("html", { lang: "fa-IR", dir: "rtl" });
  const glSandbox: Record<string, unknown> = {
    console,
    Intl,
    Date,
    Object,
    Array,
    Number,
    String,
    Math,
    RegExp,
    setTimeout,
    clearTimeout,
    matchMedia: () => ({ matches: false }),
    addEventListener: () => {},
    ManentI18n: {
      getLocale: () => "fa",
      getDir: () => "rtl",
      formatNumber: (n: number) =>
        new Intl.NumberFormat("fa-IR-u-nu-arabext").format(n),
      t: (_k: string, fb: string) => fb,
    },
    document: {
      documentElement: glRoot,
      querySelector: (s: string) => (s === "[data-inst-global]" ? bench : null),
      createElement: (tag: string) => makeVmEl(tag),
      createTextNode: (text: string) => text,
    },
  };
  glSandbox.window = glSandbox;

  runInNewContext(
    await Bun.file(join(site, "assets", "global-lab.js")).text(),
    glSandbox,
  );
  expect(bench.dataset.glStudio).toBe("fa");
  expect(bench.dataset.glCal).toBe("persian");
  expect(studioNameEl.textContent).toBe("استودیو نگارش");
  expect(applyBtn.hidden).toBe(true);
  expect(searchInput.value).toBe("كتاب ها");
  expect(formattedDateEl.textContent).toContain("۱۴۰۵");
  expect(cueEl.textContent.startsWith("حرکت")).toBe(true);
});

test("all 12 pre-rendered static locale pages, 5 dedicated OG PNGs, hreflang clusters, and static i18n navigation stay fresh and valid", async () => {
  // 1. Generator determinism check: 0 stale generated files across 12 locale HTML pages + sitemap.xml.
  const check = await buildSiteLocales({ siteDir: site, check: true });
  expect(check.stale).toEqual([]);

  // 2. All 7 OpenGraph PNGs exist with exact 1200x630 dimensions.
  for (const ogFile of [
    "og.png",
    "og-compare.png",
    "og-design-system.png",
    "og-ar.png",
    "og-fa.png",
    "og-fr.png",
    "og-es.png",
  ]) {
    const bytes = new Uint8Array(
      await Bun.file(join(site, ogFile)).arrayBuffer(),
    );
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    expect(bytes.slice(0, 8), `${ogFile} PNG signature`).toEqual(
      new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
    );
    expect(view.getUint32(16), `${ogFile} width`).toBe(1200);
    expect(view.getUint32(20), `${ogFile} height`).toBe(630);
  }

  // 3. Root English pages expose bidirectional 6-tag hreflang + 4 og:locale:alternate; 404.html omits them.
  for (const spec of SITE_PAGES) {
    const read = PAGES[spec.sourceFile]!;
    const hreflangs = new Map(
      read.elements
        .filter(
          ({ tag, attributes }) =>
            tag === "link" &&
            attributes.get("rel") === "alternate" &&
            attributes.has("hreflang"),
        )
        .map(({ attributes }) => [
          attributes.get("hreflang")!,
          attributes.get("href")!,
        ]),
    );
    expect(hreflangs.size, `${spec.sourceFile} hreflang count`).toBe(6);
    for (const loc of SITE_LOCALES) {
      expect(hreflangs.get(loc)).toBe(canonicalUrlFor(spec.id, loc));
    }
    expect(hreflangs.get("x-default")).toBe(canonicalUrlFor(spec.id, "en"));
  }
  expect(
    ALL_PAGES["404.html"]!.elements.some(
      ({ tag, attributes }) =>
        tag === "link" && attributes.get("rel") === "alternate",
    ),
    "404.html omits hreflang",
  ).toBe(false);

  // 4. Exhaustive contract across all 12 static locale pages.
  const hashMemo = new Map<string, string>();
  const sha = async (rel: string): Promise<string> => {
    const hit = hashMemo.get(rel);
    if (hit) return hit;
    const h = await hashFile(join(site, rel));
    hashMemo.set(rel, h);
    return h;
  };
  const assetRe =
    /^(?:assets|fonts|media)\/|^(?:favicon\.svg|favicon-32\.png|apple-touch-icon\.png)(?:[?#]|$)/;

  for (const loc of STATIC_LOCALES) {
    const meta = LOCALE_META[loc];
    for (const spec of SITE_PAGES) {
      const relFile = `${loc}/${spec.sourceFile}`;
      const html = await Bun.file(join(site, relFile)).text();
      const read = await readPage(html);
      const canonical = canonicalUrlFor(spec.id, loc);
      const ogFile = spec.ogImageFor(loc);
      const ogStamped = `${SITE_ORIGIN}${ogFile}?v=${await sha(ogFile)}`;

      // <html lang dir data-site-lang data-static-locale>
      const htmlEl = read.elements.find(({ tag }) => tag === "html")!;
      expect(htmlEl.attributes.get("lang"), `${relFile} lang`).toBe(meta.bcp47);
      expect(htmlEl.attributes.get("dir"), `${relFile} dir`).toBe(meta.dir);
      expect(htmlEl.attributes.get("data-site-lang")).toBe(loc);
      expect(htmlEl.attributes.get("data-static-locale")).toBe(loc);

      // Strict CSP + zero inline scripts/styles/style attributes
      const csp =
        read.elements
          .find(
            ({ tag, attributes }) =>
              tag === "meta" &&
              attributes.get("http-equiv") === "Content-Security-Policy",
          )
          ?.attributes.get("content") ?? "";
      expect(csp, `${relFile} CSP`).toContain("default-src 'none'");
      expect(read.scripts, `${relFile} zero inline scripts`).toEqual([]);
      expect(read.styles, `${relFile} zero inline styles`).toEqual([]);
      expect(
        read.elements.some(({ attributes }) => attributes.has("style")),
        `${relFile} zero style=`,
      ).toBe(false);

      // Canonical + 6 bidirectional hreflang links
      const canonicalHref = read.elements
        .find(
          ({ tag, attributes }) =>
            tag === "link" && attributes.get("rel") === "canonical",
        )
        ?.attributes.get("href");
      expect(canonicalHref, `${relFile} canonical`).toBe(canonical);

      const hreflangs = new Map(
        read.elements
          .filter(
            ({ tag, attributes }) =>
              tag === "link" &&
              attributes.get("rel") === "alternate" &&
              attributes.has("hreflang"),
          )
          .map(({ attributes }) => [
            attributes.get("hreflang")!,
            attributes.get("href")!,
          ]),
      );
      expect(hreflangs.size, `${relFile} hreflang count`).toBe(6);
      for (const altLoc of SITE_LOCALES) {
        expect(hreflangs.get(altLoc)).toBe(canonicalUrlFor(spec.id, altLoc));
      }
      expect(hreflangs.get("x-default")).toBe(canonicalUrlFor(spec.id, "en"));

      // OpenGraph & Twitter cards + og:locale:alternate
      expect(metaValue(read, "property", "og:locale")).toBe(meta.ogLocale);
      const ogAlts = read.elements
        .filter(
          ({ tag, attributes }) =>
            tag === "meta" &&
            attributes.get("property") === "og:locale:alternate",
        )
        .map(({ attributes }) => attributes.get("content") ?? "");
      expect(ogAlts).toEqual(
        SITE_LOCALES.filter((id) => id !== loc).map(
          (id) => LOCALE_META[id].ogLocale,
        ),
      );
      expect(metaValue(read, "property", "og:url")).toBe(canonical);
      expect(metaValue(read, "property", "og:image")).toBe(ogStamped);
      expect(metaValue(read, "name", "twitter:image")).toBe(ogStamped);
      expect(
        (metaValue(read, "property", "og:image:alt") ?? "").length,
      ).toBeGreaterThan(20);

      // Native font preloads & pre-loaded deferred locale scripts
      const preloads = read.elements
        .filter(
          ({ tag, attributes }) =>
            tag === "link" &&
            attributes.get("rel") === "preload" &&
            attributes.get("as") === "font",
        )
        .map(({ attributes }) => attributes.get("href") ?? "");
      expect(preloads, `${relFile} native font preloads`).toEqual(
        await Promise.all(
          meta.preloadFonts.map(async (f) => `../${f}?v=${await sha(f)}`),
        ),
      );

      const scriptSrcs = read.elements
        .filter(
          ({ tag, attributes }) => tag === "script" && attributes.has("src"),
        )
        .map(({ attributes }) => attributes.get("src")!);
      expect(scriptSrcs, `${relFile} preloads base pack`).toContain(
        `../assets/i18n-${loc}.js?v=${await sha(`assets/i18n-${loc}.js`)}`,
      );
      if (spec.pagePackPrefix) {
        const pageRel = `assets/${spec.pagePackPrefix}-${loc}.js`;
        expect(scriptSrcs, `${relFile} preloads page pack`).toContain(
          `../${pageRel}?v=${await sha(pageRel)}`,
        );
      }

      // Landmarks, single h1, skip link, valid heading order, 4 aria-current="page" links
      expect(
        read.elements.filter(({ tag }) => tag === "h1").length,
        `${relFile} h1`,
      ).toBe(1);
      expect(
        read.elements.filter(
          ({ tag, attributes }) =>
            tag === "main" && attributes.get("id") === "main",
        ).length,
        `${relFile} main#main`,
      ).toBe(1);
      expect(
        read.elements.filter(
          ({ tag, attributes }) =>
            tag === "a" &&
            attributes.get("class") === "skip" &&
            attributes.get("href") === "#main",
        ).length,
        `${relFile} skip link`,
      ).toBe(1);
      let prevH = 0;
      for (const { tag } of read.elements) {
        if (!/^h[1-6]$/.test(tag)) continue;
        const level = Number(tag[1]);
        if (prevH > 0) {
          expect(level, `${relFile} heading order`).toBeLessThanOrEqual(
            prevH + 1,
          );
        }
        prevH = level;
      }
      const currentLinks = read.elements.filter(
        ({ tag, attributes }) =>
          tag === "a" && attributes.get("aria-current") === "page",
      );
      expect(currentLinks.length, `${relFile} aria-current=page`).toBe(4);
      for (const link of currentLinks) {
        const want = link.attributes.has("hreflang")
          ? spec.slug || "./"
          : spec.slug || "#top";
        expect(
          link.attributes.get("href"),
          `${relFile} aria-current href`,
        ).toBe(want);
      }

      // Localised JSON-LD graph
      const graph = graphOf(readJsonLd(html));
      const webPage = graph.find((n) => n["@type"] === "WebPage")!;
      expect(webPage.inLanguage, `${relFile} WebPage.inLanguage`).toBe(
        meta.bcp47,
      );
      expect(webPage.url, `${relFile} WebPage.url`).toBe(canonical);
      expect(
        (webPage.primaryImageOfPage as { url?: string })?.url,
        `${relFile} WebPage.primaryImageOfPage`,
      ).toBe(ogStamped);

      const crumb = graph.find((n) => n["@type"] === "BreadcrumbList")!;
      const crumbItems = crumb.itemListElement as { item: string }[];
      expect(crumbItems[0]?.item).toBe(`${SITE_ORIGIN}${loc}/`);
      if (spec.id !== "index") {
        expect(crumbItems[1]?.item).toBe(canonical);
      }

      const appNode = graph.find((n) => n["@type"] === "SoftwareApplication")!;
      expect(
        (appNode.isBasedOn as { inLanguage: string[] }).inLanguage,
      ).toEqual(["en-GB", "ar", "fa-IR", "fr-FR", "es-ES"]);

      if (spec.id === "index") {
        const faqNode = graph.find((n) => n["@type"] === "FAQPage")!;
        expect(faqNode.inLanguage).toBe(meta.bcp47);
        const jsonQs = (faqNode.mainEntity as { name: string }[]).map(
          (q) => q.name,
        );
        expect(jsonQs.length).toBe(10);
        const visibleQs = await Promise.all(
          Array.from({ length: 10 }, async (_, i) => {
            const [qText = ""] = await textOf(
              html,
              `summary [data-i18n="faq.q${i + 1}"]`,
            );
            return qText
              .replace(/[\u2066-\u2069]/g, "")
              .replace(/\s+/g, " ")
              .trim();
          }),
        );
        expect(jsonQs, `${relFile} FAQPage matches visible #faq`).toEqual(
          visibleQs,
        );
        const howTo = graph.find((n) => n["@type"] === "HowTo")!;
        expect(howTo.inLanguage).toBe(meta.bcp47);
        const video = graph.find((n) => n["@type"] === "VideoObject")!;
        expect(video.inLanguage).toBe("en-GB");
      } else if (spec.id === "design-system") {
        const list = graph.find((n) => n["@type"] === "ItemList")!;
        expect((list.itemListElement as unknown[]).length).toBe(24);
      } else if (spec.id === "compare") {
        const list = graph.find((n) => n["@type"] === "ItemList")!;
        expect((list.itemListElement as unknown[]).length).toBe(11);
      }

      // Every ../ local asset ref and internal link resolves to an existing file with exact stamp
      const locDir = join(site, loc);
      for (const { tag, attributes } of read.elements) {
        const refAttrs =
          tag === "html"
            ? [...attributes.entries()].filter(
                ([k]) => k === "data-m-sprite" || k.startsWith("data-i18n-"),
              )
            : (["href", "src", "poster"] as const)
                .filter((k) => attributes.has(k))
                .map((k): [string, string] => [k, attributes.get(k)!]);
        for (const [attr, rawVal] of refAttrs) {
          if (
            !rawVal ||
            rawVal.startsWith("#") ||
            /^(?:https?:|mailto:|data:)/i.test(rawVal)
          )
            continue;
          const clean = stripStamp(rawVal.split("#")[0] ?? "");
          const targetRel = clean.endsWith("/") ? `${clean}index.html` : clean;
          const resolvedPath = resolve(locDir, targetRel);
          expect(
            await Bun.file(resolvedPath).exists(),
            `${relFile} ${tag}[${attr}]="${rawVal}" exists`,
          ).toBe(true);
          if (rawVal.startsWith("../") && assetRe.test(clean.slice(3))) {
            expect(stampOf(rawVal), `${relFile} ${tag}[${attr}] stamp`).toBe(
              await sha(clean.slice(3)),
            );
          }
        }
      }

      // ADR 0032 banned-word hygiene (English + target locale)
      const [titleText = ""] = await textOf(html, "title");
      const [mainText = ""] = await textOf(html, "main");
      const descText = metaValue(read, "name", "description") ?? "";
      const altText = metaValue(read, "property", "og:image:alt") ?? "";
      for (const [i, line] of html.split(/\r?\n/).entries()) {
        const banned = BANNED_WORDS.exec(line)?.[0];
        expect(banned, `${relFile}:${i + 1} EN banned word`).toBeUndefined();
      }
      const locHits = checkLabeledBannedWords(loc, [
        { path: `${relFile}:title`, text: titleText },
        { path: `${relFile}:description`, text: descText },
        { path: `${relFile}:og:image:alt`, text: altText },
        { path: `${relFile}:main`, text: mainText },
        { path: `${relFile}:json-ld`, text: JSON.stringify(graph) },
      ]);
      expect(locHits, `${relFile} ${loc} ADR 0032 banned words`).toEqual([]);
    }
  }

  // 5. Static-locale i18n.js boot & siblingUrlFor navigation check in node:vm.
  const navigated: string[] = [];
  const staticEvents: { locale: string; dir: string; bcp47: string }[] = [];
  const storedLang: Record<string, string> = {};
  const dclCbs: (() => void)[] = [];
  const staticRoot = makeVmEl("html", {
    lang: "fa-IR",
    dir: "rtl",
    "data-static-locale": "fa",
    "data-m-sprite": "../assets/icons.svg?v=1",
    "data-i18n-fa": "../assets/i18n-fa.js?v=1",
  });
  const staticSandbox: Record<string, unknown> = {
    console,
    URL,
    URLSearchParams,
    Intl,
    queueMicrotask,
    CustomEvent: class CustomEvent {
      type: string;
      detail: { locale: string; dir: string; bcp47: string };
      constructor(
        type: string,
        init: { detail: { locale: string; dir: string; bcp47: string } },
      ) {
        this.type = type;
        this.detail = init.detail;
      }
    },
    location: {
      href: `${SITE_ORIGIN}fa/compare.html#named-desktop`,
      protocol: "https:",
      search: "",
      assign: (url: string) => navigated.push(url),
    },
    history: { replaceState: () => {} },
    localStorage: {
      getItem: (k: string) => storedLang[k] ?? null,
      setItem: (k: string, v: string) => {
        storedLang[k] = v;
      },
    },
    addEventListener: () => {},
    dispatchEvent: (ev: {
      detail?: { locale: string; dir: string; bcp47: string };
    }) => {
      if (ev.detail) staticEvents.push(ev.detail);
    },
    document: {
      readyState: "interactive",
      title: "FA Compare",
      documentElement: staticRoot,
      getElementById: () => null,
      querySelector: () => null,
      querySelectorAll: () => [],
      addEventListener: (t: string, fn: () => void) => {
        if (t === "DOMContentLoaded") dclCbs.push(fn);
      },
    },
  };
  staticSandbox.window = staticSandbox;
  staticSandbox.globalThis = staticSandbox;
  runInNewContext(
    await Bun.file(join(site, "assets", "i18n.js")).text(),
    staticSandbox,
  );
  const staticApi = staticSandbox.ManentI18n as {
    getLocale: () => string;
    siblingUrlFor: (loc: string) => string;
    register: (loc: string, pack: unknown) => void;
    setLocale: (loc: string) => Promise<string>;
  };
  expect(staticApi.getLocale()).toBe("fa");
  expect(staticApi.siblingUrlFor("en")).toBe(
    "/manent/compare.html#named-desktop",
  );
  expect(staticApi.siblingUrlFor("ar")).toBe(
    "/manent/ar/compare.html#named-desktop",
  );
  staticApi.register("fa", { meta: {}, text: {}, attr: {}, ui: {} });
  for (const fn of dclCbs) fn();
  await new Promise((r) => setTimeout(r, 5));
  expect(storedLang["manent.site.lang"]).toBe("fa");
  expect(staticEvents).toEqual([{ locale: "fa", dir: "rtl", bcp47: "fa-IR" }]);
  await staticApi.setLocale("en");
  expect(navigated).toEqual(["/manent/compare.html#named-desktop"]);
  expect(storedLang["manent.site.lang"]).toBe("en");
});
