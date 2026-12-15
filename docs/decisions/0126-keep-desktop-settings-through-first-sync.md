# 0126. Keep desktop settings through first sync

- Date: 2026-12-14
- Status: Accepted
- Decided by: engineering lead

## Context

A desktop could save a snapshot before recording that the cloud was about to take over. After a stop between those writes it could accept a setting locally and then send the earlier snapshot. A second gap arose after the switch. The node could confirm a setting that only a running process held. Closing the app lost it.

One person can also reopen a window and start their request numbers again. A lost receipt for the previous window must not turn a repeated request into a new change or refuse a different window’s choice.

## Options considered

- Saving settings as ordinary edits would bypass the authority’s checks. A setting remains a request.
- Waiting for the window to send the request again cannot recover a window’s memory after it closes.
- A key paired with different snapshot bytes can match an earlier server receipt. A device identity on its own cannot distinguish the new window’s journal.
- Store the transfer state and pending requests durably, then correlate responses with the original journal. Chosen.

## Decision

Keep the first transfer key, snapshot, workspace and change of authority in one records transaction. Let pending writes reach the log first. A paired transfer keeps its key and bytes across retries. An earlier snapshot with no authority marker can start a fresh transfer only from a known studio, with the same placement and exact evidence of its contents in the local document. Use a different key. When the receiving server already has a transfer under another key it can decline the new one without overwriting either copy. Leave uncertain copies on the device.

The desktop records store moves to version 3 on a copy of the previous store. Hold settings in arrival order until they are in the first upstream journal. A later cumulative acknowledgement cannot cross a request the device could not keep. The hand-off transaction retires request payloads after copying and preserves the mapping from upstream positions to window sequences. A retry can resume after a matching prefix. A different journal stays intact.

A desktop window appends its journal UUID to `SET` under the `journalId` tag and recognises the same identity on a refusal. Reconnecting keeps that UUID. A new memory store uses a new one. The device identity, handshake and ordinary untagged frames retain their earlier form. The simulated slow connection delays transmission after journalling, in the original order.

## Consequences and trade-offs

The device needs space to copy the store and hold first-transfer requests. A previous build keeps its previous store. Its copy cannot contain changes made only in the newer one. Older windows without a journal identity cannot offer the same distinction between resends and fresh requests.

## Revisit when

Window journals become persistent, or the authority offers idempotent setting receipts independent of the lifetime of a journal.
