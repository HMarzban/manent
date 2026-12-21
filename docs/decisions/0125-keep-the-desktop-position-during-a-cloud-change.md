# 0125. Keep the desktop position during a cloud change

- Date: 2026-12-13
- Status: Accepted
- Decided by: engineering lead

## Context

The cloud can replace its copy while the desktop is still accepting edits. After an interruption, the latest local line may contain words never sent. Conversely, a window whose disk filled may still be waiting for confirmation of words already in the replacement.

## Options considered

Treating the latest saved line as a shared starting point can drop later typing. Recording the start separately leaves a gap if the disk fills. Matching just a repeated phrase can remove text the author meant to repeat.

## Decision

When the relay replaces its upstream copy, include its first paused position in the same outbox transaction. The optional position records the writer, local document generation, sequence and client clocks. Keep the first position through subsequent replacements. Hold later journal writes until that transaction succeeds.

On reopening, compare the positions recorded for local editors of this script. Only an authorised original writer can complete an interrupted change. Disagreement, a missing writer or a refused write leaves the local copy in place. Save later local words in Recovered text before following the upstream copy, without reintroducing another writer’s intentional deletion.

The first committed script after a direct follow may already include a window’s unconfirmed edits. Accept that prefix only for a single known writer when the complete script, unique block identifiers, character attribution and remaining edits agree. Keep ordinary replay for partial matches and for the server that owns the document.

## Consequences and trade-offs

Desktop outbox metadata gains an optional member. Database tables and wire messages are unchanged. Space must be available to store the replacement. A user may need to close and reopen after freeing space. Old records lacking the position cannot prove where an earlier interruption occurred. The recovery rule covers script text.

## Revisit when

Revisit if relay ownership changes or durable receipts can follow individual writes through a cloud reorganisation.
