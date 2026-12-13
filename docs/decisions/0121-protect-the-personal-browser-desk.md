# 0121. Protect the personal browser desk

- Date: 2026-12-13
- Status: Accepted
- Decided by: engineering lead

## Context

A browser can hold demo accounts and a personal workspace in the same profile. A demo reset detected in another tab could discard the personal journal. Keeping only the journal risks sending its pending changes to a different studio.

## Options considered

Using the active demo marker alone cannot distinguish an older profile that forgot its studio from a first draft. Blocking every connection prevents a writer from syncing a new script. Exporting every locally visible project after a session ends could include work the person can no longer access.

## Decision

Keep the personal journal and its studio association separate from the disposable demo. Recheck the association before connecting or uploading. For an initially unseeded server, distinguish the server origin and whether it serves the demo route. Do not treat these local identifiers as authentication. A first connection with no marker requires evidence of local creation and no sign of earlier participation at a server.

Keep a personal desk offline when its earlier source cannot be established. Allow the writer to back up a personal script only after checking ownership, creation records, current access conditions and equality between the saved state and the visible document. Check again after the read. Keep the ordinary restriction on expired sessions. Explicit browser clearing remains available.

If a command list opens asynchronously, retain input only for the person and script that opened it. Discard the pending command if ownership or focus changes.

## Consequences and trade-offs

To recover from an unknown studio, export the saved personal projects and open them in a fresh browser profile. Two unseeded deployments using the same origin and response mode cannot be distinguished. A request already accepted by a server cannot be withdrawn. Browser storage can still be cleared or evicted.

## Revisit when

Revisit if studios provide a stable independent identity or a server can validate the association with each write.
