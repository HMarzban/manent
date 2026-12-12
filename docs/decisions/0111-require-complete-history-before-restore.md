# 0111. Require a complete history before restoring a draft

- Date: 2026-12-12
- Status: Accepted
- Decided by: engineering lead

## Context

Quarantine moves a damaged log row out of the set that a reader can replay. The remaining rows can all have valid checksums. Independent edits by another writer can apply even when an earlier edit is absent. A partial document could therefore be offered as a complete historical version and overwrite the current script.

## Options considered

Checking only the checksums misses a removed row. Checking only unresolved edits misses independent writers. Keeping an additional replay cache across multiple versions risks reusing a checkpoint that has changed.

## Decision

For a requested log position, start from a verified checkpoint or the beginning. Require each following sequence through the requested position and check that the document has no unresolved updates. Decline an incomplete ordinary version for reading, comparison, naming, snapshotting or restoration. Keep the deliberate safety copy made before healing, which records the remaining readable state.

Both inline and background checkpoint producers check sequence continuity and dependencies before storing a new checkpoint. Keep an earlier verified checkpoint that already covers the missing row. Discard a partial working copy. Release a version’s pin only after its snapshot transaction commits. Leave live healing, acknowledgement, scheduling, file formats and database durability unchanged.

## Consequences and trade-offs

A gap may keep history unavailable until a verified base covers it or the log starts afresh. The guard cannot identify all incomplete snapshots or checkpoints produced by earlier software when their digests match their contents. Preserve independent copies when recovering a damaged store.

## Revisit when

Review if stored checkpoints gain independent proof of complete coverage or if the recovery protocol can certify the missing range.
