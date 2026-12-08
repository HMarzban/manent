# Internationalisation, RTL and multilingual demo studios

How Manent's five-locale interface (`English`, GCC `العربية`, `فارسی`, `Français` and `Español`), right-to-left layout, multi-calendar date engine and lazy multilingual demo studios fit together — and the step-by-step checklist for adding a new language.

See [ADR 0096](../decisions/0096-multilingual-and-rtl-architecture.md), [ADR 0097](../decisions/0097-persian-locale-and-multi-calendar-engine.md) and [ADR 0098](../decisions/0098-multilingual-demo-seed-and-onboarding-flow.md) for the architectural decisions and trade-offs, and [Design system](design-system.md#multilingual-rtl-and-typography) for visual and token rules.

## Architecture at a glance

- **Layer-0 pure kernel (`@manent/i18n`):** [packages/i18n/src/index.ts](../../packages/i18n/src/index.ts) is pure (`internal: []`, `external: []` in `tools/boundaries.config.ts`) and imported only by `commands`, `ui`, `web` and `desktop`. Lower packages (`sync-protocol`, `storage`, `server-core`, `local-node`, `demo`, `server`) never import `@manent/i18n`, keeping copy changes off server and storage layers. `@manent/i18n` owns `LOCALE_IDS`, `LOCALE_META`, BCP-47 negotiation, 6-form `selectPlural`, cached `Intl` formatters, the UTC-noon ICU multi-calendar engine (`gregory`, `persian`, `islamic-umalqura`), `normalizeArabicSearch`, Arabic-safe single-grapheme `initialsOf`, `desktopWordsFor`, 24-palette transcreations and lazy `settings`/`commands`/`pointers` overlays.
- **Canonical English & lazy UI catalogues (`packages/ui/`):** Canonical English strings stay untouched in `packages/ui/src/words/*.ts` (pinned by `tools/test/glossary.test.ts`). Non-English UI catalogues live in `packages/ui/src/locales/{ar,fa,fr,es}/*.ts` (each file `<= 400` lines) and load dynamically through `packages/ui/src/i18n-react/loader.ts`. `packages/ui/src/i18n-react/` exports `I18nProvider` (wrapping Base UI's `<DirectionProvider>`), `loadLocaleSafe` (4-second cold-boot timeout falling back synchronously to English LTR without white-screening), `useI18n`, `useWords`, `isRtlElement`, `horizontalStep` and `useEdgeResize`.
- **Hash-safe RTL chrome (`stock-rtl` & `theme.css`):** Stock primitives under `packages/ui/src/components/stock/` are SHA-256 hash-locked (`tools/stock-hashes.json`) and must never be edited directly. Direction-sensitive wrappers live in `packages/ui/src/components/stock-rtl/`, paired with unlayered **RTL Stock Corrections** and a single `:dir(rtl)` `.mn-dir-icon` (`scale: -1 1`) rule in [theme.css](../../packages/ui/src/theme.css). Physical LTR islands (`.mn-pages`, `.mn-front`, `.mn-plain`, `.mn-tile`, `DesktopTitleBar`, `PrompterReading` outer track, `Kbd`, `Ruler`, brand lockups, timecodes, locked page labels such as `12A`, and paper sizes) stay explicitly left-to-right under `html[dir="rtl"]`.
- **Multi-calendar engine (`packages/i18n/src/calendar.ts` & `CalendarGrid`):** Personal setting `appearance.calendar` (`auto`, `gregory`, `persian`, `islamic-umalqura`) formats Library dates, Version history, comments, Rundown air dates and Series due dates through the shared RTL-aware 6×7 [CalendarGrid](../../apps/web/src/rundown/calendar-grid.tsx) while storing canonical Gregorian ISO-8601 (`YYYY-MM-DD`) and leaving printed script headers unchanged.
- **Lazy staged multilingual demo studios (`packages/demo/src/locales/`):** Cold-boot English `DEMO_WORKSPACES`, `SEED_PROJECTS`, `SEED_DOCS`, `SEED_STEPS`, `buildSeed()` and `seedFingerprint` remain unchanged. Four deterministic five-project studios (`demo-ws-ar`, `demo-ws-fa`, `demo-ws-fr`, `demo-ws-es`) load lazily through `loadLocaleSeedBundle`, stage atomically on demand via `POST /api/demo/locale-seed` and `GET /api/me?locale=` (with single-flight deduplication, `seededWorkspaceIds` search indexing, and `LocaleWorkspaceDescriptor[]` dependency injection from `apps/desktop` into `packages/local-node/src/node/locale-seed.ts`), and isolate per-tab demo locale in `sessionStorage`.

## Adding a language

Follow every step below in order when introducing a new interface language `<id>` (for example `de` or `ja`):

1. **Register core metadata and negotiation (`packages/i18n/`):**
   - Add `<id>` to `LOCALE_IDS` in `packages/i18n/src/types.ts` and add its frozen `LOCALE_META` entry in `packages/i18n/src/registry.ts` (`bcp47`, `intlTag`, `dir`, `autonym`, `englishName`, `weekStart`, `weekdayStyle`, `defaultDateFormat`, `defaultCalendar`, `numberingSystem`).
   - Add BCP-47 fallback rules in `packages/i18n/src/negotiate.ts` and native desktop shell strings in `packages/i18n/src/desktop-words.ts`.
   - Verify Bun ICU `Intl.DateTimeFormat` and `Intl.NumberFormat` output for every supported calendar in `packages/i18n/src/format.ts` and `packages/i18n/src/calendar.ts` (explicit Unicode `-u-ca-...-nu-...` extensions, month table overrides, and era handling).
2. **Expose the preference choice (`packages/settings/`):**
   - Add `<id>` to `appearance.language` in `packages/settings/src/definitions/appearance.ts`.
3. **Author core overlays (`packages/i18n/src/locales/<id>/`):**
   - Create typed `settings`, `pointers`, `commands`, `whyNot`, `submenus`, `keyLabels` and 24-palette transcreation modules (keeping `Manent`, `anent` and `Scripta manent` invariant and every source file `<= 400` lines), export `CORE_OVERLAY` from `index.ts`, and register the dynamic loader in `packages/i18n/src/loader.ts`.
4. **Author UI catalogues (`packages/ui/src/locales/<id>/`):**
   - Create typed domain files matching `UiLocaleCatalog` (`packages/ui/src/i18n-react/catalog.ts`, each file `<= 400` lines), export `UI_LOCALE` from `index.ts`, and register the dynamic loader in `packages/ui/src/i18n-react/loader.ts`.
   - Ensure every React component reads copy through `useWords()` / `useI18n()` and never imports static `*_WORDS` tables directly (`apps/web/test/no-static-words-leak.test.ts` enforces a zero-entry allowlist).
5. **Extend the ADR 0032 banned-word gate (`tools/i18n-banned-words.ts`):**
   - Add `<id>`'s denylist covering localised equivalents of the five banned vocabulary terms (`tools/i18n-banned-words.ts`), with any script-specific proclitic/normalisation rules and false-positive exemptions documented and tested in `tools/test/i18n.test.ts`.
6. **Add typography, CSS and Tier-2 font warming (if needed):**
   - If the script requires a bundled web font, pin an OFL or MIT Fontsource package in the root `package.json` catalog (honouring `bunfig.toml`'s three-day release-age rule), declare explicit `@font-face` rules with tightened `unicode-range` in [theme.css](../../packages/ui/src/theme.css), and scope the family strictly under `:root:lang(<id>)` with `rem`-typed line-height tokens (keeping `--lh-ui: 1.25rem`).
   - Keep Latin cold boot at `0 KB` for script fonts: use OS fallback stacks on `.mn-choose-lang-opt[data-script="rtl"]` and `.mn-plain` on Latin roots, upgrade to the bundled web font only under `:lang(<id>)`, restore script shaping (`font-variant-ligatures: normal`) on `:lang(<id>) .mn-plain` in `packages/editor/src/script-editor/plain-css.ts` for cursive scripts, and wire `font-<id>-*.woff2` extraction/tagging (`postProcessCss`) plus Tier-1 `exclude` / Tier-2 `priority` `self.__WARM_MANIFEST` placement in `apps/web/build.ts` (`buildWorker`, calling `apps/web/src/sw/manifest.ts` helpers).
   - Never combine `[data-` or `@media` selectors with `.mn-page-view` layout/font rules (`tools/test/theme.test.ts` `layoutRulesOnPage`).
7. **Add a lazy native demo studio (`packages/demo/src/locales/<id>/`):**
   - Extend `DemoLocaleId`, `DEMO_LOCALE_IDS`, `LOCALE_WORKSPACE_IDS`, `LOCALE_DEMO_WORKSPACES` and `localeForDemoEntityId` in `packages/demo/src/locales/types.ts` and `packages/demo/src/locales/meta.ts`.
   - Author the five-project declarative `LOCALE_SEED_BUNDLE` under `packages/demo/src/locales/<id>/` (native folios, `writerLines`, nested folders, board, rundown, book and play or Ink) and wire its dynamic import into `packages/demo/src/locales/registry.ts`.
   - Respect `appliesToFormat`: `format: "ink"` accepts only `script.format` (never write `script.direction` or `script.paper`), and RTL manuscripts omit `drop_cap`.
8. **Wire Studio Desk onboarding, routing and Library studio switching (`apps/web/src/screens/`):**
   - Add `<id>` to `STRIP_LOCALES` in `apps/web/src/screens/choose/language-strip.tsx` so its autonym radio pill renders in Step 1 (`LanguageToggle` in `apps/web/src/screens/choose/language-toggle.tsx` reads `LOCALE_IDS` automatically), confirm `resolveChooseNext` (`apps/web/src/screens/choose/choose-next.ts`) normalises cross-locale `/s/*`, `/p/*`, `/w/*`, folder and search return targets (including `<Back disabled={busy}>`), and verify the Library's `LocaleStudioBanner` (`apps/web/src/screens/library/locale-studio-banner.tsx`) plus grouped `WorkspaceSwitcher` surface the studio cleanly after switching language in Preferences.
9. **Add unit and contract tests:**
   - Add `packages/i18n/test/catalogs-<id>.test.ts` and extend `packages/i18n/test/i18n.test.ts`, `packages/i18n/test/calendar.test.ts`, `tools/test/i18n.test.ts`, `packages/demo/test/locale-seeds.test.ts`, `apps/web/test/sw-manifest.test.ts`, `apps/web/test/choose-language.dom.test.tsx`, `apps/web/test/library-locale-workspace.dom.test.tsx` and `apps/web/test/preferences-language.dom.test.tsx`.
10. **Extend three-browser E2E and visual inspection (`e2e/i18n/`):**
    - Add the locale to `e2e/i18n/rtl-and-locales.e2e.ts` (live switching, multi-calendar grids, WCAG 2.2 AA `axe-core` Light and Dark, `200%` zoom) and `e2e/i18n/multilingual-demo-seed.e2e.ts` (Studio Desk onboarding, `0 KB` Latin font guard, lazy seeding, cross-locale route normalisation and multi-tab isolation).

## Key invariants to preserve

- **Explicit Bun ICU tags & calendar math:** Pin Arabic Gregorian formatting to `ar-u-ca-gregory-nu-latn` (bare `ar-SA` defaults to Hijri and `100٪`), override CLDR's six Arabic-Persian month typos via `AR_PERSIAN_MONTHS`, use `month: "short"` for Persian and `month: "long"` for non-Gregorian Latin months, bound civil-to-ISO inversion to `0001-01-01..9999-12-31` (handling `BH`/`BC` eras cleanly), use UTC-noon civil dates across `TZ=UTC`, `America/Los_Angeles` and `Asia/Tehran`, and preserve stepped month state in `CalendarGrid` across parent `nowMs` re-renders.
- **Lifecycle & multi-tab stability:** Keep `useShownWorkspace` auto-ensure decoupled from transient `me.isFetching` / React `<StrictMode>` remounts via mount-only `mountedRef` + `currentKeyRef` + `ensuringKey`, invalidate `api-cache` and React Query `["me", userId]` on chooser sign-in and `subscribeLocaleSeeded`, disable persona cards and `<Back>` while a locale chunk loads, and never echo remote CRDT `appearance.language` updates back in `apps/web/src/boot/demo-appearance.ts`.
- **Deterministic cross-browser E2E:** Keep `e2e/playwright.config.ts` pinned to `locale: "en-US"`, keep per-engine/shard `--output=test-results-<engine>[-shard-<n>]` directories in `tools/e2e-parallel.ts`, keep `startSwLifecycle`'s `hasPriorWorker` first-install guard, and run Firefox RTL Preferences `axe-core` audits in a fresh tab or reloaded document.

## Verification

Run the full gate with Bun 1.4.5 before committing:

```sh
bun run format
bun run desktop:check
bun run verify
```

When touching locales, RTL styling, calendars or multilingual demo onboarding, also run the three-browser i18n end-to-end suites and inspect `1440×900` Light screenshots for every changed locale:

```sh
bun run test:e2e:parallel i18n
```
