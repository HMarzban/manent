# 0116. Protect the embedded desktop store

- Date: 2026-12-13
- Status: Accepted
- Decided by: engineering lead

## Context

The installed desktop app starts a local node and an embedded server. The server’s demo identity lives beside its database. Losing that marker does not establish that the server has never served a project. A new launch can also overlap an earlier launch still preparing the demo.

## Options considered

Replacing a directory whenever its marker is absent can discard existing projects. A shared temporary directory lets one launch clear another launch’s unfinished seed. Assigning a new identity to an existing database can trigger a reset on connected devices.

## Decision

Reopen an existing control database even without its demo marker. Leave the missing identity unset. Prepare a packaged or freshly dated demo only at an absent or empty destination. Use a private sibling directory for each attempt and install it by rename. Never remove a populated destination to make room. Only the legacy fixed staging path and the current attempt’s own staging directory are disposable.

## Consequences and trade-offs

An unrecognised occupied directory can leave the embedded server unavailable while the local node runs offline. A hard stop can leave an unused staging directory. The rule preserves files for recovery without asserting that an existing database is healthy.

## Revisit when

Revisit if the embedded server gains an explicit repair flow or the desktop lock covers the entire lifetime of every seed process.
