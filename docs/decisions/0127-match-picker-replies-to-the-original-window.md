# 0127. Match picker replies to the original window

- Date: 2026-12-15
- Status: Accepted
- Decided by: engineering lead

## Context

A file dialogue can finish after the window changes person or studio. The desktop also receives files directly from the operating system. Either event can arrive first, and the shell channel can have several listeners.

## Options considered

Binding the next response to the last click could assign an unrelated operating system open to the wrong person. Inferring ownership from the current screen loses the selection that started the request.

## Decision

A capable shell advertises picker identity support. The window captures the recipient before opening the dialogue and adds a fresh identifier. The shell echoes it for every outcome, including cancellation. The requesting window consumes that identifier once and checks the original person, session and destination again before acting. Another window or a superseded request cannot use the reply.

## Consequences and trade-offs

The additional fields are optional on the existing protocol. An untagged operating system open or a legacy chooser can bind only at receipt. Matching protects application dispatch, not transport isolation. A change of owner may require another attempt. No request or file bytes are persisted for a future user.

## Revisit when

The shell can address a single window directly or provide an owner for operating system opens before reading.
