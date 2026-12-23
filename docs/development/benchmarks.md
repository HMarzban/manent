# Benchmarks

The benchmark suite in `bench/` measures the page engine, typing, the CRDT and the server. It ships with the code so anyone can run it on their own machine.

> [!NOTE]
> Published benchmark results live in [docs/benchmark/report.md](../benchmark/report.md) with raw unedited JSON under `docs/benchmark/runs/` (17 clean runs across commits `a44b0bc8`, `bf863fb8` and `eced8d43`, alongside macOS, Windows and Linux desktop smoke results). Read its Method, Limits of the method and Not measured sections alongside any figure; a figure from your own run describes your machine, your Bun and that run only.

## Run it

```sh
make bench                                # or: bun run bench — every scenario across the six tiers
bun run bench --tier D-small              # one reference tier
bun run bench --filter engine-120         # only the scenarios whose path contains the text
bun run bench --quick --filter history    # one process each, fewer samples, nothing judged
bun run bench --tier ci-shared --quick --shard 1/6  # one deterministic round-robin shard
bun run bench merge bench/results/merged.json bench/shards/*/*.json  # combine disjoint shard results
bun run bench fetch-traces                # download the locked editing traces once
bun run bench publish bench/results/*.json # copy clean runs to docs/benchmark/runs/ and regenerate report.md
```

| Option or variable           | What it sets                                                                                                                                                                                                                                                       |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `--tier <name>`              | The reference tier to run (`host`, `D-modest`, `D-typical`, `D-small` or `ci-shared`); overrides `MANENT_BENCH_TIER`                                                                                                                                               |
| `--throttle <1\|4\|6>`       | Processor slowdown for client typing scenarios on `D-modest`; overrides `MANENT_BENCH_THROTTLE`                                                                                                                                                                    |
| `--shard <k>/<n>`            | Runs the 1-based round-robin slice `k` of `n` scenarios (`bench/shard.ts`) so heavy runs balance across parallel CI runners                                                                                                                                        |
| `--quick`, `--full`          | The mode: `quick` runs one process per scenario, takes fewer samples and judges nothing; `standard` is the default; `full` takes the most samples and is the only mode in which the soaks' rows judge                                                              |
| `--prove`                    | Runs each scenario that has a budget row with a wait added inside every sample, and reports a row that could not fail                                                                                                                                              |
| `merge`, `report`, `publish` | Subcommands: `merge <out> <parts...>` combines disjoint shard result files; `report [files...]` writes Markdown to stdout; `publish <files...>` copies clean non-quick (or proof) JSON runs into `docs/benchmark/runs/` and regenerates `docs/benchmark/report.md` |
| `MANENT_BENCH_TIER`          | The machine class the run is recorded as: `host` (the default), `D-modest`, `D-typical`, `D-small` or `ci-shared`                                                                                                                                                  |
| `MANENT_BENCH_THROTTLE`      | The processor slowdown a client scenario applies: 1 (the default), 4 or 6                                                                                                                                                                                          |
| `MANENT_SOAK_MINUTES`        | Overrides the client and server soak duration in minutes (defaulting by mode: 1 in `quick`, 10 in `standard`, and 120 client / 480 server in `full`); forwarded into Docker tier containers                                                                        |

Each run prints its tier, slowdown and mode, and how many scenarios were measured, could not finish, were not measured or were void. It writes one JSON file to `bench/results/` (not tracked) recording the commit, Bun's version, the platform and, for each metric, its unit, the number of samples, p50, p95, p99 and max, with a bootstrap interval for each percentile. A mean is never reported. A timing run first checks that the machine is quiet; on a busy machine the scenario is recorded as void, not measured. Docker tier images (`manent-bench:<hash>`, keyed by `bun.lock` and `HEAD` in `bench/tiers/orchestrate.ts`) are reused across runs at the same commit, so remove the cached image with `docker rmi` when iterating on uncommitted edits before a commit.

