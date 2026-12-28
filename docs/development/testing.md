# Testing

The ordinary gate always checks source and records. It chooses unit tests from the change. Browser, clone and long-running scenarios have their own triggers.

| Kind                      | Where                                 | Runner                      | In the gate |
| ------------------------- | ------------------------------------- | --------------------------- | ----------- |
| Unit, property and DOM    | `<workspace>/test/*.test.ts(x)`       | `bun test`                  | Yes         |
| End-to-end, three engines | `e2e/**/*.e2e.ts`                     | Playwright                  | No; CI      |
| Fresh clone               | `e2e/clone/fresh-clone.test.ts`       | `bun test`                  | No; CI      |
| Long runs                 | durability, simulation and fuzz seeds | `bun test` with more rounds | No          |

`make test` (or `bun run test`) runs the unit, end-to-end and fresh-clone tests in turn.

## Unit tests

```sh
bun run verify:checks                                     # all seven static checks in parallel
bun run verify:plan                                       # preview the selection without running tests
bun run verify:fast                                       # alias for verify
bun run verify                                            # static checks and selected unit tests
bun run verify --base HEAD                                # staged, unstaged and untracked changes
bun run verify --full                                     # static checks and all unit tests
bun run verify:full                                       # full unit gate plus Chromium benchmark tests
bun run test:unit                                         # zero-browser unit suite in parallel (--no-orphans)
bun run test:bench:client                                 # the three headless-Chromium benchmark test files
bun run test:changed                                      # unit tests affected by changes since origin/main
bun test --parallel packages/schema                       # one workspace (implies --isolate)
bun test --isolate packages/schema/test/validate.test.ts  # one file
```

- A test lives in `<workspace>/test/` and imports from `bun:test`.
- **Property tests** use fast-check, for example `packages/crdt/test/convergence.test.ts` and `packages/pagination/test/properties.test.ts`.
- **DOM tests** are named `*.dom.test.tsx`. Their first import is `import { withDom } from "@manent/testkit/dom"`, and they call `withDom()`; that registers happy-dom for the file. A rule in the gate checks the import comes first.
- **Simulations.** `packages/testkit` drives the sync client and server through a simulated network, devices and storage, seed by seed. `apps/web/test/status-simulation.test.ts` does the same for the status a person sees.

## End-to-end tests

The end-to-end tests start a real demo, with its own data in a temporary folder, and drive it in Chromium, Firefox and WebKit through Playwright.

```sh
bun run --filter @manent/e2e install-browsers   # once
bun run test:e2e                                 # build the test flavour, then every test in every engine
```

`test:e2e` is the simple way: it builds the web app's test flavour (`MANENT_FLAVOUR=test`), which adds the hooks and screens the tests use, and runs every test in one engine after another.

The suite's demo builds the web app again each time it starts, in the flavour `MANENT_FLAVOUR` names. So to run a part of the suite, set `MANENT_FLAVOUR=test` on the Playwright command itself:

```sh
MANENT_FLAVOUR=test bun run --filter @manent/e2e test smoke --project webkit
MANENT_FLAVOUR=test bun run --filter @manent/e2e test editor/flow --project chromium
```

The words after `test` filter by file path; `--project` is `chromium`, `firefox` or `webkit`.

The fast way to run the whole suite locally is `bun run test:e2e:parallel` (`tools/e2e-parallel.ts`), which builds the test web bundle once, clones isolated temporary web folders (`MANENT_WEB_DIR`), assigns distinct `--output=test-results-<engine>` / `--output=test-results-<engine>-shard-<n>` result directories (ignored via `e2e/test-results*/` so concurrent runs never race on `e2e/test-results`), and runs either all three browser engines concurrently on ports `4800`, `4810` and `4820` or one engine across `N` concurrent Playwright shards (`--engine=chromium --shards=4` on ports `4800`, `4810`, `4820` and `4830`), cleaning up every temporary folder on exit. `e2e/playwright.config.ts` pins `locale: "en-US"` so `"system"` resolves deterministically to English and new scripts keep US Letter (`54` lines/page) default paper regardless of host OS locale. Extra Playwright filters pass straight through:

```sh
bun run test:e2e:parallel
bun run test:e2e:parallel smoke
bun run test:e2e:parallel --engine=chromium --shards=4
bun run test:e2e:parallel --engine=chromium --shards=4 -- --grep-invert @frame-budget
```

