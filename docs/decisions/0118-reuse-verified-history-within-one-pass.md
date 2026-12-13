# 0118. Reuse verified history within one pass

- Date: 2026-12-13
- Status: Accepted
- Decided by: engineering lead

## Context

A large backlog of versions can become due for snapshots together. Replaying the same prefix separately for each version holds up the editor. The order of snapshots at an equal position also determines who receives credit for unchanged blocks.

## Options considered

A long-lived cache would need invalidation on repair, log replacement and checkpoint changes. Deferring snapshots without tracking their pins could leave versions without a readable base. Replaying every prefix independently repeats work even when the whole pass is synchronous.

## Decision

Process versions in log order, oldest first at a shared position. Reuse the complete document only inside the current synchronous maintenance pass for the same document and generation, advancing to an equal or later position. Prefer a newer covering checkpoint. Check the integrity, continuity and dependencies of every newly read range. Discard incomplete state. Exclude deliberate copies before healing from reuse.

Read the latest committed authorship and lock data for each snapshot. Release pins only after a successful commit. Destroy the working document at the end of the pass, including exceptional exits.

## Consequences and trade-offs

A pass retains one working document while it progresses. It does not recheck the prefix between consecutive versions. This relies on an immutable source journal during the synchronous pass. Existing snapshots keep the attribution they already recorded.

## Revisit when

Revisit before splitting a pass across event-loop turns or allowing concurrent replacement or quarantine of its source rows.
