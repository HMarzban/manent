# 0124. Check the receiving window before reporting a script ready

- Date: 2026-12-21
- Status: Accepted
- Decided by: engineering lead

## Context

An acknowledgement tells the sender the server has stored its edit. A receiving window may still be applying a reply in several parts, waiting for a frame or holding an edit during text composition. Even two windows sharing one connection can show different text at that instant.

## Options considered

Trusting the leading window would allow a second window to take an outdated snapshot. Applying every incoming edit immediately would interrupt composition. Waiting a fixed time would still leave a slow window exposed.

## Decision

Each window checks that the changes it has received have reached its copy before reporting **Synced** or local snapshot readiness. Keep the existing checks for acknowledgement and storage. A local snapshot can be ready while the cloud is offline. During a reconnect, publishing readiness must wait until all parts of the reply have been applied.

## Consequences and trade-offs

A reader can see **Syncing** with no outgoing edits. An export that checks local snapshot readiness may need to wait for composition to finish. The signal cannot cover edits that another window has yet to send or that the receiving window has yet to receive.

## Revisit when

A consumer needs a common server revision across several windows or a way to export at a specific point in the edit history.
