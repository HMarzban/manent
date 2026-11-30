# 0093. Bun 1.4.5 toolchain, zero-redundancy CI split and on-demand E2E and benchmarks

- Date: 2026-12-01
- Status: Accepted
- Decided by: project owner and engineering lead

## Context

Decisions 0004 and 0077 pinned Bun 1.4.4, kept `bun run verify` as the single local gate, and fanned out five parallel CI jobs. Measured pull-request runs on GitHub-hosted `ubuntu-24.04`, `macos-26` and `windows-2025` runners exposed several compounding redundancies:

- Duplicate `push` and `pull_request` triggers in `.github/workflows/ci.yml` fired 19 × 2 = 38 jobs on every branch push alongside 3 jobs in `.github/workflows/bench.yml` (41 jobs total, 75–90 minutes wall clock even on documentation-only commits).
- `verify` repeated `verify:checks` across three operating systems after `checks` had already passed, downloaded Chromium on all three systems solely for three headless-Chromium benchmark test files (`bench/test/client-scenarios.test.ts`, `bench/test/typing-bench.test.ts` and `bench/test/driver.test.ts`), and executed `apps/web/test/build.test.ts` with 11 separate `buildWeb()` runs inside one test file.
- `apps/web/build.ts` ran nine times across the E2E matrix and four times across `.github/workflows/release.yml`. `tools/desktop/build.ts` staged the web bundle, two cloud bundles and the seed sequentially, and `.github/workflows/desktop.yml` repeated all of them twice (`0.0.1` then `0.0.2`). `tools/demo/seed-check.ts` ran its two independent seeds sequentially.
- `e2e/demo/fresh-clone-demo.e2e.ts` (~21 minutes) ran serially inside the `demo` Tour matrix, and two shared-VM frame-budget checks (`e2e/editor/budgets.e2e.ts` and `e2e/editor/remote.e2e.ts`) added timing noise on multi-tenant runners alongside functional browser tests.

## Options considered

- **Keep a single monolithic automatic `ci.yml` and raise concurrency or timeouts.** Rejected: wastes runner capacity on documentation and work-in-progress commits, retains duplicate builds, and leaves browser queues blocking rapid pull-request feedback.
- **Drop or weaken tests to shorten pull-request latency.** Rejected: violates the repository's verification standard and breaks the single-command local gate (`bun run verify`).
- **Upgrade cleanly to Bun 1.4.5, eliminate internal build and test redundancies, keep `bun run verify` as the full local gate, slim automatic `ci.yml` to a zero-browser fast gate with a permanent `ci-gate` aggregator, and move E2E and benchmarks to on-demand workflows with single-build artifact reuse and sharding.** Chosen.

## Decision

Extend decisions 0004 and 0077 as follows without altering historical records or historical benchmark data:

