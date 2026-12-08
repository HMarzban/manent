// Locale SEO metadata, canonical URLs, lookup helpers and multilingual sitemap builder for site/.
import { SITE_ORIGIN } from "../stamp-site.ts";
import { LOCALE_SEO_COPY } from "./locale-seo-copy.ts";

export type StaticLocaleId = "ar" | "fa" | "fr" | "es";
export type SiteLocaleId = "en" | StaticLocaleId;
export type PageId = "index" | "compare" | "design-system";

export interface LocalePack {
  readonly meta?: Readonly<Record<string, string>>;
  readonly text?: Readonly<Record<string, string>>;
  readonly attr?: Readonly<Record<string, string>>;
  readonly ui?: Readonly<Record<string, string>>;
}

export interface PagePacks {
  readonly base: LocalePack;
  readonly page: LocalePack | null;
}

export interface SiteLocaleMeta {
  readonly id: SiteLocaleId;
  readonly bcp47: string;
  readonly ogLocale: string;
  readonly dir: "ltr" | "rtl";
  readonly code: string;
  readonly defaultCal: "gregorian" | "hijri" | "persian";
  readonly preloadFonts: readonly string[];
}

export interface PageSpec {
  readonly id: PageId;
  readonly slug: string;
  readonly sourceFile: string;
  readonly pagePackPrefix: string | null;
  readonly breadcrumbNavKey: string | null;
  readonly ogImageFor: (loc: StaticLocaleId) => string;
}

export const SITE_LOCALES: readonly SiteLocaleId[] = [
  "en",
  "ar",
  "fa",
  "fr",
  "es",
];
export const STATIC_LOCALES: readonly StaticLocaleId[] = [
  "ar",
  "fa",
  "fr",
  "es",
];

export const LOCALE_META: Readonly<Record<SiteLocaleId, SiteLocaleMeta>> = {
  en: {
    id: "en",
    bcp47: "en-GB",
    ogLocale: "en_GB",
    dir: "ltr",
    code: "EN",
    defaultCal: "gregorian",
    preloadFonts: ["fonts/inter-var.woff2"],
  },
  ar: {
    id: "ar",
    bcp47: "ar",
    ogLocale: "ar_AR",
    dir: "rtl",
    code: "AR",
    defaultCal: "hijri",
    preloadFonts: ["fonts/ibm-plex-sans-arabic-400.woff2"],
  },
  fa: {
    id: "fa",
    bcp47: "fa-IR",
    ogLocale: "fa_IR",
    dir: "rtl",
    code: "FA",
    defaultCal: "persian",
    preloadFonts: ["fonts/vazirmatn-arabic-var.woff2"],
  },
  fr: {
    id: "fr",
    bcp47: "fr-FR",
    ogLocale: "fr_FR",
    dir: "ltr",
    code: "FR",
    defaultCal: "gregorian",
    preloadFonts: ["fonts/inter-var.woff2", "fonts/inter-latin-ext-var.woff2"],
  },
  es: {
    id: "es",
    bcp47: "es-ES",
    ogLocale: "es_ES",
    dir: "ltr",
    code: "ES",
    defaultCal: "gregorian",
    preloadFonts: ["fonts/inter-var.woff2", "fonts/inter-latin-ext-var.woff2"],
  },
};

export const SITE_PAGES: readonly PageSpec[] = [
  {
    id: "index",
    slug: "",
    sourceFile: "index.html",
    pagePackPrefix: null,
    breadcrumbNavKey: null,
    ogImageFor: (loc) => `og-${loc}.png`,
  },
  {
    id: "compare",
    slug: "compare.html",
    sourceFile: "compare.html",
    pagePackPrefix: "i18n-compare",
    breadcrumbNavKey: "nav.compare",
    ogImageFor: () => "og-compare.png",
  },
  {
    id: "design-system",
    slug: "design-system.html",
    sourceFile: "design-system.html",
    pagePackPrefix: "i18n-ds",
    breadcrumbNavKey: "nav.designSystem",
    ogImageFor: () => "og-design-system.png",
  },
];

export const PAGE_BY_ID: Readonly<Record<PageId, PageSpec>> = {
  index: SITE_PAGES[0]!,
  compare: SITE_PAGES[1]!,
  "design-system": SITE_PAGES[2]!,
};

const BIDI_ISOLATES_RE = /[\u2066-\u2069]/g;
const COLLAPSE_WS_RE = /\s+/g;

export const cleanPlain = (value: string): string =>
  value.replace(BIDI_ISOLATES_RE, "").replace(COLLAPSE_WS_RE, " ").trim();

export function canonicalUrlFor(pageId: PageId, loc: SiteLocaleId): string {
  const slug = PAGE_BY_ID[pageId].slug;
  return loc === "en"
    ? `${SITE_ORIGIN}${slug}`
    : `${SITE_ORIGIN}${loc}/${slug}`;
}

export function lookupPack(
  packs: PagePacks,
  key: string,
  order: readonly ("text" | "ui" | "attr")[],
): string | undefined {
  for (const pack of [packs.page, packs.base]) {
    if (!pack) continue;
    for (const section of order) {
      const val = pack[section]?.[key];
      if (typeof val === "string") return val;
    }
  }
  return undefined;
}

export function resolvePageMeta(
  pageId: PageId,
  loc: StaticLocaleId,
  packs: PagePacks,
): {
  title: string;
  description: string;
  canonicalUrl: string;
  ogImageFile: string;
  ogImageAlt: string;
} {
  const page = PAGE_BY_ID[pageId];
  const metaSrc = packs.page?.meta ?? packs.base.meta ?? {};
  const title = metaSrc.title ?? packs.base.meta?.title ?? "Manent";
  const description = metaSrc.description ?? packs.base.meta?.description ?? "";
  return {
    title,
    description,
    canonicalUrl: canonicalUrlFor(pageId, loc),
    ogImageFile: page.ogImageFor(loc),
    ogImageAlt: LOCALE_SEO_COPY[loc].ogAlt[pageId],
  };
}

export function buildAlternateOgLocaleTags(loc: StaticLocaleId): string {
  return SITE_LOCALES.filter((id) => id !== loc)
    .map(
      (id) =>
        `\n    <meta property="og:locale:alternate" content="${LOCALE_META[id].ogLocale}" />`,
    )
    .join("");
}

/** Builds a deterministic multilingual sitemap covering all 15 canonical URLs. */
export function buildSitemapXml(lastMod: string): string {
  const lines: string[] = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
  ];
  for (const page of SITE_PAGES) {
    const alternates = [
      ...SITE_LOCALES.map(
        (altLoc) =>
          `    <xhtml:link rel="alternate" hreflang="${altLoc}" href="${canonicalUrlFor(page.id, altLoc)}" />`,
      ),
      `    <xhtml:link rel="alternate" hreflang="x-default" href="${canonicalUrlFor(page.id, "en")}" />`,
    ];
    for (const loc of SITE_LOCALES) {
      lines.push("  <url>");
      lines.push(`    <loc>${canonicalUrlFor(page.id, loc)}</loc>`);
      lines.push(`    <lastmod>${lastMod}</lastmod>`);
      lines.push(...alternates);
      lines.push("  </url>");
    }
  }
  lines.push("</urlset>");
  return `${lines.join("\n")}\n`;
}
