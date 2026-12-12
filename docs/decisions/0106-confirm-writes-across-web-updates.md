# 0106. Confirm local writes across web updates and person switches

- Date: 2026-12-12
- Status: Accepted
- Decided by: engineering lead

## Context

The service worker can take control between a keystroke and the browser committing its journal entry. A person can also close a document or switch workspaces while the write is in progress. The outgoing session owns the only reliable signal that the edit is on the device.

## Options considered

An idle interval can expire before the write. Waiting for the server would prevent an offline switch. A single transaction for arbitrary queued edits could reorder a lease transfer or an acknowledgement.

## Decision

Keep the local save status of open and closing documents until the device confirms storage or the person explicitly chooses to leave without the edit. Check it at activation. A tab that is writing declines a peer’s reload. Refusal cancels a requested reload. A stalled switch stays on the script.

Only the single writer elected through Web Locks may share a strict IndexedDB commit across consecutive edits to one line. Start the first transaction immediately. Accept at most 32 edits and 1 MiB of combined updates while the first read is outstanding. Larger updates use a transaction of their own. Keep each journal entry, sequence and acknowledgement. Close the group before a journal read or another write. Independent stores and lease-based writers retain separate transactions.

## Consequences and trade-offs

A group shares the outcome of its commit, including a refusal. A retiring session can stay in memory while its store retries. A browser or operating system can still end the process before a pending write finishes. A successful local write does not guarantee delivery to another device.

## Revisit when

Review the grouping rules if more than one writer can hold a document or the journal uses a different leadership protocol.
