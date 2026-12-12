// HTMLRewriter transformer that pre-renders a stamped root page into a static locale page.
import { stripStamp } from "../stamp-site.ts";
import { localizeJsonLd } from "./locale-jsonld.ts";
import {
  LOCALE_META,
  PAGE_BY_ID,
  STATIC_LOCALES,
  buildAlternateOgLocaleTags,
  lookupPack,
  resolvePageMeta,
} from "./locale-seo.ts";
import type { PageId, PagePacks, StaticLocaleId } from "./locale-seo.ts";

const SCHEME_RE = /^[a-z][a-z0-9+.-]*:/i;
const ASSET_PATH_RE =
  /^(?:assets|fonts|media)\/|^(?:favicon\.svg|favicon-32\.png|apple-touch-icon\.png)(?:[?#]|$)/;
const LANG_SUFFIX_RE = /\s*(?:—|-|\()\s*[A-Z]{2}\)?$/;

const HTML_DATA_REF_ATTRS: readonly string[] = [
  "data-m-sprite",
  ...STATIC_LOCALES.map((loc) => `data-i18n-${loc}`),
  ...STATIC_LOCALES.map((loc) => `data-i18n-page-${loc}`),
];

function isLocalAssetRef(ref: string): boolean {
  return (
    !SCHEME_RE.test(ref) &&
    !ref.startsWith("#") &&
    !ref.startsWith("/") &&
    !ref.startsWith("../") &&
    ASSET_PATH_RE.test(ref)
  );
}

const prefixAsset = (ref: string): string => {
  if (ref === "./sample.fountain" || ref === "./sample.pdf")
    return `../${ref.slice(2)}`;
  return isLocalAssetRef(ref) ? `../${ref}` : ref;
};

function parseAttrSpec(raw: string): [string, string][] {
  const pairs: [string, string][] = [];
  for (const part of raw.split(",")) {
    const trimmed = part.trim();
    const idx = trimmed.indexOf(":");
    if (idx < 1) continue;
    pairs.push([trimmed.slice(0, idx).trim(), trimmed.slice(idx + 1).trim()]);
  }
  return pairs;
}

export interface RenderLocaleOptions {
  readonly sourceHtml: string;
  readonly pageId: PageId;
  readonly loc: StaticLocaleId;
  readonly packs: PagePacks;
  readonly ogImageUrl: string;
  readonly preloadFontHrefs: readonly string[];
}

/** Pre-renders a single stamped English page into a static localised HTML file. */
export async function renderLocaleHtml(
  opts: RenderLocaleOptions,
): Promise<string> {
  const { sourceHtml, pageId, loc, packs, ogImageUrl, preloadFontHrefs } = opts;
  const meta = LOCALE_META[loc];
  const page = PAGE_BY_ID[pageId];
  const resolved = resolvePageMeta(pageId, loc, packs);
  const langAriaBase = (
    lookupPack(packs, "nav.langAria", ["attr", "text", "ui"]) ??
    "Choose language"
  ).replace(LANG_SUFFIX_RE, "");
  const triggerAria = `${langAriaBase} — ${meta.code}`;

  const preloadHtml = preloadFontHrefs
    .map(
      (href) =>
        `<link rel="preload" href="${href}" as="font" type="font/woff2" crossorigin />`,
    )
    .join("\n    ");

  let basePackSrc = `../assets/i18n-${loc}.js`;
  let pagePackSrc: string | null = null;
  let replacedFontPreload = false;
  let jsonLdBuf = "";

  const rewriter = new HTMLRewriter()
    .on("html", {
      element(el) {
        el.setAttribute("lang", meta.bcp47);
        el.setAttribute("dir", meta.dir);
        el.setAttribute("data-site-lang", loc);
        el.setAttribute("data-static-locale", loc);
        for (const attr of HTML_DATA_REF_ATTRS) {
          const val = el.getAttribute(attr);
          if (!val) continue;
          const next = prefixAsset(val);
          el.setAttribute(attr, next);
          if (attr === `data-i18n-${loc}`) basePackSrc = next;
          if (attr === `data-i18n-page-${loc}`) pagePackSrc = next;
        }
      },
    })
    .on("title", {
      element(el) {
        el.setInnerContent(resolved.title, { html: false });
      },
    })
    .on("meta", {
      element(el) {
        const name = el.getAttribute("name");
        const prop = el.getAttribute("property");
        if (name === "description") {
          el.setAttribute("content", resolved.description);
        } else if (prop === "og:title" || name === "twitter:title") {
          el.setAttribute("content", resolved.title);
        } else if (
          prop === "og:description" ||
          name === "twitter:description"
        ) {
          el.setAttribute("content", resolved.description);
        } else if (prop === "og:url") {
          el.setAttribute("content", resolved.canonicalUrl);
        } else if (prop === "og:image" || name === "twitter:image") {
          el.setAttribute("content", ogImageUrl);
        } else if (prop === "og:image:alt" || name === "twitter:image:alt") {
          el.setAttribute("content", resolved.ogImageAlt);
        } else if (prop === "og:locale") {
          el.setAttribute("content", meta.ogLocale);
          el.after(buildAlternateOgLocaleTags(loc), { html: true });
        } else if (prop === "og:locale:alternate") {
          el.remove();
        }
      },
    })
    .on("link", {
      element(el) {
        const rel = el.getAttribute("rel");
        if (rel === "canonical") {
          el.setAttribute("href", resolved.canonicalUrl);
          return;
        }
        if (rel === "preload" && el.getAttribute("as") === "font") {
          if (!replacedFontPreload) {
            replacedFontPreload = true;
            el.replace(preloadHtml, { html: true });
          } else {
            el.remove();
          }
          return;
        }
        const href = el.getAttribute("href");
        if (href) el.setAttribute("href", prefixAsset(href));
      },
    })
    .on("script", {
      element(el) {
        const src = el.getAttribute("src");
        if (!src) return;
        el.setAttribute("src", prefixAsset(src));
        if (stripStamp(src) === "assets/i18n.js") {
          const tags = [
            `\n    <script src="${basePackSrc}" defer></script>`,
            ...(pagePackSrc
              ? [`\n    <script src="${pagePackSrc}" defer></script>`]
              : []),
          ];
          el.after(tags.join(""), { html: true });
        }
      },
    })
    .on('script[type="application/ld+json"]', {
      element() {
        jsonLdBuf = "";
      },
      text(chunk) {
        jsonLdBuf += chunk.text;
        if (chunk.lastInTextNode) {
          const rewritten = localizeJsonLd(
            jsonLdBuf,
            pageId,
            loc,
            packs,
            ogImageUrl,
          );
          jsonLdBuf = "";
          chunk.replace(rewritten, { html: true });
        } else {
          chunk.remove();
        }
      },
    })
    .on("img[src], source[src], track[src], video[src]", {
      element(el) {
        const src = el.getAttribute("src");
        if (src) el.setAttribute("src", prefixAsset(src));
      },
    })
    .on("video[poster]", {
      element(el) {
        const poster = el.getAttribute("poster");
        if (poster) el.setAttribute("poster", prefixAsset(poster));
      },
    })
    .on("use[href], a[href]", {
      element(el) {
        const href = el.getAttribute("href");
        if (href) el.setAttribute("href", prefixAsset(href));
      },
    })
    .on(".lp-footer-langs a[hreflang]", {
      element(el) {
        const target = el.getAttribute("hreflang");
        if (!target) return;
        const href =
          target === "en"
            ? `../${page.slug}`
            : target === loc
              ? page.slug || "./"
              : `../${target}/${page.slug}`;
        el.setAttribute("href", href);
        if (target === loc) el.setAttribute("aria-current", "page");
        else el.removeAttribute("aria-current");
      },
    })
    .on("[data-i18n]", {
      element(el) {
        const key = el.getAttribute("data-i18n");
        if (!key) return;
        const val = lookupPack(packs, key, ["text", "ui"]);
        if (val !== undefined) el.setInnerContent(val, { html: false });
      },
    })
    .on("[data-i18n-attr]", {
      element(el) {
        const raw = el.getAttribute("data-i18n-attr");
        if (!raw) return;
        for (const [attrName, key] of parseAttrSpec(raw)) {
          const val = lookupPack(packs, key, ["attr", "text", "ui"]);
          if (val !== undefined) el.setAttribute(attrName, val);
        }
      },
    })
    .on("[data-lang-trigger]", {
      element(el) {
        el.setAttribute("aria-label", triggerAria);
      },
    })
    .on("[data-lang-code]", {
      element(el) {
        el.setInnerContent(meta.code, { html: false });
      },
    })
    .on("[data-lang-opt]", {
      element(el) {
        const active = el.getAttribute("data-lang-opt") === loc;
        el.setAttribute("aria-checked", String(active));
        el.setAttribute("tabindex", active ? "0" : "-1");
      },
    })
    .on("[data-lang-note]", {
      element(el) {
        if (packs.page) el.setAttribute("hidden", "");
      },
    })
    .on("[data-gl-studio]", {
      element(el) {
        el.setAttribute("data-gl-studio", loc);
        el.setAttribute("data-gl-cal", meta.defaultCal);
      },
    })
    .on("[data-gl-receipt]", {
      element(el) {
        const key =
          meta.dir === "rtl"
            ? "lab.receiptReflow"
            : loc === "fr"
              ? "lab.receiptFrench"
              : "lab.receiptLatin";
        const receipt = lookupPack(packs, key, ["ui"]);
        if (receipt) el.setInnerContent(receipt, { html: false });
      },
    });

  return rewriter.transform(new Response(sourceHtml)).text();
}