You can still run one engine at a time on a chosen port and folder:

```sh
MANENT_FLAVOUR=test MANENT_WEB_DIR="$(mktemp -d)" MANENT_E2E_PORT=4800 bun run --filter @manent/e2e test --project chromium
MANENT_FLAVOUR=test MANENT_WEB_DIR="$(mktemp -d)" MANENT_E2E_PORT=4810 bun run --filter @manent/e2e test --project firefox
MANENT_FLAVOUR=test MANENT_WEB_DIR="$(mktemp -d)" MANENT_E2E_PORT=4820 bun run --filter @manent/e2e test --project webkit
```

On an 18-core Mac the three took about 7 minutes together, as a rough guide. Both ways leave `apps/web/dist` as it was, so `make demo` keeps its own build.

| Folder             | What it covers                                                                                                                                                                                                                                                                                                               |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `e2e/smoke/`       | The demo: Studio Desk language strip and Tab order, choosing a person, the Library, the demo bar, stopping and starting the server                                                                                                                                                                                           |
| `e2e/editor/`      | Typing, the Enter and Tab flow, the picker, paste, composition, another writer, zoom                                                                                                                                                                                                                                         |
| `e2e/interface/`   | Screens, focus, the palette, preferences, keyboard rebinding, Export and Print, contextual mode triggers, Clean workspace, Demo Tour rail & 11-chapter live showcase (`showcase-chapters.e2e.ts`, `showcase-controls-and-resilience.e2e.ts`, `demo-stage.e2e.ts`), and WCAG 2.2 AA axe checks                                |
| `e2e/sync/`        | The local store, offline work and its merge, tabs sharing one connection                                                                                                                                                                                                                                                     |
| `e2e/offline/`     | Offline shell, first-visit offline-readiness notice, cold airplane-mode launch, manifest/icons/CSP/404 guards and SW updates                                                                                                                                                                                                 |
| `e2e/typesetting/` | Page layout against the engine, fonts, line positions, the PDF                                                                                                                                                                                                                                                               |
| `e2e/rundown/`     | Rundown grid editing, timing, prompter and rundown WCAG 2.2 AA axe checks                                                                                                                                                                                                                                                    |
| `e2e/series/`      | Series Overview episode tables, alignment budgets and Series Board workflows                                                                                                                                                                                                                                                 |
| `e2e/i18n/`        | Five-locale RTL chrome, multi-calendar date pickers, WCAG 2.2 AA axe checks (`en`, `ar` & `fa` Light/Dark, `fr`, `es`), `200%` zoom, `0 KB` Latin font guard, lazy native demo studios, Persian and Spanish Ink playtesting, and cross-locale routing (`rtl-and-locales.e2e.ts`, `multilingual-demo-seed.e2e.ts` — 13 tests) |
| `e2e/tour/`        | One test per Tour scenario (93 scenarios across web and desktop), on a freshly seeded demo                                                                                                                                                                                                                                   |

### Ports

The suite's demo listens on port 4757 and its supervisor on 4758. `MANENT_E2E_PORT` moves both (the supervisor takes the next port), so two copies of the repository, or two engines as above, can run the suite at once:

```sh
MANENT_FLAVOUR=test MANENT_E2E_PORT=4790 bun run --filter @manent/e2e test smoke --project webkit
```

The tests run one at a time (`workers: 1`), because some of them stop and start the one server.

## Fresh clone

```sh
bun run test:clone
```

Clones the repository into a temporary folder, starts the demo from the clone on ports 4767 and 4768, checks that it answers, and stops it. It catches anything the demo needs that is not tracked.

## File import isolation

Use synthetic files and two separate device stores. Give one writer ownership of a studio and a second writer editing access. Record the identity, destination and permissions at file selection and again when the reader finishes. These acceptance checks cover gaps beyond the existing Library command tests.

- Import a sample in the shared studio. Confirm that the second writer can read the exact text. Repeat from Private and an open Private script. The second writer must have no project row, document grant or readable copy. Inspect both indexes and the saved document, including its import record.
- Repeat with the same bytes in each destination. Check the earlier copy and **Import again**. A matching hash alone cannot select the destination. Check a locked FDX, a Fountain script and Ink.
- Hold the file read, the reader load and the workspace permission lookup separately. Switch person, switch studio, return to the original person and withdraw access. Check for misdirected content, filenames and navigation. A stable two-file selection must keep its order.
- Cover the picker, drag and drop, the browser launch queue and desktop delivery. Check a cold launch with no person selected. Reopen immediately after Back, before the Library displays its workspace. A native picker request and an unsolicited system open can finish in either order.

