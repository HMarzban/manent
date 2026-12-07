# 0097. Persian locale and multi-calendar date engine

- Date: 2026-12-07
- Status: Accepted
- Decided by: project owner and engineering lead

## Context

Extending Manent's plug-and-play multilingual architecture ([ADR 0096](0096-multilingual-and-rtl-architecture.md)) with Persian (`fa` — فارسی) as the fifth shipped locale surfaces three tightly coupled technical and typographic requirements:

- **Authentic Persian typography with zero cross-locale weight:** Already-bundled `IBM Plex Sans Arabic` lacks a cmap entry for ZWNJ (`U+200C`, essential for Persian half-space morphology such as `می‌شود` and `صفحه‌ها`), leaves decomposed ezafe `هٔ` (`U+0647 U+0654`) uncomposed, lacks tabular figures (`tnum`) in its Arabic subset, and weighs `133,832` bytes across three static weights. Meanwhile, `en`, `ar`, `fr` and `es` loads must pay zero extra font bytes.
- **Authentic Persian numerals without corrupting technical tokens:** Persian readers expect Extended Arabic-Indic numerals (`۰–۹`, `nu-arabext`) in interface prose, counts and dates, whereas broadcast clocks (`14:10`), durations (`4:05`, `T=0:30`), locked page identifiers (`12A`), screenplay eighth fractions (`1 2/8`), keyboard shortcuts (`⌘K`) and paper sizes (`A4`) must remain Western `0–9` left-to-right, and user-typed manuscripts must stay untouched.
- **Full multi-calendar support (`gregory`, `persian`, `islamic-umalqura`) without Franken-dates or Layer-0 bloat:** Writers in Iran, the Gulf and international rooms need Solar Hijri (`خورشیدی` / `هجري شمسي`), Lunar Hijri (`قمری` / `هجري قمري`, Umm al-Qura) and Gregorian (`میلادی` / `ميلادي`) dates selectable independently of interface language, with Saturday week start (`weekStart: 6`) for Persian, exact Esfand 29/30 leap years and 29/30-day lunar months, and zero hybrid dates combining a non-Gregorian month with a Gregorian year — while keeping all stored dates canonical ISO-8601 (`YYYY-MM-DD` or epoch milliseconds, [ADR 0018](0018-additions-only.md)) and print paper invariant ([ADR 0078](0078-brand-identity-and-studio-themes.md)).

## Options considered

- **Reuse `IBM Plex Sans Arabic` for Persian.** Rejected: `fontkit` inspection showed missing `U+200C` cmap, uncomposed `هٔ`, no `tnum` feature, Arabic-tuned proportions and `133.8 KB` across three weights, whereas `@fontsource-variable/vazirmatn` (`5.3.0`, OFL-1.1) ships one `46,308`-byte Arabic-subset variable `.woff2` (`wght 100–900`) with native `U+200C`, `ccmp` ezafe composition (`uniFBA5.fina`), `tnum` and `0 KB` cost on other locales.
- **Ship static `@fontsource/vazirmatn@5.3.0` (`400`/`500`/`600`).** Rejected: weighs `64,672` bytes across three files (`18.4 KB` larger and two extra fetches) without covering `700` bold, whereas `@fontsource-variable/vazirmatn@5.3.0` matches `@fontsource-variable/inter@5.3.0`'s single-file `woff2-variations` pipeline.
- **Add `@internationalized/date` (`3.12.4`) to Layer-0 `@manent/i18n`.** Rejected: empirical comparison against Bun `1.4.5` ICU across all `36,890` days from `1970-01-01` to `2070-12-31` showed zero day discrepancies, yet `@internationalized/date` adds a runtime transitive dependency (`@swc/helpers`), brings `80,512` bytes of raw ESM (`1.22 MB` unpacked) into Layer 0, and bakes static tables that can drift from a browser's live CLDR/ICU updates.
- **Pin Gregorian-only dates or Western numerals for Persian.** Rejected by product direction: Solar Hijri and Lunar Hijri calendars plus Persian `۰–۹` interface numerals are first-class user requirements.
- **Build a pure zero-dependency UTC-noon ICU calendar engine inside Layer-0 `@manent/i18n`, pair it with personal setting `appearance.calendar`, and ship `@fontsource-variable/vazirmatn@5.3.0` as a Tier-2 `font-fa-*.woff2` asset.** Chosen.

## Decision

Adopt the following design for Persian (`fa`) and multi-calendar date support across all five locales (`en`, `ar`, `fr`, `es`, `fa`):