## Scenarios

For `server.durability`, three editors make a separate change every 5 ms while writing is active. A fresh reader checks every acknowledged marker after each of 200 kills. Standard mode uses up to 16 lines per paragraph. Quick and full modes keep one marker per block. The independent `bun run test:durability` continues using one block per edit and verifies final agreement and database integrity. Each benchmark result includes `marker_lines_per_block`, `kill_acknowledged` and `kill_missing`. The zero-loss budget uses the union of missing markers across all kills.

For `server.power-loss`, run the standard recovery check and the original structural control separately.

```sh
bun run bench --tier D-small --filter server/power-loss/power-loss.bench.ts
bun run bench --tier D-small --full --filter server/power-loss/power-loss.bench.ts
```

Both take 50 live copies with three editors on 5 ms timers. Each marker is a separate edit. Standard mode starts a new paragraph every 16 markers per editor and checks exact lines. Full mode creates and checks one block per marker. Quick mode uses the original layout for five copies. The result records the limit as `marker_lines_per_block`. Older results use one block per marker. Compare runs with the same layout. A standard pass leaves the large block count untested.

The original writer must stay alive throughout. A fresh server opens each copy and has 30 seconds to deliver a live view. Any missing acknowledged marker breaks the zero-loss budget, even if later copies contain it.

| Folder                     | Scenarios                                                                                                                                                                              |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `bench/client/`            | `pagination-engine-120`, `-400`, `-2000`: laying out a script of that many pages; `typing-120`, `typing-2000` and `paste-50` in the real editor                                        |
| `bench/client/history/`    | `history.compare.120`, `history.compare.2000`: comparing two versions 400 edits apart, as Version history does                                                                         |
| `bench/client/production/` | `production.lock`, `production.issue`: locking a 120-page script and issuing a revision; `production.marks`: revision marks per keystroke, twelve revisions in                         |
| `bench/crdt/`              | `crdt.rebuild-size`, `crdt.rebuild-time`: an aged script's size against its text, and the time to rebuild it                                                                           |
| `bench/server/`            | `server.durability`, `server.power-loss`, `fanout`, `join-storm`, `persistence`, `push-cost`, `rebuild-stall`, `room-memory`, `soak`, `prompter.staleness`, `rundown.w4`, `rundown.w5` |
| `bench/server/history/`    | `history.list.first_page`: the first page of 5,000 thinned versions; `history.version.2000`: the version a session leaves; `history.restore.120`, `.2000`                              |
| `bench/demo/`              | `demo.seed`: the seeds of `make demo`, from an empty data folder to the end of the large workspace's background seed                                                                   |

A scenario is a `*.bench.ts` file whose default export is a `Scenario` (`bench/harness.ts`): an id, a workload, how many processes to run and a `run()` that returns measurements. Timing scenarios run in five or more fresh processes and pool their samples; counting scenarios run once. A scenario that cannot run on this machine says why and is recorded as not measured.

## Interpreting a run

The client driver suite and the Chromium frame checks run on separate Linux jobs. Both are required, so a driver interruption leaves the frame checks running and visible. The benchmark workflow installs all three locked engines and fetches the five hash-checked editing traces. Linux runs the sharded benchmark under a virtual display for headed spellcheck. A quick run exercises the workloads without judging reference timings. Inspect the raw scenario outcomes even when the job passes.

[Observed loss blocks the run](../decisions/0114-fail-benchmarks-on-observed-loss.md) in every mode. The command, merge and comparison paths check every raw sample of `acked_lost` and `changes_lost`, including when timing verdicts are `no_budget`. Reports remain available for investigation.

Quick and standard runs open a read transaction on each existing SQLite database with a write-ahead log before copying the live directory. The first read protects the required frames against log reuse while the original writer continues. Each cut records the number of databases covered in `cut_wal_read_marks`. A missing project read mark stops the run. This protection covers individual files present at enumeration. It provides no common transaction across databases or guarantee for files opened later.