## Long runs

Some tests take a count from the environment, so CI stays quick and a long run is one variable away:

| Command or variable       | Default | What it does                                                                                                                           |
| ------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `bun run test:durability` | 200     | Kills the server under load from three editors, round after round, and checks that no acknowledged change is lost (`MANENT_KILLS=200`) |
| `MANENT_KILLS`            | 20      | Rounds of the same test inside the gate                                                                                                |
| `MANENT_SIM_SEEDS`        | 25      | Seeds of the sync and status simulations                                                                                               |
| `MANENT_FUZZ_RUNS`        | 100     | Runs of the conservation fuzz test                                                                                                     |
| `bun run test:offline`    | —       | Only the offline end-to-end test, after a test-flavour build                                                                           |
| `MANENT_AGED=1`           | off     | About 13 minutes: builds an aged script in `bench/test/crdt-rebuild.test.ts` and checks the rebuild budget                             |

Record the final three-editor comparison and database integrity checks separately from the post-crash reader checks. An interrupted convergence check cannot establish either result. The [live-copy exercise](benchmarks.md) tests a different failure mode.

## Continuous integration

For just the Windows demo reset and server stop checks, select `windows_recovery` when starting `e2e.yml` manually. The two jobs run in parallel on Windows with Chromium and WebKit. The ordinary matrix and scheduled runs keep their existing coverage.

Seven workflows run with Bun 1.4.5 and a frozen lockfile (see [ADR 0093](../decisions/0093-bun-145-zero-redundancy-ci-and-manual-e2e.md), [ADR 0094](../decisions/0094-sharded-ci-benchmarks-balanced-e2e-and-direct-main.md) and [ADR 0095](../decisions/0095-smart-path-routed-ci-and-fast-verify.md)):

