# 0107. Isolate disposable demo seeds from live storage

- Date: 2026-12-12
- Status: Accepted
- Decided by: engineering lead

## Context

A first visit to a translated demo studio builds several SQLite files before sign-in. Repeated journal creation adds work. An interrupted attempt can leave a partial set of files or a journal beside a later attempt.

## Options considered

Changing synchronous writes for every database would put saved work at risk. Reusing a staging directory would let one attempt inherit another’s files. A separate private writer can instead discard its unfinished output.

## Decision

Reserve a fresh directory for each staged studio and create each file exclusively. Only this disposable single writer may use exclusive locking, an in-memory rollback journal and disabled synchronous writes. Close it before adoption. Check the staged files, reserved homes, existing registrations, handles and tombstones before moving anything. Allow the unused legacy workspace index and interrupted moves in unregistered reserved homes. Reject an occupied index.

Flush the moved files and, on Unix, their destination directory before committing visibility in the live directory transaction. Open live primary files with full synchronous writes and write-ahead logging. Derived checkpoint caches retain their normal policy.

## Consequences and trade-offs

Visibility in the directory is transactional. A crash can leave individual files to be replaced on retry. Unregistered demo homes must remain reserved. An ambiguous occupied home can block a retry and require inspection. Process termination tests do not establish power-loss behaviour on every filesystem.

## Revisit when

Reconsider before sharing staging paths, adding writers, or allowing user-created projects in reserved homes.