- **Bun 1.4.5 toolchain:** Pin `packageManager` to `bun@1.4.5`, `@types/bun` to `1.4.5`, all workflow files, local bootstrap and preflight scripts (`tools/demo/ensure-bun.sh`, `tools/demo/preflight.ts`), and the benchmark tier base image (`oven/bun:1.4.5@sha256:3aa040e5445efa09d75bb428a64ba50db13e2b3ac9b6b0c7f145615f62b2ee18`).
- **Local gate and code-level redundancy cuts:** Preserve `bun run verify` as the full local gate (`verify:checks` then full `test:unit` with `--no-orphans`). Add `test:unit:ci` (excluding `bench/test/client-scenarios.test.ts`, `bench/test/typing-bench.test.ts` and `bench/test/driver.test.ts` so CI `verify` needs no browser), `test:bench:client` (running those three headless-Chromium benchmark test files), and `test:changed` (`bun test --parallel --changed=origin/main`). Memoise `apps/web/test/build.test.ts` to one lazy shared production build and one lazy shared test build (11 builds down to 2, strictly read-only per test). Parallelise the two seed children in `tools/demo/seed-check.ts` and the web, cloud and seed staging steps in `tools/desktop/build.ts` via `Promise.all`, accept `MANENT_PREBUILT_WEB_DIR` in both `tools/desktop/build.ts` and `tools/build-server-release.ts`, and extend `tools/e2e-parallel.ts` for single-engine N-shard local runs (`--engine=chromium --shards=4`) on isolated ports.
- **Zero-redundancy workflow split:**
  - `.github/workflows/ci.yml` (automatic fast gate): triggers only on `pull_request` (`opened`, `synchronize`, `reopened`) and `push` to `main`, with unified concurrency `ci-${{ github.head_ref || github.ref }}`. `checks` runs the seven static checks, classifies changed paths (`run_code`, `run_clone`, `run_site`) and runs `tools/test/site.test.ts` when `site/**` changes; `verify` (`needs: checks`) runs `test:unit:ci` with zero browsers (Ubuntu on pull requests; Ubuntu, macOS and Windows on `main`, with `--smol` on Windows); `clone` runs only when install or boot files change on pull requests (all three systems on `main`); and `ci-gate` (`if: always()`) aggregates them as the sole required branch-protection check.
  - `.github/workflows/e2e.yml` (manual on-demand): runs zero automatic jobs on pull-request commits; triggers via `workflow_dispatch` (`browser`, `os`, `include_demo`, `shards`), pull-request labels `ci:e2e` (Linux Chromium, 4 Playwright shards) and `ci:full-matrix` (3 systems × 3 browsers + `demo`), and a nightly `schedule` on `main`. Builds `apps/web/dist` once per run (excluding `**/*.map`), runs sharded E2E excluding the two shared-VM frame-budget checks, and runs `seed-check` ahead of standalone `fresh-clone-demo` plus 3-shard `demo` Tour (`1/3`..`3/3`).
  - `.github/workflows/bench.yml` (manual on-demand): triggers via `workflow_dispatch` (`os: linux | all`), pull-request labels `ci:bench` and `ci:full-matrix`, and a weekly `schedule` on `main`. Linux `deterministic` runs headless `test:bench:client`, the two shared-VM frame-budget E2E checks (`e2e/editor/budgets.e2e.ts` and `e2e/editor/remote.e2e.ts`) and `--quick` benchmark comparison; macOS and Windows `works` run only when `os == 'all'` or scheduled.
  - `.github/workflows/desktop.yml` and `.github/workflows/release.yml`: run `desktop:check` before `desktop:build`; restrict pull-request desktop smoke to Linux (keeping 3-OS `0.0.1` → `0.0.2` verification on `main`, manual dispatch and `ci:full-matrix`) while reusing staged web and seed assets between versions; and gate `release.yml` with a fast `preflight` (`verify:checks` + `desktop:check`) followed by one shared `web` build artifact reused by parallel 3-OS desktop `build` and 6-target `server` jobs.

## Consequences and trade-offs

- Automatic pull-request feedback shrinks from 41 jobs across three operating systems to 1 job (~20–30 seconds) on documentation or `site/` changes and 2–3 Linux jobs (~2–4 minutes, zero browsers) on code changes, while preserving exact E2E, Tour, benchmark and release parity on demand and on scheduled runs.
- Because E2E and benchmarks no longer run automatically on pull-request commits, contributors trigger `ci:e2e`, `ci:full-matrix` or `ci:bench` (or `workflow_dispatch`) before merging browser- or performance-sensitive work; the nightly `main` E2E schedule and weekly benchmark schedule bound any missed regression window.
- Workflow invariants remain pinned by both `tools/test/ci-workflow.test.ts` and `bench/test/compare.test.ts`.
- Measured post-change CI timings across all five modes (documentation PR, code PR, manual `ci:e2e`, manual `ci:full-matrix` and manual `ci:bench`) are not yet measured at the time of this initial record and will be recorded below once live workflow runs complete.

## Revisit when

- Single-runner Ubuntu `verify` exceeds 8 minutes (introduce `bun test --shard` with merged `--timings`), post-merge E2E regressions recur on `main` (re-enable automatic `e2e.yml` on `push` to `main` while keeping pull-request pushes fast), or a Bun 1.4.5 defect blocks a supported system.
