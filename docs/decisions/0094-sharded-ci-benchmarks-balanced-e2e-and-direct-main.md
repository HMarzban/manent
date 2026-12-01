# 0094. Sharded CI benchmarks, balanced 6-shard E2E and direct-to-main workflow

- Date: 2026-12-01
- Status: Accepted
- Decided by: project owner and engineering lead

## Context

Decision 0093 upgraded the toolchain to Bun 1.4.5, split automatic CI from manual E2E and benchmarks, and cut build and test redundancies without weakening the local gate. Live runs after Decision 0093 exposed three remaining operational bottlenecks and one workflow change:

- Running all 71+ scenarios of `bun run bench --tier ci-shared --quick` serially on one 4-vCPU GitHub-hosted runner still exceeded the 60-minute job ceiling (run `46537030978`), even with `MANENT_BENCH_SEED_DIR` reuse, because `bench/crdt/rebuild-{size,time}.bench.ts` rebuilt 12,000-session aged scripts uncached (~13 minutes each), `bench/server/rebuild-stall.bench.ts` ran five 100,000-row iterations in `--quick` mode (~23 minutes), and `search.bench.ts` seeded the heavy workspace (~20 minutes).
- Wrapping aged CRDT fixtures in `cached(...)` without an explicit `clientId` assigned a random 32-bit `clientId` on load, causing `rebuildDoc` to encode 4–5-byte Yjs varints instead of 2-byte varints and inflating `crdt.rebuild-size` `bytes_ratio_after` by ~15 % (`5.86` → `6.75`), which surfaced on the first complete 6-shard `compare` run (`46611843200`).
- Hashing `packages/crdt/**` in `.github/workflows/bench.yml` and `.github/workflows/ci.yml` invalidated every corpus cache when only a unit test changed (`packages/crdt/test/convergence.test.ts` in `7920acbd`), and a cold `server.rebuild-stall` build on Shard 1 (`aged-2000-400x150-s7`) then exceeded a 45-minute shard ceiling before `actions/cache@v4` could save the warmed fixture (run `46630918296` on `c5ca255e`, where cold Shard 4 `crdt.rebuild-size` finished in `40m 59s` while Shard 1 cancelled at `45m 15s`).
- Playwright's 4-way alphabetical sharding in `.github/workflows/e2e.yml` placed both `e2e/interface/showcase-*` and `e2e/offline/sentences.e2e.ts` in Shard 3 (`17m 45s` vs `3m 41s` in Shard 2), skewing `ci:e2e` wall-clock latency.
- Day-to-day repository maintenance runs under a single-branch model with local `bun run verify` gating every commit; opening and merging pull requests for routine maintainer and AI-agent commits added turnaround overhead without extra signal beyond local verification and `main` CI.

## Options considered

- **Raise single-runner benchmark timeouts past 60 minutes or drop slow scenarios from CI.** Rejected: hides real regressions, leaves `bench.yml` fragile on multi-tenant runners, and breaks parity with `bench/baseline.json`.
- **Keep one shared `bench/corpus/cache` key across parallel benchmark shards.** Rejected: fast shards write a partial cache key before slower shards finish generating aged fixtures, causing repeated cache misses on the heavy shards.
- **Shard `bench.yml` deterministically with `bench merge`, scope corpus cache hashes to `src/**` with 60-minute cold-cache headroom, cache aged fixtures with deterministic `clientId`, balance `ci:e2e` to 6 shards, and push verified commits directly to `main`.** Chosen.

## Decision

Extend Decision 0093 without rewriting historical records or historical benchmark data:

- **Round-robin sharded CI benchmarks and deterministic cached compaction:** Add `bench/shard.ts` (`parseShard`, `selectShard`, `mergeResultFiles`), `--shard <k>/<n>` on `bun run bench` and `bun run bench merge <out> <parts...>` (pinned by `bench/test/shard.test.ts`). Shard `.github/workflows/bench.yml` 6-way on Linux `deterministic` (`--shard 1/6..6/6`, 60-minute ceiling to cover cold aged-fixture builds, shard-scoped cache key `bench-corpus-cache-d6-<shard>-...`) followed by `compare` (`bench merge` then `bench compare bench/baseline.json`), and 4-way on macOS and Windows `works` (`--shard 1/4..4/4`, 60-minute ceiling, shard-scoped cache key `bench-corpus-cache-w4-<shard>-...`). Scope corpus cache `hashFiles` in both `.github/workflows/bench.yml` and `.github/workflows/ci.yml` to `packages/crdt/src/**` and `packages/schema/src/**` so test-only edits never invalidate cached aged fixtures. Wrap aged scripts in `bench/crdt/rebuild-{size,time}.bench.ts` with `cached(...)` while passing explicit deterministic `clientId: options.sessions + 2` (`GENERATOR_CLIENT_ID + options.sessions + 1`) to `rebuildDoc` (pinned by `bench/test/crdt-rebuild.test.ts`), trim `--quick` samples in `bench/server/rebuild-stall.bench.ts` from 5 to 1 (leaving `standard` and `full` unchanged at 40 × 5 = 200 samples), run `bench/test/client-scenarios.test.ts` serially on 4-vCPU CI (`AT_ONCE = 1`), and refresh `bench/baseline.json` across all 31 deterministic `ci-shared` scenarios on Bun 1.4.5.
- **Balanced 6-shard `ci:e2e` and nightly E2E:** Raise `.github/workflows/e2e.yml`'s default `workflow_dispatch`, `ci:e2e` and nightly `main` shard count from 4 to 6 (keeping `ci:full-matrix` at 4 shards per OS × browser) to separate `e2e/interface/showcase-*` from `e2e/offline/sentences.e2e.ts` while preserving exact `420 + 2 = 422` E2E parity and `3 + 32 + 31 + 31 = 97` Tour parity.
- **Direct-to-`main` verified commits:** Maintainers and AI agents run `bun run verify` locally and push verified commits directly to `main` without opening pull requests (`AGENTS.md`). External contributors may still open pull requests; `.github/workflows/{ci,e2e,bench,desktop}.yml` keep their `pull_request` triggers and `ci:*` labels intact.

## Consequences and trade-offs

- Every `bench.yml` Linux shard completes cold-cache fixture builds within its 60-minute ceiling and runs rapidly once `bench-corpus-cache-d6-*` is warm, `bench merge` + `bench compare` verifies all 31 deterministic baseline scenarios on every run without random `clientId` drift, and `ci:e2e` distributes its slowest suites across separate runners.
- Pushing directly to `main` removes pull-request turnaround for verified changes while placing strict reliance on running `bun run verify` locally before every push and dispatching `e2e.yml`, `desktop.yml` and `bench.yml` ahead of releases.
- Workflow and sharding invariants remain pinned by `tools/test/ci-workflow.test.ts`, `bench/test/compare.test.ts`, `bench/test/shard.test.ts` and `bench/test/crdt-rebuild.test.ts`.

### Measured results

Measured on GitHub-hosted `ubuntu-24.04` (4 vCPU, Bun 1.4.5, `ci-shared` `--quick`, Linux-only `workflow_dispatch`, 6-way sharded `deterministic`; `works` skipped on `os: linux`; `ci-shared` compares deterministic counts/ratios against `bench/baseline.json` and never judges wall-clock timing budgets):

| Run / mode                                                  | Measured                                                                                                                                                                                                                   | Conditions and verdict                                                                                                                                                                                        |
| ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cold-cache diagnostic `46630918296` (`c5ca255e`, 45m limit) | `client-scenarios` `15m 33s`; shards `2/3/5/6` `8m 59s` / `4m 56s` / `6m 33s` / `22m 11s`; cold Shard 4 `40m 59s` (`crdt.rebuild-size` `2,081.6 s`, saving `2.1 MB` cache); cold Shard 1 cancelled at `45m 15s`            | `compare` skipped because cold Shard 1 `server.rebuild-stall` exceeded 45 m (`> 35.9 m`) after `packages/crdt/test/convergence.test.ts` busted `packages/crdt/**` (`f76f8996`)                                |
| Clean 6-shard `bench.yml` `46639232619` (`f76f8996`, 60m)   | `client-scenarios` **`19m 30s`**; shards `2/3/4/5/6` (warm) **`6m 25s` / `5m 41s` / `6m 45s` / `4m 25s` / `22m 18s`**; cold Shard 1 **`50m 56s`** (`server.rebuild-stall` `2,431.5 s`, saving cache); `compare` **`14 s`** | **100% pass:** `bench merge` pooled **`73` scenarios** (`63` measured, `0` could not finish, `10` not measured, `0` void); `bench compare` exited `0` with `0` regressions across all `31` baseline scenarios |

Observed limits: cold-cache builds of `aged-2000-400x150-s7` (`server.rebuild-stall`, `40m 31.5s` cold vs `1m 49.4s` warm in `46611843200`) and `aged-120-12000x...` (`crdt.rebuild-size`, `34m 41.6s` cold vs Shard 4 `6m 45s` total warm) rely on `bench-corpus-cache-d6-*` staying warm across `packages/crdt/src/**`-invariant commits; macOS and Windows 4-way `works` shards were not exercised in `46639232619` (`os: linux`) and remain verified on `os: all` / weekly schedule runs.

## Revisit when

- Any warm `bench.yml` shard exceeds 35 minutes (or a cold shard approaches 55 minutes) on `ubuntu-24.04` (split `search.bench.ts` or increase shard count), `e2e.yml` shard skew returns as new specs land, or team size grows to require mandatory pull-request review before landing on `main`.
