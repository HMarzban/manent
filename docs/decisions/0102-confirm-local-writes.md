# 0102. Confirm local writes before showing Saved

- Date: 2026-12-12
- Status: Accepted
- Decided by: engineering lead

## Context

A document could show **Saved** while a browser write was still pending. Navigating away at that moment could leave the most recent words out of the next export. The local writer in a clean workspace has no server session by design.

## Options considered

Waiting a fixed time before leaving would depend on device speed. Checking only for a storage refusal would miss pending writes. Requiring sign-in for every script would prevent a local writer from making a copy.

## Decision

Use the sync client’s saved flag for the document. Distinguish pending writes, confirmed storage and refusal. Keep server delivery separate. Allow the local person to export a saved script that originated on the device even when sign-in is unavailable. Keep the existing restrictions on other identities and unreadable documents.

## Consequences and trade-offs

The device status can change while the writer types. **Saved** describes the local copy. The server may still have changes waiting, and the browser may later clear its storage.

## Revisit when

Review when the device can guarantee completion of outstanding writes across navigation and shutdown.
