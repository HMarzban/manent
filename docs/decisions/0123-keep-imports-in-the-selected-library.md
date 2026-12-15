# 0123. Keep imports in the selected Library

- Date: 2026-12-15
- Status: Accepted
- Decided by: engineering lead

## Context

A file can finish loading after the user switches person or studio. A Private script and a shared studio can also contain different copies of the same file.

## Options considered

Opening through the last registered reader can hand bytes to a later person. Choosing the first listed workspace can make a private script visible to a team. A file hash cannot distinguish those destinations.

## Decision

Bind the receipt to the committed person, visit and destination before reading the file. Recheck them before dispatch and during import. A pending Library selection must resolve to the actual displayed destination. For an editor, require a known document location. A Private import uses no workspace grant.

Scope remembered imports by person and destination. Use an older unscoped record only when its project is listed in the intended workspace. Never use it as evidence of a Private listing.

## Consequences and trade-offs

The original file may need to be opened again after a switch. A write already underway can finish in the original store. Opening a new Private copy does not retract a shared copy. A desktop response without a request identity establishes ownership only from receipt in the web layer.

## Revisit when

The desktop shell can also identify the exact request, or the Library supports moving an existing document across sharing boundaries.
