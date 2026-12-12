# 0114. Fail benchmark runs on observed loss

- Date: 2026-12-12
- Status: Accepted
- Decided by: engineering lead

## Context

A short shared-runner power-cut check reported missing markers while the job succeeded. Short runs make no reference timing claims, so the harness intentionally leaves their budget verdicts unset. The deterministic baseline also omits server workloads. Neither policy should let a recorded loss pass.

## Options considered

Applying every timing budget to every host would make results depend on unrelated load. Relying on the median loss could overlook an isolated incident. Discarding a suspect copy or repeating a cut would remove evidence.

## Decision

Direct runs, merges and comparisons reject any measured non-zero raw sample of `acked_lost` or `changes_lost`, even in quick mode or when no baseline row exists. Preserve the raw measurements, timing rules and budget verdicts. Keep the recovery criterion as the number of distinct ledger markers missing from at least one copy. Include anonymous counts in cut order to help identify when a discrepancy first occurred.

## Consequences and trade-offs

A report may retain a `no_budget` verdict while the command exits unsuccessfully. A missing marker demands investigation of the ledger, storage, file capture and reader. It does not prove that a live database lost a committed edit. A void or unmeasured scenario still supplies no assurance.

## Revisit when

Revisit the evidence recorded if protocol acknowledgements can be correlated with individual test markers without changing the workload.
