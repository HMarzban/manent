# 0130. Select unit tests from the diff

- Date: 2026-12-24
- Status: Accepted
- Decided by: project owner and engineering lead

## Context

The local fast check already knew which workspaces used a changed package. The usual gate and the Ubuntu job still ran every unit suite for small changes.

## Options considered

Always running every suite duplicates unrelated work. Running only tests beside changed files misses callers, source checks and tests that start a server.

## Decision

Local verification and Ubuntu share one selection based on changed paths, reverse dependencies and checks outside the import graph. Keep static checks on every change and use the full unit suite for sensitive code, uncertain scope, nightly checks and releases.

## Consequences and trade-offs

A targeted pass covers the selected paths. Keep the selection visible and run the full gate explicitly when a change has wider effects. A required job that does not run blocks the gate.

## Revisit when

A regression escapes selection or a new workspace consumes another without a declared dependency.