- **Automatic checks.** Local verification compares the working tree with the common ancestor of `origin/main` and `HEAD`, including staged, unstaged and untracked files. Pushes use the previous branch tip. Pull requests use the merge base. Renames include both paths. See [ADR 0130](../decisions/0130-select-unit-tests-from-the-diff.md).
- **Selection.** Documentation changes need only the static checks. The site gets its own tests. An edit confined to existing unit tests runs those files where safe. Otherwise the selector follows workspace dependencies in reverse and adds source checks and integration tests that read files or launch the server. A browser spec change selects the harness unit tests. Run the relevant Playwright spec separately. A change to data handling, shared infrastructure, an unknown path or an unavailable comparison selects the complete unit suite.
- **Hosted runs.** The checks job runs affected Linux tests directly. Only a full selection starts the four Ubuntu unit shards. OS-sensitive changes on main keep the Windows and macOS checks. An eligible test-only change uses one shard on each required system. The clone job handles fresh clones. Editing only desktop or local-node tests does not package installers. The final gate rejects a missing required result. Scheduled and explicit full matrices cover all three systems. Both release rehearsals and tag preflights always run `bun run verify --full`.
- **`.github/workflows/e2e.yml` (manual on-demand + nightly `main`):** Runs zero jobs automatically on pull-request commits. Trigger via `workflow_dispatch` (`browser`, `os`, `include_demo`, `shards` `1|2|4|6`, default `6`), pull-request labels `ci:e2e` (Linux Chromium, 6 Playwright shards separating `showcase-*` from `offline/sentences.e2e.ts`) or `ci:full-matrix` (3 systems × 3 browsers × 4 shards + `demo`), or the nightly `main` schedule. Builds `apps/web/dist` once per run (stripped of `*.map`), runs sharded E2E excluding `@frame-budget` (including the 13 five-locale and multilingual demo tests in `e2e/i18n/`), and runs `seed-check` ahead of standalone `fresh-clone-demo` (`3` tests) and 3-way sharded Tour (`32 + 31 + 31 = 94` tests, 75-minute ceiling for shard 1's dual heavy-seed scenarios).
- **`.github/workflows/bench.yml` (manual on-demand + weekly `main`):** Triggers via `workflow_dispatch` (`os: linux | all`), pull-request labels `ci:bench` or `ci:full-matrix`, or the weekly schedule. The sharded jobs install all three browsers and fetch the locked editing traces. On Linux, the `client-scenarios` matrix runs the serial-file `test:bench:client` suite and strict Chromium `@frame-budget` checks in parallel. Each uses its own `build:web`. Both jobs run alongside 6-way round-robin sharded `deterministic` (`--shard 1/6..6/6` with shard-scoped `bench/corpus/cache` keys and one-shot `MANENT_BENCH_SEED_DIR` pre-seeding), followed by `compare` (`bench merge` + `bench compare`); macOS and Windows `works` (4-way sharded, also reusing `MANENT_BENCH_WEB_DIR` and `MANENT_BENCH_SEED_DIR`) run only when `os == 'all'`, `ci:full-matrix` or scheduled.
- **`.github/workflows/desktop.yml`, `.github/workflows/pages.yml` and `.github/workflows/release.yml`:** Path-filtered desktop smoke (`prepare` on Linux runs `desktop:check` once, stages `web` and foreground `seed` in parallel with portable SQLite `journal_mode=DELETE` finalisation, and feeds `desktop-prepared` into both `0.0.1` and `0.0.2` builds across Linux on pull requests or 3 systems on `main`/`workflow_dispatch`/`ci:full-matrix`), two-job GitHub Pages `site/` publishing (`build` verifies `tools/test/site.test.ts` + `tools/build-site-locales.ts --check` + `tools/stamp-site.ts --check` and uploads the Pages artifact before a separate `deploy` job with `needs: build` deploys it, avoiding same-job artifact-indexing races), and tag-triggered releases (`preflight` → single `web` artifact → parallel 3-OS desktop `build` and 6-target `server` → `publish`).

- **`.github/workflows/upgrade.yml` (manual).** The [direct installer upgrade](desktop.md#direct-stable-installer-upgrade) tests the older public release against a specific rehearsal or a disposable source build. Record the target commit and installer hashes.

Tests in `tools/test/ci-workflow.test.ts`, `tools/test/check-upgrade.test.ts`, `tools/test/ci-classify.test.ts` and `bench/test/compare.test.ts` cover workflow selection and checks. Always run `bun run verify` locally before pushing directly to `main` (see [AGENTS.md](../../AGENTS.md)), and trigger `e2e.yml` or `bench.yml` via `workflow_dispatch` (or `ci:e2e`, `ci:full-matrix` / `ci:bench` on external pull requests) when changing browser or performance paths.

### Release qualification on ec10ccab

On 28 December 2026, `ec10ccab` passed all 17 jobs in the full CI matrix. Both release preflights ran Bun 1.4.5 and recorded 5,557 passing unit tests, one opt-in aged-document skip and no failures. Each also passed 25 focused Chromium cases. See the [installer and upgrade results](desktop.md#stable-installer-checks-on-ec10ccab).

The browser and Tour workflow finished with 71 of 71 required jobs passing. These totals count jobs, not individual cases. The separate Windows recovery dispatch was not selected. Successful jobs carried forward.

| Attempt       | Jobs run | Passing overall | Failed | Cancelled |
| ------------- | -------: | --------------: | -----: | --------: |
| Initial       |       71 |              66 |      4 |         1 |
| First repeat  |        5 |              70 |      1 |         0 |
| Second repeat |        1 |              71 |      0 |         0 |

The first run saw a theme mismatch in Firefox on macOS and Windows, a Persian language selection that did not register in Windows Chromium and a detached comparison line in the macOS Tour. A Windows Firefox job reached its 30-minute limit during case 61 of 83. It completed all 83 cases on the next run. Only the Windows theme assertion needed another repeat. Deadlines and assertions stayed unchanged.

**Open observation.** A controlled delay of the demo reply in macOS Firefox showed a second tab reading the saved dark theme, briefly displaying the default, then restoring dark when personal settings arrived. A passing repeat does not resolve the flash. Check the same person in two tabs and a different person in a third before changing preference handling.

The [earlier memory measurements](benchmarks.md#server-memory-evidence-from-21-december-2026) apply to another revision. This qualification did not repeat the long server and client runs.

### Windows Firefox checks on 28 December 2026

On `d4921d50` with Bun 1.4.5, full CI passed 17 jobs and the desktop check passed four. Both [installer rehearsals](desktop.md#installer-evidence-from-28-december-2026) skipped publication. The browser and Tour run reached 69 of 71 required jobs after rerunning six and then two unsuccessful jobs. All three systems passed the Tour. Windows Firefox stopped twice during the Language Preferences audit, first in French and later in Arabic. Separate New script checks remained in the Library before reaching the offline edits. Both issues block release on that revision.

Dispatch `e2e.yml` with `windows_firefox=true` and leave `windows_recovery` off to investigate these symptoms. Two Windows workers share a single test build. One exercises the multilingual audit, the other the five script opening cases and two checks for the timing of the first demo bar. Each case runs four times and any unsuccessful repetition counts. The logs distinguish a press, command dispatch, navigation and editor attachment. Keep the complete browser matrix for qualification.

Before the display fix, `b1905a9d` passed all 20 ordinary script checks on Windows. On macOS Firefox, holding a scheduled render until after the press instead reproduced the missed click four times in four attempts. The two tests in `e2e/interface/demo.e2e.ts` distinguish a reply that settles just before the press from one that settles during it.

One of four Windows audits on `b1905a9d` stopped on Arabic light Preferences. The Firefox process exited with `0xC0000005`. The last rule reported was `aria-allowed-attr`. The order of the messages does not identify the native fault. For the next investigation Firefox checked WCAG 2.2 AA and the remaining tags separately on the same Preferences page. The geometry pass must report that `target-size` passed. With axe 4.14.0 on macOS Firefox, comparing the two passes with a single scan gave identical rule names, results and node counts for all 64 reported rules in each of the six language and theme cases.

On `7ea834b7`, 27 of 28 Windows script cases passed. The remaining test waited for the demo seed before the press. It now delays only consumption of the bar’s response. Three of four language audits stopped in the WCAG 2.2 AA pass with the same process exit code. Separating the passes narrowed the failing step but did not resolve it. The Firefox check now verifies the fresh tab and a full reload with the saved session before starting the audit.

On `5860f5ee` the focused Windows script checks passed 28 of 28, including four runs of each timing case. All four multilingual audits stopped during the geometry pass with the same Firefox process exit code. The reload did not prevent the crash.

On `11fd1d35` the standard worker stopped four times and the worker without Ion stopped three times. Both recorded native access violations. Disabling the optimiser did not prevent the crash. Both workers now keep standard Firefox settings and read the layout after fonts settle. The tags run together again with the explicit target-size assertion retained.

For a diagnostic comparison, set both `windows_firefox=true` and `compare_firefox_axe=true`. Both workers run the complete multilingual check. The first records axe rule timing. The second uses the same timing settings as the ordinary suite. Both must pass.

On macOS the same Preferences audit stopped in the Firefox module shipped with Playwright 1.65.1, including with axe 4.14.1. With Playwright 1.66.1 and the original axe 4.14.0, two consecutive local runs passed. This moves the test browser from Firefox 159.0 to 162.0.1. It does not identify the exact native instruction or establish that every browser build is unaffected. Use the matching Playwright base image for future container measurements. Earlier reports describe their original environments.

### Browser and recovery checks from 21 December 2026

With Bun 1.4.5, revision `7e1d3438` passed all 17 jobs in the full CI run and all 17 in the quick benchmark run after two macOS jobs could not obtain runners on the first attempt. A separate Windows push check timed out in three cases before passing on a repeat. The browser matrix reported problems with first sync, a remote cursor preference, a studio sign-in, server interruption, clipboard transfer, offline recovery and opening a second editor. A passing local example on macOS does not qualify another platform.

The separate combined source at `7543dd2e` passed 50 live copies and 200 server crashes on Linux arm64 with one CPU, 1 GiB and no swap. The standard layout kept up to 16 distinct marker edits per paragraph. The final counts were 11,791 and 15,090 acknowledged markers respectively, with none missing. The one-block-per-edit 200-crash control passed on macOS arm64 without the container limit at `7e1d3438`. These are separate workloads. They predate the browser changes.

### Release evidence from 16 December 2026

**v0.1.2 remains on hold.** With Bun 1.4.5, revision `3ba7fd31` passed all 17 full CI jobs and all 17 hosted benchmark jobs. Each system measured 73 quick scenarios. Quick checks exercise the workflows without qualifying reference timings. Each of the three systems completed 200 restarts and five live copies without a missing acknowledged marker.

The application and browser tests on that revision are identical to `63d0f296`. Its separate browser and Tour run passed 61 of 71 jobs, including two preparation jobs. The remaining ten jobs reported 11 failing cases. Counts include the fresh-clone journeys.

| System  | Jobs passed | Cases passed | Cases failed | Skipped |
| ------- | ----------: | -----------: | -----------: | ------: |
| Ubuntu  |    21 of 23 |        1,092 |            2 |     359 |
| macOS   |    21 of 23 |        1,100 |            2 |     351 |
| Windows |    17 of 23 |        1,087 |            7 |     359 |
| Total   |    59 of 69 |        3,279 |           11 |   1,069 |

- Ubuntu still needs the French project list and the typing readout check.
- macOS still needs the A4 selector in the issued PDF journey and the second match in the 2,000-page search Tour.
- Windows still needs editor attachment, offline navigation, synchronisation before focus checks, the accessibility audit, the 50-page paste, server restart during the showcase and the fresh-clone reset journey.

Preserve each original failure when investigating a later run. A missing control during setup leaves the behaviour beyond that step unverified. Recheck the [reference budgets](benchmarks.md#budgets) and [packaged runtime](desktop.md#pre-tag-unsigned-release-checklist) before selecting a release commit. The earlier results below apply only to the revisions named.

### Release evidence from 14 December 2026

**v0.1.2 remains on hold.** On source revision `8dfe69ef` with Bun 1.4.5, full CI and quick benchmarks each passed 17 jobs. The separate browser and Tour matrix passed 59 of 71 jobs. Across Ubuntu, macOS and Windows it recorded 3,257 passed cases, 15 failures and 1,069 skips. Both delayed IndexedDB write checks during web updates ran without a reported failure on all nine browser and system pairs. The matrix still reported problems with imports, recovery messages, synchronisation, navigation and the Tour.

The quick benchmark checked five live copies per system. It did not establish recovery across 50 copies or judge reference performance budgets. Treat [import isolation](#file-import-isolation), [recovery](benchmarks.md) and the [packaged runtime](desktop.md#pre-tag-unsigned-release-checklist) as open. No installer or rehearsal result from an older revision qualifies this source.

## Manual screen-reader audit checklist

Automated `@axe-core/playwright` checks (`wcag2a`, `wcag2aa`, `wcag21aa`, `wcag22aa`) run in `e2e/interface/` (`ux-maturity.e2e.ts`, `surfaces-a11y.e2e.ts`, `smart-palette.e2e.ts`, `book-format-bar.e2e.ts`, `demo-stage.e2e.ts`, `showcase-controls-and-resilience.e2e.ts`, `clean-workspace.e2e.ts`), `e2e/rundown/axe.e2e.ts` and `e2e/i18n/rtl-and-locales.e2e.ts` (`en`, `ar` Light & Dark, `fa` Light & Dark, `fr`, `es` and `200%` zoom) across Chromium, Firefox and WebKit, and `palette.dom.test.tsx` / `smart-palette.e2e.ts` assert `aria-activedescendant`, polite live-region announcements and focus restoration. Automated checks do not substitute for assistive-technology users; when auditing manually with VoiceOver (macOS Safari) or NVDA (Windows Firefox/Chrome), verify:

1. **Command palette (`Ctrl+K` / `⌘K`):** opening moves focus to the `Commands` combobox; `ArrowDown` / `ArrowUp` reads each highlighted option's label, live state (`On` / `Off`), shortcut or disabled reason via `aria-activedescendant`; `Tab` announces the active scope button (`All`, `Commands`, `Settings`, `Go to`, `Scripts`); toggling a `Settings here` switch speaks the polite confirmation without losing focus; `Escape` closes in one press and returns focus to the editor or previous control.
2. **Inline numeric prompts (`Lines per page`, `Read rate`, `Target length`):** the prompt label is read as the input's accessible name, pre-filled values (such as from `lines 52`) are announced as selected, and submitting announces the updated figure and `Undo` action in the status live region.
3. **Regions and panels:** `F6` / `Shift+F6` cycles regions cleanly, direct jumps (`Scenes`, `Comments`, `Checks`, `Preferences: …`) land focus inside the target panel or heading, and closing dialogs or panels returns focus to its opener.

## Writing a test

- Write the test first and watch it fail for the reason you expect.
- Assert exact values. A test that cannot fail is not a test.
- Never weaken, skip or delete a test to make the gate pass. `test.skip`, `test.only` and `test.todo` are not committed. The one exception is a long run that an environment variable switches on, such as `test.skipIf(process.env.MANENT_AGED !== "1")`.
- A test that needs a temporary folder uses `createTempTrees` from `@manent/testkit`, which removes what it made.
