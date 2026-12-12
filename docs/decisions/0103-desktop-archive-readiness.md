# 0103. Read desktop archives from the local store

- Date: 2026-12-12
- Status: Accepted
- Decided by: engineering lead

## Context

A fresh desktop window starts with an empty memory store. The local node may already hold a Private script and its named drafts in SQLite. It can report that the cloud is offline before the window receives the script. Treating the window’s cache as a complete inventory could omit a whole project.

## Options considered

Requiring a cloud connection would exclude local scripts. A delay or the presence of some text cannot establish whether the window has received a complete snapshot. A second export service in the shell would duplicate the access and archive rules.

## Decision

For a desktop client, report local readiness independently of cloud progress. Require a live connection to the node, a merged snapshot, a local acknowledgement, upstream status and no outstanding refusals. Propagate this optional signal to other windows. Read the local indexes followed by the authorised scripts and available named drafts. Report unavailable material as incomplete. A recorded store that is missing must stop opening or migration.

## Consequences and trade-offs

An unavailable desktop snapshot can take up to 15 seconds to report per attempt. The readiness signal is transient. No SQLite schema or cloud frame changes. Project exports are script collections with available drafts and images. They cannot restore an entire workspace or its access rights.

## Revisit when

Reconsider when the node supplies a complete, access-checked inventory and a restorable snapshot of every project document.
