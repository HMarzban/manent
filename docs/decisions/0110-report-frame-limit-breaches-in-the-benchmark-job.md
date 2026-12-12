# 0110. Report frame limit breaches in the benchmark job

- Date: 2026-12-12
- Status: Accepted
- Decided by: engineering lead
- Supersedes the advisory treatment of shared-runner frame checks in [0093](0093-bun-145-zero-redundancy-ci-and-manual-e2e.md).

## Context

The benchmark workflow reported success when a Chromium remote-edit frame crossed its hard limit. A reader checking only the job outcome could miss the breach. A quick benchmark can also return without measuring a scenario.

## Options considered

A written reminder to inspect logs leaves the workflow result ambiguous. Increasing the threshold or filtering slow frames would change the question the check answers.

## Decision

Keep the existing measurements, frame assertions and workload. A non-zero frame check now makes the client job unsuccessful. Inspect the raw scenario list and distinguish missing measurements, void runs, limits and functional checks. Run the quick benchmark with all locked browsers, a Linux display for headed cases and the locked editing traces.

## Consequences and trade-offs

Shared runners vary. A breach requires investigation under known conditions, and a quick pass does not certify reference-tier performance. The job can spend longer preparing dependencies.

## Revisit when

Review once dedicated performance runners measure the same frame limits on every candidate.
