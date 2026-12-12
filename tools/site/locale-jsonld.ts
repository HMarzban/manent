// JSON-LD graph localisation for static locale pages under site/{ar,fa,fr,es}/.
import { SITE_ORIGIN } from "../stamp-site.ts";
import { LOCALE_SEO_COPY } from "./locale-seo-copy.ts";
import {
  LOCALE_META,
  PAGE_BY_ID,
  cleanPlain,
  lookupPack,
  resolvePageMeta,
} from "./locale-seo.ts";
import type { PageId, PagePacks, StaticLocaleId } from "./locale-seo.ts";

export const STUDIO_THEME_IDS: readonly string[] = [
  "studio",
  "hyperdrive",
  "starfleet",
  "celluloid",
  "viridian",
  "marquee",
  "newsdesk",
  "breakingdesk",
  "broadsheet",
  "telegraph",
  "sylvan",
  "clothbound",
  "ambercourt",
  "seaandink",
  "copperplate",
  "proscenium",
  "globetimber",
  "velvetbox",
  "soundbooth",
  "reeltoreel",
  "nightfreq",
  "chiaroscuro",
  "nocturne",
  "nightwire",
];

const FEATURE_LIST_KEYS: readonly string[] = [
  "deck.c1.body",
  "deck.c2.body2",
  "deck.c2.body1",
  "deck.c3.body1",
  "write.sub",
  "prod.call1.body",
  "prod.call2.body",
  "lang.sub",
  "studio.files.body",
  "studio.palette.body",
  "studio.api.body",
  "yours.pledge.body",
];

const HOWTO_ANCHORS: readonly [string, string, string] = [
  "#download",
  "#yours",
  "#files",
];

function localizeFaqEntities(packs: PagePacks): Record<string, unknown>[] {
  const items: Record<string, unknown>[] = [];
  for (let i = 1; i <= 10; i += 1) {
    const q = lookupPack(packs, `faq.q${i}`, ["text"]);
    if (!q) continue;
    const answerText =
      i === 6
        ? [
            lookupPack(packs, "faq.a6.l1", ["text"]) ?? "",
            lookupPack(packs, "faq.a6.l2", ["text"]) ?? "",
            lookupPack(packs, "faq.a6.l3", ["text"]) ?? "",
            `${lookupPack(packs, "faq.a6.rtlHead", ["text"]) ?? ""} ${lookupPack(packs, "faq.a6.rtl", ["text"]) ?? ""}`,
          ]
            .map(cleanPlain)
            .filter(Boolean)
            .join(" ")
        : cleanPlain(lookupPack(packs, `faq.a${i}`, ["text"]) ?? "");
    items.push({
      "@type": "Question",
      name: cleanPlain(q),
      acceptedAnswer: { "@type": "Answer", text: answerText },
    });
  }
  return items;
}

