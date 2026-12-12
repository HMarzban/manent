# 0108. Require storage receipts for forwarded edits

- Date: 2026-12-12
- Status: Accepted
- Decided by: engineering lead

## Context

One tab holds the local journal for a person and other tabs send their edits to it. While the device refuses a write, the sender may be the last surviving holder of that text. A new leader can announce a saved document before receiving the unsent edits.

## Options considered

Treating receipt of a message as proof of storage loses edits on refusal. Clearing a refusal on a general status change accepts unrelated writes. Blocking all editing during a storage retry prevents the writer from continuing or taking a copy.

## Decision

Retain each forwarded edit until a numbered success from the current leader covers it. Send receipts in order, with earlier writes confirmed before advancing. A refusal appears in the save status and leaves the text available for retry and handover. Send numbered replies only for successful writes. After a replay or an older leader’s refusal, check the journal entry or checkpoint as well. Require an open document from the sending tab before accepting its edits after an election. A duplicate message alone proves nothing about the first write. Keep the existing tab protocol and distinguish a local commit from server delivery.

## Consequences and trade-offs

Tabs retain unconfirmed changes in memory and may send them again after taking over. Closing all copies before a successful local commit can still lose those changes. A tab running older code may still use the previous receipt rules. A client shutting down must let local opens finish before closing the database without waiting indefinitely for an absent peer.

## Revisit when

Reconsider if each tab maintains a separate durable outbox or if receipt identities change.
