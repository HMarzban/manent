// Lazy per-locale loader for core settings, commands, pointers, submenus and 24-palette overlays.
import type { CoreLocaleOverlay, LocaleId } from "./types.ts";

export const EMPTY_CORE_OVERLAY: CoreLocaleOverlay = Object.freeze({
  settings: Object.freeze({}),
  pointers: Object.freeze({}),
  commands: Object.freeze({}),
  whyNot: Object.freeze({}),
  submenus: Object.freeze({}),
  palettes: Object.freeze({}),
  keyLabels: Object.freeze({}),
});

const LOADERS: Readonly<
  Record<
    Exclude<LocaleId, "en">,
    () => Promise<{ CORE_OVERLAY: CoreLocaleOverlay }>
  >
> = Object.freeze({
  ar: () => import("./locales/ar/index.ts"),
  fr: () => import("./locales/fr/index.ts"),
  es: () => import("./locales/es/index.ts"),
  fa: () => import("./locales/fa/index.ts"),
});

/** Loads the non-English core overlay chunk for `locale`, returning `EMPTY_CORE_OVERLAY` immediately for `"en"`. */
export async function loadCoreLocale(
  locale: LocaleId,
): Promise<CoreLocaleOverlay> {
  if (locale === "en") return EMPTY_CORE_OVERLAY;
  const loaded = await LOADERS[locale]();
  return loaded.CORE_OVERLAY;
}