Full mode keeps the original unprotected copy. A checkpoint and log reuse between the file reads can pair an older database with a newer log. A copy may pass SQLite integrity checks while missing a committed edit. Keep a discrepant copy for comparison with the source before attributing the difference to either storage or the copy. A fresh reader checks all markers acknowledged before that copy. Every cut has to complete. A killed process, a busy host or a missing measurement cannot establish durability.

Check that the same writer remains live before each copy and after each fresh read. The setup server deliberately restarts when sharing the script. The first observation establishes the writer identity. If the counts flatten, investigate forward progress and memory pressure even if the process is still present. Report a missing staging journal as an interrupted copy. Keep the original verdict even if a later run succeeds.

Read the raw `cut_*` samples in order. Each cut records the ledger count, absent marker count, distinct lines in the recovered view, highest server sequence seen by any writer (zero if unknown), cumulative rejected-event count and cumulative count of items put into recovery. These counts describe the run. A larger number of lines is not itself a regression, even if a manual comparison of two full reports flags the difference. The ledger advances when a writer has nothing waiting. Neither that signal nor the highest sequence proves a wire acknowledgement for a specific marker.

### Server memory evidence from 21 December 2026

On revision `7543dd2e`, the eight-hour test with 50 editors on Linux arm64, Bun 1.4.5, one CPU and 1 GiB recorded 46.46% growth in server resident memory between the first minute and the end. The hard limit was 30%. All editors agreed on the final text. This result predates the smaller document caches. A shorter replay can distinguish cache use from retained editor state, but only the full run can qualify the memory budget.

### Recovery and memory evidence from 16 December 2026

On `3ba7fd31` with Bun 1.4.5, the standard `server.durability` run completed 200 kills in a Linux arm64 container with one CPU, 1 GiB and no swap. All 200 fresh readers found every marker then acknowledged. The final ledger contained 13,771 markers. This used up to 16 separate writes per paragraph. The single-block controls remain separate.

An interrupted soak can return a successful command exit with `not_measured` in the result file. Check the source revision, tier, mode, limits, outcome and raw samples before recording a pass. A void run never started its workload. Neither a partial run nor a missing result establishes memory growth or final agreement.

## Budgets

`bench/budgets.json` holds a budget and a hard limit for each metric. Each area of the suite is judged on one reference machine class (`bench/tiers/tiers.ts`): the client, CRDT and corpus scenarios on `D-modest`, the server's on `D-small`, and the desktop and demo scenarios on `host`. The harness reads the file before a run and stops on a malformed row. A row is in force only on its area's tier, at no slowdown, outside quick mode and a proof, and a soak's row only in full mode; a metric with no row in force is `no_budget`. A run on a development machine runs under the tier `host` unless `MANENT_BENCH_TIER` says otherwise, so there only the desktop and demo rows judge.

A metric with a row in force is judged `pass`, `over_budget` or `hard_fail`. A percentile of a timing sampled more than once in a process is judged on its interval: only when the whole interval lies under the budget, or over it, is it decided, and otherwise it is `inconclusive`, as it is with too few samples. A run exits with failure on recorded loss, when a scenario could not finish, when a proof finds a row that cannot fail, or when an unfiltered run finds a budget row with no scenario. Published runs and verdicts live in [docs/benchmark/report.md](../benchmark/report.md).

The interface's hard limits, such as the time to open a popover, a panel or a screen, are checked by `e2e/interface/budgets.e2e.ts` in Chromium, as part of the end-to-end tests.

## Adding a scenario

1. Put a `*.bench.ts` file under `bench/corpus/`, `bench/crdt/`, `bench/client/`, `bench/server/` or `bench/demo/`.
2. Add its budget rows to `bench/budgets.json`. An unfiltered run fails if a budget row has no measured metric.
3. State the conditions of any figure you quote: machine, data, number of runs and what was not covered.