/** Rewrites a root page's JSON-LD graph cleanly into `loc`. */
export function localizeJsonLd(
  rawJson: string,
  pageId: PageId,
  loc: StaticLocaleId,
  packs: PagePacks,
  ogImageUrl: string,
): string {
  const parsed = JSON.parse(rawJson) as {
    "@context": string;
    "@graph": Record<string, unknown>[];
  };
  const meta = LOCALE_META[loc];
  const seo = LOCALE_SEO_COPY[loc];
  const resolved = resolvePageMeta(pageId, loc, packs);
  const pageUrl = resolved.canonicalUrl;
  const locHomeUrl = `${SITE_ORIGIN}${loc}/`;

  const graph = parsed["@graph"].map((node) => {
    const next: Record<string, unknown> = structuredClone(node);
    const kind = next["@type"];

    if (kind === "WebSite") {
      next.description = cleanPlain(
        packs.base.meta?.description ?? resolved.description,
      );
    } else if (kind === "WebPage") {
      next["@id"] = `${pageUrl}#page`;
      next.url = pageUrl;
      next.name = cleanPlain(resolved.title);
      next.description = cleanPlain(resolved.description);
      next.inLanguage = meta.bcp47;
      next.breadcrumb = { "@id": `${pageUrl}#breadcrumb` };
      const mainEntity = next.mainEntity as { "@id"?: string } | undefined;
      if (mainEntity?.["@id"]?.includes("#")) {
        const frag = mainEntity["@id"].slice(mainEntity["@id"].indexOf("#"));
        next.mainEntity = { "@id": `${pageUrl}${frag}` };
      }
      const primaryImg = next.primaryImageOfPage as
        Record<string, unknown> | undefined;
      if (primaryImg) primaryImg.url = ogImageUrl;
    } else if (kind === "BreadcrumbList") {
      next["@id"] = `${pageUrl}#breadcrumb`;
      const items: Record<string, unknown>[] = [
        { "@type": "ListItem", position: 1, name: "Manent", item: locHomeUrl },
      ];
      const navKey = PAGE_BY_ID[pageId].breadcrumbNavKey;
      if (navKey) {
        items.push({
          "@type": "ListItem",
          position: 2,
          name: cleanPlain(lookupPack(packs, navKey, ["text", "ui"]) ?? pageId),
          item: pageUrl,
        });
      }
      next.itemListElement = items;
    } else if (kind === "SoftwareApplication") {
      next.applicationSubCategory = seo.appSubCategory;
      if ("alternateName" in next) next.alternateName = seo.appAlternateName;
      if ("description" in next) {
        next.description = cleanPlain(
          packs.base.meta?.description ?? resolved.description,
        );
      }
      if ("image" in next) next.image = ogImageUrl;
      if ("screenshot" in next) next.screenshot = ogImageUrl;
      if (Array.isArray(next.featureList)) {
        next.featureList = FEATURE_LIST_KEYS.map((key) =>
          cleanPlain(lookupPack(packs, key, ["text", "ui"]) ?? ""),
        ).filter(Boolean);
      }
    } else if (kind === "HowTo") {
      next["@id"] = `${pageUrl}#quickstart`;
      next.inLanguage = meta.bcp47;
      next.name = seo.howTo.name;
      next.description = seo.howTo.description;
      next.step = seo.howTo.steps.map((step, idx) => ({
        "@type": "HowToStep",
        position: idx + 1,
        name: step.name,
        text:
          "text" in step ? step.text : lookupPack(packs, "dl.sub", ["text"]),
        url: `${pageUrl}${HOWTO_ANCHORS[idx]}`,
      }));
    } else if (kind === "VideoObject") {
      const watchTitle = lookupPack(packs, "watch.title", ["text"]);
      next.name = watchTitle ? `${cleanPlain(watchTitle)} — Manent` : next.name;
      next.description = seo.videoDescription;
    } else if (kind === "FAQPage") {
      next["@id"] = `${pageUrl}#faq`;
      next.inLanguage = meta.bcp47;
      next.mainEntity = localizeFaqEntities(packs);
    } else if (kind === "ItemList") {
      const id = String(next["@id"] ?? "");
      if (id.endsWith("#studio-themes")) {
        next["@id"] = `${pageUrl}#studio-themes`;
        next.name = seo.themesListName;
        const orig = (next.itemListElement as { name: string }[]) ?? [];
        next.itemListElement = STUDIO_THEME_IDS.map((themeId, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          name: cleanPlain(
            lookupPack(packs, `theme.${themeId}.name`, ["ui", "text"]) ??
              orig[idx]?.name ??
              themeId,
          ),
        }));
      } else if (id.endsWith("#compared-tools")) {
        next["@id"] = `${pageUrl}#compared-tools`;
        next.name = seo.compareListName;
      }
    }
    return next;
  });

  const out = JSON.stringify(
    { "@context": parsed["@context"], "@graph": graph },
    null,
    2,
  );
  return `\n${out.replace(new RegExp("</", "g"), "<\\/")}\n    `;
}
