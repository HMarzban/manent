<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/readme-hero-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="docs/images/readme-hero-light.svg" />
  <img src="docs/images/readme-hero-light.svg" width="100%" alt="Manent — Write offline. Share a PDF." />
</picture>

<p>An open-source, offline-first collaborative writing studio for screenplays, TV, stage, books, games and broadcast with print and PDF previews for left-to-right screenplays. For Arabic and Persian books, use Reflow and export to Word or EPUB.</p>

**[Watch 105s demo film](https://hmarzban.github.io/manent/#watch)** · **[Overview & downloads](https://hmarzban.github.io/manent/)** · **[How it compares](https://hmarzban.github.io/manent/compare.html)** · **[Design system](https://hmarzban.github.io/manent/design-system.html)** · **[Docs](docs/README.md)** · **[Benchmarks](docs/benchmark/report.md)** · **[Public API](docs/guide/api.md)**

**Site languages:** [English](https://hmarzban.github.io/manent/) · [العربية](https://hmarzban.github.io/manent/ar/) · [فارسی](https://hmarzban.github.io/manent/fa/) · [Français](https://hmarzban.github.io/manent/fr/) · [Español](https://hmarzban.github.io/manent/es/)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/editor-dark.webp" />
  <source media="(prefers-color-scheme: light)" srcset="docs/images/editor.png" />
  <img src="docs/images/editor.png" width="100%" alt="204 The Ferry open in Manent: a screenplay page with scene heading, action, dual dialogue, a margin comment badge and Saved · Synced beside the title" />
</picture>

<br />

<a href="https://hmarzban.github.io/manent/#watch">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/readme-watch-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="docs/images/readme-watch-light.svg" />
    <img src="docs/images/readme-watch-light.svg" width="100%" alt="Watch the 105-second demo film — 8 chapters of real studio footage with audio and captions" />
  </picture>
</a>

</div>

---

## Why Manent

- **One layout engine for screen, print and PDF.** Page breaks, `(MORE)` / `(CONT'D)`, locked A-pages and paperback book trims come from one versioned pure engine (`v1`–`v3`) pinned per document, so left-to-right screenplays use the same page breaks on screen and in a PDF. Arabic and Persian scripts use Reflow view.
- **Device-first durability and live collaboration.** Write offline and wait for **Saved** before closing. Edits go to IndexedDB in the browser or SQLite on desktop. On reconnect, the sync client merges changes and flags passages that need review.
- **One studio from first line to production.** Eight formats plus Show and News rundowns, Series Boards, locked production revisions, dedicated Version History, Book publishing (EPUB 3, Word, Markdown, facing spreads), interactive Game Script & live Ink playback, and live prompters with MOS.
- **No AI writing features. No telemetry.** Manent never writes for you, never sends usage analytics, and never trains on your scripts. Your work stays yours in open formats (`.fdx`, `.fountain`, `.docx`, `.epub`, `.md`, `.ink`, PDF and `.zip` archives).

## Inside the studio

<table width="100%">
  <tr>
    <td width="50%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/images/showcase-sync-dark.webp" />
        <source media="(prefers-color-scheme: light)" srcset="docs/images/showcase-sync-light.webp" />
        <img src="docs/images/showcase-sync-light.webp" width="100%" alt="Split-screen live collaboration and offline sync in Manent, with Dana online beside Sam working offline with queued edits" />
      </picture>
      <br />
      <strong>Live Room &amp; Offline Sync</strong>
      <br />
      Split-screen co-writing with named cursors, Ghost Follow, margin comments and clean offline reconnect merging.
      <br />
      <a href="docs/guide/working-together.md">Working together&nbsp;→</a>
    </td>
    <td width="50%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/images/showcase-book-dark.webp" />
        <source media="(prefers-color-scheme: light)" srcset="docs/images/showcase-book-light.webp" />
        <img src="docs/images/showcase-book-light.webp" width="100%" alt="The Salt Almanac open in Manent's Book Publishing Studio with Source Serif 4 typography, floating Book Format Bar, drop cap and footnote" />
      </picture>
      <br />
      <strong>Book Studio &amp; Facing Spreads</strong>
      <br />
      Opt-in Layout Engine 3 with Source Serif 4, paperback trims, mirrored gutters, footnotes, EPUB 3, Word and spreads.
      <br />
      <a href="docs/guide/writing.md#writing-a-book-manuscript">Writing a book&nbsp;→</a>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/images/showcase-ink-dark.webp" />
        <source media="(prefers-color-scheme: light)" srcset="docs/images/showcase-ink-light.webp" />
        <img src="docs/images/showcase-ink-light.webp" width="100%" alt="The Keeper's Logbook open in Manent with Ink script editing, visited gutter marks and the live Play Beside branching player" />
      </picture>
      <br />
      <strong>Game Script &amp; Live Ink Play Beside</strong>
      <br />
      Live branching playback beside the script with visited gutter marks, live variable editing and shared Reader links.
      <br />
      <a href="docs/architecture/workspace-search-and-ink.md">Ink &amp; Game Script&nbsp;→</a>
    </td>
    <td width="50%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/images/showcase-rundown-dark.webp" />
        <source media="(prefers-color-scheme: light)" srcset="docs/images/showcase-rundown-light.webp" />
        <img src="docs/images/showcase-rundown-light.webp" width="100%" alt="Lannick One News broadcast rundown open in Manent with collaborative timing columns, air-window banner, act subtotals and live Prompter status" />
      </picture>
      <br />
      <strong>Broadcast Rundowns &amp; Live Prompter</strong>
      <br />
      Collaborative Show and News timing grids, remote-scrolled Prompter windows and an external MOS 2.8.5 / WinPlus-IP bridge.
      <br />
      <a href="docs/architecture/rundowns.md">Rundowns</a> · <a href="docs/architecture/prompter.md">Prompter&nbsp;→</a>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/images/showcase-revisions-dark.webp" />
        <source media="(prefers-color-scheme: light)" srcset="docs/images/showcase-revisions-light.webp" />
        <img src="docs/images/showcase-revisions-light.webp" width="100%" alt="The Long Night open on locked Blue revision page 9 with right-margin asterisks, lock icon and Ghost Follow active in the Scenes sidebar" />
      </picture>
      <br />
      <strong>Locked Revisions, Ghost Follow &amp; History</strong>
      <br />
      Locked WGA revision pages, right-margin asterisks, Ghost Follow, dedicated Version History and <kbd>⌘K</kbd> commands.
      <br />
      <a href="docs/guide/working-together.md#production-revisions">Production</a> · <a href="docs/guide/saving-and-syncing.md#versions">Versions&nbsp;→</a>
    </td>
    <td width="50%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/images/showcase-themes-dark.webp" />
        <source media="(prefers-color-scheme: light)" srcset="docs/images/showcase-themes-light.webp" />
        <img src="docs/images/showcase-themes-light.webp" width="100%" alt="Manent Preferences Appearance gallery showing curated Light and Dark studio palettes and the Active Theme Showcase Banner" />
      </picture>
      <br />
      <strong>24 Calibrated Studio Themes</strong>
      <br />
      Twenty-four Light and Dark studio palettes with the Collector Vitrine, WCAG 2.2 AA contrast and invariant white print paper.
      <br />
      <a href="docs/guide/preferences-and-accessibility.md">Themes &amp; a11y</a> · <a href="https://hmarzban.github.io/manent/design-system.html">Interactive design system&nbsp;→</a>
    </td>
  </tr>
</table>

**8 formats:** Screenplay · Multi-camera · Animation · Stage play · Book manuscript · Variety & Podcast · Game Script · Ink — alongside **Show & News rundowns** and **Series Boards**.

## Quick start

Try the full studio locally in 30 seconds — no account, no password, no external database. You only need Git; `make demo` installs or updates [Bun](https://bun.com) 1.4.5+ and workspace packages automatically if missing.

```sh
git clone https://github.com/HMarzban/manent.git
cd manent
make demo        # without make: bun run demo
```

The demo opens at `http://localhost:4747`. Choose a language, then choose how to start. The [v0.1.2 desktop release](https://github.com/HMarzban/manent/releases/tag/v0.1.2) also offers English, Arabic, Persian, French and Spanish on first launch. The installers are unsigned.

1. **Start in a clean workspace** — Dismisses the Demo bar and Tour (restorable any time in **Preferences**) and lands in an empty local **Your desk** Library.
2. **Start live tour** — Watch 11 zero-keyboard live chapters step through real scripts, Library organisation, writers' room collaboration, Series Board, locked revisions, Version History, Book publishing, broadcast prompter, Game/Ink, offline scale and 24 themes. Click, scroll or type anywhere to take over (`Paused — your turn`), or open **Controls** to switch Offline, add simulated writers or change studio themes mid-chapter.
3. **Pick a language & demo person** — Step 1 offers one-click native pills (**English**, **العربية**, **فارسی**, **Français**, **Español**) that update the live studio folio preview immediately, followed by one-click sign-in across six personas opening three seeded English workspaces (all eight formats) or four lazy-loaded native studios (**استوديو الخليج**, **استودیو نگارش**, **Atelier Scénario**, **Estudio Guion**). Open a second tab or companion link to watch live cursors and offline reconnects, or write straight on the page with <kbd>Tab</kbd>, <kbd>Enter</kbd>, <kbd>⌘D</kbd> and <kbd>⌘K</kbd>.

> [!TIP]
> **Desktop app (optional):** With the demo running, run `make desktop` (or `bun run desktop`) in a second terminal to launch the Electrobun desktop shell locally — or download the latest unsigned desktop installers (`macOS Apple Silicon .dmg`, `Windows x64 -setup.zip`, `Linux x64 .tar.gz` with `SHA256SUMS.txt`) from [GitHub Releases](https://github.com/HMarzban/manent/releases/latest).

Stop the demo with <kbd>Ctrl</kbd>+<kbd>C</kbd> or `make stop`. Manent targets macOS, Linux and Windows (CI runs across all three; Windows has not yet been tested by hand) and modern browsers supporting CSS `light-dark()` (Chrome 123+, Safari 17.5+, Firefox 120+). See [Getting started](docs/guide/getting-started.md#what-to-try) for offline tests, multi-tab collaboration and export walkthroughs.

## What works today

> [!NOTE]
> Manent is pre-1.0 and currently runs locally as a browser PWA or desktop app (a hosted service with real accounts is planned; desktop installers are unsigned). Every capability below is verified on `main` alongside its honest current limits. See the [architecture overview](docs/architecture/overview.md) for package-by-package status.

| Area                                           | Status                   | Summary & key limits                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Guide                                                                                                                                        |
| ---------------------------------------------- | ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| **Writing & exact pagination**                 | **Works · limits noted** | All 8 formats, <kbd>Tab</kbd>/<kbd>Enter</kbd> flow, inline graphics/chyrons with pending uploads held across a person switch, versioned `v1`–`v3` engines pinned per script, plus `script.direction` Arabic & Persian Reflow writing and FR/ES typography (`U+202F`, `«»`). New scripts and imports stay with the studio chosen in the Library. _(Limits: paged RTL PDF/print and right-spine RTL book spreads await Layout Engine v4; out-of-font characters flagged, not typeset.)_              | [Writing](docs/guide/writing.md) · [Pages](docs/architecture/overview.md#pages)                                                              |
| **Book publishing studio**                     | **Works**                | Floating format bar, cover & front/back matter, footnotes, opt-in Engine 3 (`Source Serif 4`, trims, mirrored gutters, automatic TOC, facing spreads), multi-part compile.                                                                                                                                                                                                                                                                                                                          | [Writing a book](docs/guide/writing.md#writing-a-book-manuscript)                                                                            |
| **Collaboration, Series & Revisions**          | **Works**                | Live cursors, Ghost Follow, comments/rounds, Room window, Series Board, locked pages, WGA colours, Sides PDF, Version History minimap. On-page comparison keeps a single copy of deleted lines when a section is pasted. A saved script can ask for sign-in while other scripts stay connected.                                                                                                                                                                                                     | [Working together](docs/guide/working-together.md) · [Versions](docs/guide/saving-and-syncing.md#versions)                                   |
| **Broadcast, Prompter & Game/Ink**             | **Works · limits noted** | Collaborative Show/News rundowns, remote-scrolled Prompter (with Arabic/RTL typography and mirror guide), desktop Prompter files (`UTF-8`, `Windows-1252`, `UTF-8 with BOM`, `Windows-1256`), MOS 2.8.5 / WinPlus-IP bridge (mock-verified only); live Game Script & Ink Play Beside + `/r/<token>` reader. Direct Ink export links wait for the Library and script format. First sync checks story timings. A cloud prompter can lack words previously sent from the device.                       | [Rundowns](docs/architecture/rundowns.md) · [Prompter](docs/architecture/prompter.md) · [Ink](docs/architecture/workspace-search-and-ink.md) |
| **Offline-first sync, PWA & Desktop**          | **Works · unsigned**     | Local-first IndexedDB PWA & Electrobun SQLite desktop app (macOS/Windows/Linux, custom chrome, offline FTS5, `manent://`, auto-updates, unsigned installers). Reopened scripts keep their first sync retry. **Synced** waits for incoming edits to apply. Exports work offline. A missing active data folder stops startup. A missing demo marker preserves the database. Open scripts show the first transfer. Blocked drafts keep their comments. First sync keeps pending settings.              | [Saving & syncing](docs/guide/saving-and-syncing.md) · [Desktop](docs/development/desktop.md)                                                |
| **Import, export, search & API**               | **Works · limits noted** | PDF, EPUB 3 (with RTL `page-progression-direction`), round-trip `.docx` (with RTL bidi), `.md`, `.fdx`, `.fountain`, `.ink`, CSV/PDF reports, `.zip`; full-text search (with Arabic & Persian normalisation), `/api/v1/` REST API, webhooks/Slack/email. _(Limits: no `.fdr`, Ink does not print, paged RTL PDF/book spreads await Layout Engine v4, browser offline search matches synced titles, Slack unverified live.)_                                                                         | [Export & import](docs/guide/export-and-print.md) · [API](docs/guide/api.md)                                                                 |
| **Languages, <kbd>⌘K</kbd>, 24 themes & a11y** | **Works · limits noted** | 5-locale interface (`English`, GCC `Arabic` RTL with `IBM Plex Sans Arabic`, `Persian` RTL with `Vazirmatn`, `French`, `Spanish`) with multi-calendar (`Gregorian`, `Solar Hijri`, `Lunar Hijri`) engine & date picker, 6th `Language` Preferences pane, language-first Studio Desk strip & lazy native demo studios, bilingual <kbd>⌘K</kbd>, AZERTY/Arabic shortcuts, 24 transcreated Light/Dark themes with Collector Vitrine and WCAG 2.2 AA axe-checked _(assistive-tech user audit pending)_. | [Shortcuts](docs/guide/keyboard-shortcuts.md) · [Preferences & a11y](docs/guide/preferences-and-accessibility.md)                            |
| **Demo Tour, benchmarks & hosting**            | **Partial / Planned**    | 11-chapter live tour, 93 checks and five localised studios. A switch waits for the new person before opening a different script. The Tour keeps the groups you open or close as you move between the Library and a script. Client and frame checks run independently. 17 clean benchmark runs with open budget gaps (**Partial coverage**); hosted real accounts (**Planned**).                                                                                                                     | [Getting started](docs/guide/getting-started.md#the-demo-bar) · [Benchmarks](docs/benchmark/report.md) · [Security](SECURITY.md)             |

<details>
<summary><strong>Full capability &amp; current limits ledger (all 16 areas)</strong></summary>

| Capability                                     | Status and current limits                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Learn more                                                                                                                |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| **Writing in 8 formats**                       | **Works.** Screenplay, Multi-camera, Animation, Stage play, Variety, Podcast, Game Script, Ink and Book Manuscript; Tab/Enter flow, element picker, autocomplete, Find & replace, Go to, Open beside with keyboard focus on the second script, suggestions, private copies with Hand in, alternates, Cuts, inline graphics & broadcast chyrons, and Scenes List/Cards with Ghost Follow.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | [Writing a script](docs/guide/writing.md)                                                                                 |
| **Book publishing studio**                     | **Works.** Contextual floating Book Format Bar, cover & front/back matter sheet, numbered Footnotes inspector, per-chapter word targets, manuscript Checks, opt-in Layout Engine 3 (Source Serif 4, 5×8″ / 5.5×8.5″ / 6×9″ trims, mirrored gutters, alternating running heads, right-hand chapters, auto-TOC, facing spreads) and Multi-part Book Compile.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | [Writing a book](docs/guide/writing.md#writing-a-book-manuscript)                                                         |
| **Exact pagination & versioned engines**       | **Works (limits noted).** Shared screen/print/PDF layout engine with `(MORE)`/`(CONT'D)`, headers/footers, watermarks, configurable lines per page, scene numbers, French narrow non-breaking spaces (`U+202F`) and explicit engine pinning (`v1`, `v2`, opt-in `v3` for Books); `.mn-pages` stays LTR-isolated under RTL interface chrome and `script.direction` switches Arabic and Persian scripts cleanly into Reflow view. **Limits:** characters outside the script font are flagged on screen and in PDF checks; shaped RTL paged PDF/print and right-spine RTL book spreads await opt-in Layout Engine v4 (Phase 2).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | [Architecture: Pages](docs/architecture/overview.md#pages)                                                                |
| **Offline-first saving, sync & PWA**           | **Works.** Shows **Saving…** until the device stores the edit, merges concurrent edits on reconnect, and syncs Library and preferences across devices. After concurrent moves, competing wording stays available for review. Large catch-up messages can use WebSocket compression. A stalled subscription checks the connection before the next retry. Installable offline PWA on `localhost` and HTTPS with background tool warming, script backups for the current person and an unsent-edits sign-out guard. Web updates and person switches check outstanding device writes. A busy tab can decline another tab’s reload. A change of demo studio keeps personal writing separate. If the original studio is unknown, back up the saved personal scripts from This browser in Preferences. Other tabs retain unconfirmed edits and the parent script of a comment through a change of leader. Change shared script settings in the leading tab. If a script moves while you are offline, later writing that cannot be placed is kept for review. Browser storage stays subject to browser eviction; desktop SQLite is the durable offline client. An upgraded desktop without proof of its previous studio can [stay offline](docs/development/desktop.md). Keep the profile and export the scripts locally.           | [Saving and syncing](docs/guide/saving-and-syncing.md)                                                                    |
| **Collaboration & writers' room**              | **Works.** Live cursors, margin initials, Following, Share with people/groups/expiring links, Comments with `@mentions` and review rounds, private writers-only notes, watermarked sent drafts (`/r/<token>`), and the distraction-free Room window with Take keys, pitched lines and Mini-Map TOC.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | [Working together](docs/guide/working-together.md)                                                                        |
| **Projects, series & Series Board**            | **Works.** Unified Project settings (shared Element style, Template defaults with `Custom` indicator, per-setting provenance, Names & facts, pre-send Checks), showrunner Series Overview, companion outlines and room logs, and sticky 2D Series Board with landscape print, scene peek and room shortcuts.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | [Projects and series](docs/architecture/projects-and-series.md)                                                           |
| **Version history & production revisions**     | **Works with limits.** Shutdown saves the final automatic version before closing the store. History menus stay with the selected draft as older entries load. An open list refreshes if another version arrives during its first request. The server refuses an ordinary draft when a gap prevents complete replay. Local script restore first saves the previous text. Saving, naming and restoring rundown versions require a connection. Dedicated read-only `/s/<doc>/history` screen with floating Change-Aware Minimap TOC, script/rundown comparisons, named drafts, who-wrote-what, whole or single-scene/row restore; locked pages, revision colours, asterisks, Issue/Recall, Sides PDF and try-lock-on-copy.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | [Versions](docs/guide/saving-and-syncing.md#versions) · [Production](docs/guide/working-together.md#production-revisions) |
| **Rundowns, timing & live prompter**           | **Works (limits noted).** Variety/Podcast read-rate and `T=m:ss` timing; collaborative Show/News rundowns with server durations, air windows, live `Can view` grids, Rundown History and 6 rundown exports; remote-scrolled Prompter window with Arabic/RTL cursive typography and RTL-aware mirror guide, desktop Prompter files folder output (`UTF-8`, `Windows-1252`, `UTF-8 with BOM` and `Windows-1256`), and external MOS 2.8.5 / Autoscript WinPlus-IP bridge (with Desktop LAN relay). A link change withdraws approval. The prompter reconnects independently when the demo restarts. [Check the receiving prompter](docs/guide/working-together.md) after a transfer. **Limits:** rundowns are not reorganised on the server; MOS and desktop Prompter files are verified against Manent's mock/reader only, not physical studio hardware yet.                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | [Rundowns](docs/architecture/rundowns.md) · [Prompter](docs/architecture/prompter.md)                                     |
| **Game Script & Ink**                          | **Works.** Live Game Script player Beside (choices, gathers, `#set` flags, `{condition}` gates, stage cues) plus JSON/XML line data; Web Worker Ink compiler, inline problems, live Ink player Beside with keyboard resizing while the passage loads, standalone shared Ink Reader Player (`/r/<token>`), whole-project `.ink` and compiled Ink JSON export.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | [Workspace, search & Ink](docs/architecture/workspace-search-and-ink.md)                                                  |
| **Import, export & print**                     | **Works (limits noted).** [Check the import destination](docs/guide/export-and-print.md#import-a-script) before opening a file. Imports from Private stay in the writer’s private folder. Check earlier imports separately. Check the title page in the Clean PDF preview or review imported credits for FDX and Fountain. [Project backups](docs/guide/export-and-print.md#back-up-and-recover-projects) report omissions. Export rundowns separately. Export PDF, EPUB 3 (`.epub`, including RTL `page-progression-direction="rtl"` and `xml:lang="fa"`), round-trip Word (`.docx`, including RTL `<w:bidi/>`/`<w:rtl/>` and Persian styles), Markdown (`.md`), Sides PDF, FDX, Fountain (with Arabic/Persian/French/Spanish cue rules), reports (CSV/PDF), Animation Pickup lines CSV and Project archive `.zip`. Import FDX, Fountain, text-based PDF, Word, Markdown and plain text offline. **Limits:** legacy `.fdr` files are not read (convert to `.fdx` first); Ink scripts do not print directly; paged RTL PDF/print awaits Layout Engine v4.                                                                                                                                                                                                                                                                   | [Export, print and import](docs/guide/export-and-print.md)                                                                |
| **Search, organisation, API & notifications**  | **Works (limits noted).** Full-text workspace search (`type:`, `folder:`, `after:`, `before:`) with Arabic and Persian orthographic normalisation and `dir="auto"` results, desktop offline FTS5 search, nested folders, Favourites, Private folder, 30-day Trash, `Can also` permissions, read-only `/api/v1/` REST API and outbox-backed webhook, Slack and Resend email notifications. **Limits:** browser offline search matches synced titles only; Slack is built against its public API and not yet verified against a real Slack workspace.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | [Public API & notifications](docs/guide/api.md)                                                                           |
| **Languages, palette, themes & accessibility** | **Works (limits noted).** Five-locale interface (`English`, GCC `Arabic` RTL with Tier-2 `IBM Plex Sans Arabic`, `Persian` RTL with Tier-2 `Vazirmatn`, `French`, `Spanish`) with multi-calendar (`Gregorian`, `Solar Hijri`, `Lunar Hijri` Umm al-Qura) date engine and shared RTL-aware date picker, dedicated 6th `Language` Preferences pane, language-first Studio Desk radio strip with `0 KB` Latin cold-boot font guard and live RTL studio folio preview, offline cold-boot fallback and localised desktop menus ([ADR 0096](docs/decisions/0096-multilingual-and-rtl-architecture.md), [ADR 0097](docs/decisions/0097-persian-locale-and-multi-calendar-engine.md), [ADR 0098](docs/decisions/0098-multilingual-demo-seed-and-onboarding-flow.md)); Command Palette (`Ctrl+K` / `⌘K`) with announced filter changes, in-place settings, quick jumps and inline numeric prompts; rebindable AZERTY/Arabic-safe shortcuts; 24 creatively transcreated Light/Dark studio palettes with optional Hidden Gem Collector Vitrine; automated axe checks for a subset of WCAG 2.2 AA across `en`, `ar` (Light & Dark), `fa` (Light & Dark), `fr` and `es` plus keyboard checks from 100% to 200% interface size. **Limits:** not yet audited with assistive-technology users (manual VoiceOver/NVDA checklist documented). | [Shortcuts](docs/guide/keyboard-shortcuts.md) · [Preferences & a11y](docs/guide/preferences-and-accessibility.md)         |
| **Desktop app (Electrobun)**                   | **Works (unsigned).** Stable v0.1.2 installers and update files are available for macOS Apple Silicon (`.dmg`), Windows x64 (`-setup.zip`) and Linux x64 (`.tar.gz`), with custom theme-matched window chrome (macOS & Windows), bespoke About window, local SQLite storage and clean-workspace persistence, offline FTS5 search, 6-hour checks for newer versions, `manent://` links and `.fdx`/`.fountain`/`.ink`/`.docx` file associations. The [direct upgrade checks](docs/development/desktop.md#stable-installer-checks-on-ec10ccab) retained offline text on all three systems after targeted repeats. A changed demo studio can leave the desktop offline to protect local work. Export the scripts before changing stores. If an update stops midway, check Recovered text for later typing. **Limit:** installers are currently unsigned (Intel Macs run from source).                                                                                                                                                                                                                                                                                                                                                                                                                                           | [Desktop app](docs/development/desktop.md)                                                                                |
| **Guided demo & Tour**                         | **Works.** The demo bar waits for a button press to finish even when the server replies just before the press. The tab requesting Stop allows up to a second for its sync connection to close. The Prompter reports paused scrolling even when the operator disconnects first. Three English seeded workspaces (all 8 kinds and formats in Writers' room) plus four lazy-loaded native studios (`استوديو الخليج`, `استودیو نگارش`, `Atelier Scénario`, `Estudio Guion`, each holding 5 projects / 9 documents with native simulated writers and per-tab multi-language isolation), one-click **Start live tour** running 11 zero-keyboard live chapters across every studio lens (including true-page screenwriting, Library organisation, writers' room, board, locked pages, history, Book Engine 3, broadcast prompter, Game/Ink, offline scale and 24 themes), unified Archival Stone & Studio Ochre Demo Tour rail with live on-the-fly **Controls** (connection, writers, server, second window, themes, speed and auto-advance) and human takeover, all 93 Tour scenarios preserved behind **All 93 checks…**, and one-click Clean workspace mode.                                                                                                                                                                   | [Getting started](docs/guide/getting-started.md#the-demo-bar)                                                             |
| **Benchmarks**                                 | **Partial coverage.** Published from 17 clean runs across commits `a44b0bc8`, `bf863fb8` and `eced8d43` (`D-modest`, `D-small` and `host` standard runs, 6-tier proof runs, and macOS/Windows/Linux desktop smoke). `typing-120` (10.1 / 14.3 / 17.2 ms keystroke to paint on `D-modest`), `typing-2000` position spread (3.9% p50), `export.pdf-120` (275 ms p95), `desktop.saved-fsync` (4.8 ms p95), `rundown.w4` list (62.5 ms p95), `prompter.staleness` (251 ms p99), `server.durability` (0 acknowledged updates lost across 200 kills) and macOS desktop idle memory (220.6 MB) meet their budgets. **Limits:** 2,000-page typing paint/dispatch, cold repagination and storage checkpoint stall exceed hard limits; Windows (407.2 MB) and Linux (537.7 MB) desktop idle memory, `rundown.w4` fan-out/lag, `demo.seed` foreground time and post-compaction byte ratio remain over budget; remaining standard `D-modest`/`D-typical`/`rundown.w5` and full soak rows are not yet measured.                                                                                                                                                                                                                                                                                                                          | [Benchmark report](docs/benchmark/report.md)                                                                              |
| **Hosted service with real accounts**          | **Planned.** Password/passkey accounts, multi-tenant hosting and managed backups are not built yet; the current server runs the local password-less demo only.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | [Security](SECURITY.md)                                                                                                   |

</details>

## Architecture at a glance

The installed desktop application uses [the runtime supplied by Electrobun](docs/decisions/0125-keep-the-desktop-runtime-supplied-by-electrobun.md). Manent is a 26-workspace Bun 1.4.5 monorepo (`11` pure, `6` browser, `9` Bun) with strict one-way layer boundaries enforced by `bun run verify`:

```mermaid
flowchart TB
  subgraph L4["Layer 4 · Entry Points & Presentation"]
    direction LR
    WEB["apps/web<br/>React 19 PWA · 0 renders/keystroke<br/>packages/ui (24 themes) · packages/demo"]
    DESK["apps/desktop<br/>Electrobun shell · custom chrome<br/>auto-updater · OS file hooks"]
    SRV["apps/server<br/>Single Bun process entry<br/>MANENT_* env · worker host"]
  end

  subgraph L3["Layer 3 · Application"]
    direction LR
    APP_ED["packages/editor · plain ProseMirror<br/>packages/crdt-binding · sole y-prosemirror<br/>packages/commands · pure keymap & palette"]
  end

  subgraph L2["Layer 2 · Services"]
    direction LR
    SYNC["packages/sync-client · pure state machine<br/>packages/client-web · IndexedDB & Web Locks"]
    NODE["packages/local-node<br/>Desktop loopback · SQLite v2<br/>offline FTS5 · LAN MOS relay"]
    CORE["packages/server-core · HTTP/WS authority<br/>packages/storage · SQLite v13 & FTS5"]
  end

  subgraph L1["Layer 1 · Pure Domain Engines (zero DOM / Bun / Node)"]
    direction LR
    ENG["packages/pagination · v1–v3 layout & timing<br/>packages/revisions · diff, 3-way merge, locks<br/>packages/crdt · sole Yjs home<br/>packages/formats · PDF, EPUB 3, DOCX, MD, FDX, Ink, MOS"]
  end

  subgraph L0["Layer 0 · Pure Kernel"]
    direction LR
    KERN["packages/schema (v5 · 8 formats) · packages/settings<br/>packages/sync-protocol (binary frames) · packages/perf · packages/i18n"]
  end

  WEB --> APP_ED
  WEB --> SYNC
  DESK --> NODE
  SRV --> CORE
  NODE --> CORE
  NODE --> SYNC
  SYNC -. "HTTP + binary /ws" .-> CORE
  APP_ED --> ENG
  SYNC --> ENG
  CORE --> ENG
  ENG --> KERN
```

_Tooling outside the layers (never imported by product code): `packages/testkit`, `bench`, `e2e`, `tools` — enforced on every check by `bun run boundaries` (0 violations)._

- **Editor, UI & internationalisation (`apps/web`, `packages/ui`, `packages/editor`, `packages/commands`, `packages/i18n`):** React 19, plain ProseMirror (no wrapper framework), Tailwind CSS tokens in `theme.css`, zero-dependency Layer-0 `@manent/i18n` (5 locales, RTL and UTC-noon multi-calendar engine), and zero React renders on the keystroke path.
- **Domain engines (`packages/schema`, `packages/pagination`, `packages/revisions`, `packages/crdt`, `packages/formats`):** Pure TypeScript document model (Schema v5), versioned layout engines (`v1`–`v3`), block/row compare and three-way merge, Yjs isolated strictly inside `crdt`/`crdt-binding`, and offline file readers/writers.
- **Sync, storage & desktop (`packages/sync-client`, `packages/client-web`, `packages/storage`, `packages/server-core`, `packages/local-node`, `apps/server`, `apps/desktop`):** One authoritative Bun + SQLite server (Schema v13), IndexedDB browser driver, and a desktop loopback node (`@manent/local-node`) with offline FTS5 search and automatic cloud handoff.

### Measured performance & open limits

Highlights from 17 clean published runs across commits `a44b0bc8`, `bf863fb8` and `eced8d43` (see the collapsible ledger below and [Benchmark report](docs/benchmark/report.md) for full conditions and open budget gaps):

| Scenario                                   | Tier & conditions                                             | Measured                              | Budget & status                     |
| ------------------------------------------ | ------------------------------------------------------------- | ------------------------------------- | ----------------------------------- |
| `typing-120` (keystroke to paint)          | `D-modest` (2 vCPU, 4.3 GB, headless Chromium, 2,700 samples) | `10.1 / 14.3 / 17.2 ms` (p50/p95/p99) | `≤ 16 / 33 / 50 ms` · within budget |
| `pagination-engine` (120 & 400 pp)         | `D-modest` (3,000 samples)                                    | `0.4 ms` p95                          | `≤ 0.5 ms` · within budget          |
| `export.pdf-120` (120-page PDF)            | `D-modest` (50 samples)                                       | `275 ms` p95                          | `≤ 3 s` · **pass**                  |
| `server.push-cost` (120 & 2,000 pp)        | `D-small` (1 vCPU, 1.07 GB, 1,000 samples)                    | `0.1 ms` p95                          | `≤ 2 ms` · **pass**                 |
| `prompter.staleness` (rundown to prompter) | `D-small` (1,100 samples)                                     | `251 ms` p99                          | `≤ 1 s` · **pass**                  |
| `server.durability` (200 forced kills)     | `D-small`                                                     | `0` acknowledged updates lost         | `0` lost · **pass**                 |
| `desktop.saved-fsync` (SQLite commit)      | `host` (macOS arm64, 1,035 samples)                           | `3.1 ms` p50 · `4.8 ms` p95           | `≤ 150 ms` · within budget          |
| Desktop cold start (CI smoke)              | macOS / Windows / Linux runners                               | `1,394 / 1,240 / 1,861 ms`            | `≤ 2.0 s` · **pass**                |

<details>
<summary><strong>Measurement conditions, hardware tiers &amp; open budget gaps</strong></summary>

- **Methodology & tally:** Nearest-rank `p50`/`p95`/`p99` with 1,000-resample bootstrap confidence intervals, fresh processes pooled and quiet-machine gated. Across 40 total budgets: **4** pass (`export.pdf-120`, `prompter.staleness`, `server.durability`, `server.push-cost`), **6** are over budget, **5** exceed hard limits, **0** are undecided and **25** are not yet measured — alongside **3** held directly by automated tests (bundle size budget, `0` React commits per keystroke and `0 px` caret jump).
- **Hardware tiers:** `D-modest` (Linux arm64 container, 2 vCPU, 4,295 MB RAM, headless Chromium, no GPU), `D-small` (1 vCPU, 1,073.7 MB RAM, clients share server core) and `host` (uncapped Apple-silicon macOS arm64, 18 cores, 51.5 GB RAM).
- **Additional measured wins:** `open-120` warm `525 ms` / offline `445 ms` p95 (`32.5 MB` JS heap), `typing-2000` position spread `3.9%` p50, `server.fanout` (200 clients) `2.5 ms` p99 (`3.5 ms` event-loop lag), `server.room-memory` `0` idle rooms retained (`9.1 MB` p99 per loaded 120-page room), 5,000-version history list `1.0 ms` p95 / 120-page restore `211 ms` p95, `rundown.w4` list `62.5 ms` p95, macOS desktop idle memory `220.6 MB`, `desktop.wake` reconnect `813 ms` p50 / `1,195 ms` p95.
- **Exceed hard limits (5):** 2,000-page typing paint (`117 / 342 / 444 ms`) and remote extra (`444 ms` p50) on `D-modest`; keystroke dispatch (`9.6 ms` at 120 pp, `124 ms` at 2,000 pp p95 vs `≤ 4 ms`); cold repagination (`50.4 / 179 / 787 ms` p95 for 120/400/2,000 pp); storage checkpoint stall on serving thread (`61.3 ms` p99 on `D-small` vs `0 ms`) and log growth (`1.5 MB`/typist-hr vs `≤ 1 MB`).
- **Over budget (6):** 120-page position spread (`44.3%` vs `≤ 20%`), 2,000-page engine work (`1.6 ms` p95 vs `≤ 0.5 ms`), post-compaction byte ratio (`5.9×` vs `≤ 5×`), `rundown.w4` fan-out (`103 ms` p99) and lag (`91.2 ms` p99), Windows (`407.2 MB`) and Linux (`537.7 MB`) desktop idle memory (vs `≤ 400 MB`), and `demo.seed` foreground time on `host` (`30.2 s` p50 / `30.6 s` p95 vs `≤ 30 s`; Lanternfield background `7.2 min` p50 ≤ `10 min`).
- **Not yet measured (25):** remaining standard `D-modest` client/history/soak scenarios, `D-typical`, `rundown.w5`, and full 8 h / 24 h soaks. See [Benchmark report](docs/benchmark/report.md) and [Benchmarks](docs/development/benchmarks.md).

</details>

## Documentation

| Audience                   | Start here                                                                                                                                                                                                                                                                                                                                                             |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Writers & producers**    | [Getting started](docs/guide/getting-started.md) · [Writing](docs/guide/writing.md) · [Saving & syncing](docs/guide/saving-and-syncing.md) · [Working together](docs/guide/working-together.md) · [Export & print](docs/guide/export-and-print.md) · [Shortcuts](docs/guide/keyboard-shortcuts.md) · [Preferences & a11y](docs/guide/preferences-and-accessibility.md) |
| **Integrators**            | [Public API & notifications](docs/guide/api.md)                                                                                                                                                                                                                                                                                                                        |
| **Contributors**           | [Set up a dev copy](docs/development/setup.md) · [Testing](docs/development/testing.md) · [Desktop app](docs/development/desktop.md) · [Benchmarks](docs/development/benchmarks.md) · [Coding standards](docs/development/standards.md) · [Design system](docs/development/design-system.md) · [Internationalisation](docs/development/internationalisation.md)        |
| **Architects & reviewers** | [Architecture overview](docs/architecture/overview.md) · [Layers & boundaries](docs/architecture/layers.md) · [Repository outline](docs/architecture/repository.md) · [Decision records](docs/decisions/README.md) · [Lessons](docs/memory/lessons.md)                                                                                                                 |

The [documentation index](docs/README.md) lists every page.

## Roadmap

Current pre-1.0 releases ship unsigned desktop installers (`macOS Apple Silicon .dmg`, `Windows x64 -setup.zip`, `Linux x64 .tar.gz`), live `channel-stable` and `channel-canary` auto-update feeds, six prebuilt server binaries and `SHA256SUMS.txt`. Next, in rough order (subject to change):

1. **Close benchmark coverage & budget gaps:** Publish the remaining standard tiers (`D-modest` client/history/soak scenarios, `D-typical`, `rundown.w5`) and bring 2,000-page typing/pagination, storage checkpoint stalls and Windows/Linux desktop idle memory within budget.
2. **Signed desktop releases & hands-on platform audits:** Code-sign and notarise macOS, Windows and Linux installers, and complete hands-on Windows testing and assistive-technology audits (VoiceOver and NVDA).
3. **Hosted service with real accounts:** Add password/passkey accounts, multi-tenant hosting and managed off-machine backups on top of the same authoritative server.

[CHANGELOG.md](CHANGELOG.md) records every merged change, newest first.

## Contributing

Run `bun run verify` for static checks and the tests affected by your changes. Preview the selection with `bun run verify:plan`. Use `bun run verify --full` for all unit tests.

```sh
bun install
bun run verify
```

Read [CONTRIBUTING.md](CONTRIBUTING.md) for workflow and review expectations, [AGENTS.md](AGENTS.md) for repository rules and layer boundaries, and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) for community standards.

## Security

Report vulnerabilities privately through GitHub's **Report a vulnerability** form in the repository's Security tab, never in a public issue. See [SECURITY.md](SECURITY.md) for scope and what the local password-less demo does and does not protect.

---

## Acknowledgement

Manent was inspired by [Scripto](https://scripto.com), cloud-based collaborative screenwriting and script management software. The idea of one shared editor for a whole production comes from Scripto, and this project is grateful for it.

Manent is an independent project, written from scratch. It contains no Scripto code, design or content. It is not affiliated with or endorsed by Scripto, and Scripto is a trademark of its owners. Manent explores different directions, such as offline writing, page-accurate pagination and revision history.

Thank you to the Scripto team.

## Licence

Manent is licensed under the Apache License 2.0. The [LICENSE](LICENSE) file is the authority; this paragraph only points to it.

If you like the project, get in touch: https://github.com/HMarzban or marzban98@gmail.com