- **Zero-dependency UTC-noon ICU multi-calendar engine (`packages/i18n/src/calendar.ts`):** Keep `@manent/i18n` strictly pure (`internal: []`, `external: []`). Convert canonical ISO-8601 dates to `gregory`, `persian` and `islamic-umalqura` via UTC-noon (`12:00:00Z`) epoch timestamps and cached `Intl.DateTimeFormat("en-u-ca-<cal>-nu-latn", { timeZone: "UTC" }).formatToParts(...)`, inverting calendar dates back to canonical ISO via direct arithmetic for Gregorian and a strictly monotone bracket-and-binary search for Persian and Umm al-Qura. Empirical verification on macOS arm64 under Bun `1.4.5` passed all `110,670` daily round-trips (`36,890` days `1970–2070` × 3 calendars) in `188.3 ms` with zero mismatches, verified `2,400` consecutive non-Gregorian months including Esfand leap/common years (`1403` = 30, `1404` = 29, `1408` = 30) and Umm al-Qura `1448 AH`, cleanly rejected invalid dates (`1404-12-30` → `null`), and rendered a 42-cell month grid in `0.017 ms` on average. Non-Bun browsers were not benchmarked in that pass and are verified via Playwright E2E.
- **Locale metadata, `appearance.calendar` and CLDR defect guards:** Add `"fa"` to `LOCALE_IDS` (`bcp47: "fa-IR"`, `dir: "rtl"`, `autonym: "فارسی"`, `englishName: "Persian"`, `weekStart: 6`, `defaultCalendar: "persian"`, `numberingSystem: "arabext"`), widen `WeekStartDay` to `0 | 1 | 6`, and register personal setting `appearance.calendar` (`"auto" | "gregory" | "persian" | "islamic-umalqura"`, default `"auto"` resolving `fa → "persian"` and `en`/`ar`/`fr`/`es → "gregory"`, `apply: { how: "read" }`, `boot: false`). `I18nStore` updates calendar preference synchronously without chunk fetches and exposes `formatMonthYear`, `formatDayGroup`, `formatAirDate` and `formatAirDateFull` comparing years in the active calendar. Guard three live ICU/CLDR defects directly in `packages/i18n/src/format.ts`: supply a canonical 12-month `AR_PERSIAN_MONTHS` table for `ar` + `persian`, use `month: "short"` for `fa` `formatMonthYear` (`"آبان ۱۴۰۵"`, `"جمادی‌الثانی ۱۴۴۸"`), and use `month: "long"` on non-Gregorian Latin calendars (`en`/`fr`/`es`). Keep all persisted storage, search query operators (`after:`/`before:`), running script headers (`script.dateFormat`) and broadcast timecodes invariant canonical ISO/Western `0–9`.
- **Offline `Vazirmatn Variable` (`5.3.0`, OFL-1.1):** Pin `"@fontsource-variable/vazirmatn": "5.3.0"` in the root catalog (passing `bunfig.toml`'s three-day `minimumReleaseAge`), declare one Arabic-subset `@font-face` with tightened `unicode-range` (`U+0600-06FF`, `U+0750-077F`, `U+08A0-08FF`, `U+200C`, `U+FB50-FDFF`, `U+FE70-FEFC`), reference `"Vazirmatn Variable"` strictly under `:root:lang(fa)` with `rem` line heights clearing its `1.5625em` glyph box (keeping `--lh-ui` at `1.25rem`), and extract it to Tier-2 priority-warmed `font-fa-<hash>.woff2` (`0 KB` on `en`/`ar`/`fr`/`es`).

## Consequences and trade-offs

- **Zero Layer-0 dependency growth and guaranteed browser parity:** `@manent/i18n` stays zero-dependency (`~1.8 KB` minified for the calendar engine) and cannot drift from the host browser's `Intl.DateTimeFormat` output across future CLDR updates.
- **Small lookup overhead per month grid:** Inverting non-Gregorian calendar dates calls `Intl.DateTimeFormat.formatToParts` ~45 times per 42-cell grid (`0.017 ms` in Bun `1.4.5`), negligible for interactive date pickers though unsuitable for tight per-keystroke loops (where calendars never run).
- **Astronomical Lunar Hijri variance:** Umm al-Qura dates can differ from local crescent moon sightings by one day; `Preferences → Language` surfaces a calm one-line notice only when `islamic-umalqura` is active.
- **Explicit font-version pin:** Pinning `5.3.0` respects the three-day release-age gate while keeping `OFL-1.1` notices automatic via `tools/notices.ts`.

## Revisit when

- `Temporal.PlainDate` ships universally across Chromium, WebKit/Safari, Gecko/Firefox and Electrobun and can replace the binary-search inverse natively without polyfills.
- Additional non-12-month calendars (such as Hebrew leap-year Adar I/II or Chinese lunisolar calendars) are requested, requiring variable month counts per year in `shiftCalendarMonth`.
- Users request configurable Hijri day-offset adjustment (`-1 / 0 / +1` day) or localised printed script running headers (`script.dateFormat`).
