# 0120. Prove which writes a replay shares

- Date: 2026-12-13
- Status: Accepted
- Decided by: engineering lead

## Context

A server can commit a push before a connection ends without its acknowledgement reaching the writer. A reorganisation may then leave that push in both the old log and a longer replay. A writer can also keep typing while the replay waits for a reply or the application restarts.

## Options considered

Matching visible text loses legitimate repetitions. Clocks alone can coincide for different content. Comparing a final document after applying both writes can hide a difference when the writer later deleted those characters.

## Decision

Validate the waiting edits against the original base. Consider only verified edits by the same person through an uninterrupted log. Allow intervening edits, including another device’s, to stay outside the comparison base. Require continuous client clocks, at least one insertion and exact recomposition of the raw waiting update from the proposed prefix and the remaining changes, including deletions. A trial copy must resolve the shared edits on its own. Advance only the comparison base. Keep the original acknowledgement and replay key.

After a restart, reconstruct the content at the recorded local sequence before merging later writing. If the earlier content cannot be reconstructed, keep the affected wording for review. On permanent refusal, store the recovered version before retiring the replay key or notifying listeners.

The first desktop transfer also has a boundary. Once the relay opens, offer it any window updates still waiting for local disk space. A cloud copy does not establish that the desktop has saved them.

## Consequences and trade-offs

The comparison takes an additional copy when the log and the waiting edits overlap. A gap or an unproved match leaves the ordinary merge in place. This proof applies only to updates that still share their original client clocks. It does not establish identity across separately authored copies. The storage and wire formats stay unchanged.

## Revisit when

Revisit if the protocol gains durable receipts that identify the original writes after reorganisation.
