# 0119. Keep the source of desktop writing

- Date: 2026-12-13
- Status: Accepted
- Decided by: engineering lead

## Context

The desktop can contain a disposable demo cache, unsent edits, personal scripts, versions and images in the same store. Turning Demo and Tour off must leave personal work alone. Clearing the only record of which studio supplied the store made a later return to a different studio unsafe.

This supersedes [Clean workspace mode and dismissing Demo and Tour](0090-clean-workspace-mode-and-demo-dismissal.md) for the treatment of the desktop source identity. Its other decisions remain in effect.

## Options considered

Replacing every file on a change of studio can erase a draft the new studio never held. Keeping an old session connected instead can deliver that draft to the wrong studio. A selective purge would need reliable ownership and dependency information for all the documents, attachments and pending changes in a shared file.

## Decision

Keep the clean workspace entry, persistent device choice, empty Library on first use and reversible Demo and Tour controls. Opening a clean workspace clears the active demo identity and stops following the demo. Keep the last known source in the existing desktop records field. Turning the demo back on restores that association. Explicitly forgetting the identity clears the stored value as well.

Before the first transfer or mirror, remember the source. A new server with no demo data and an ordinary server without a demo route have distinct local identifiers. These include the server origin and a reserved prefix, stay private to desktop records and are never accepted from the network as demo identifiers. An older desk with no source but a previous transfer, a placement or an upstream journal remains offline. A missing demo route cannot establish where its work belongs.

When there is a remembered source, check it before cloud requests and reconnection. A missing or blank identity from a previously identified studio cannot authorise a transfer. On a change of studio, reset only an assessed disposable cache. Check for work belonging to any person, including pending or refused transfers, upstream changes without a project, recovery material and images. Check again after closing the relay. Never treat an unreadable store as empty.

If a safe reset cannot be established, pause cloud access, invalidate cloud sessions and retain the local files. Preserve existing local permissions and export. An unavailable server can be checked again.

## Consequences and trade-offs

In a mixed store the protection can leave all people working offline. Export the accessible scripts from their original accounts. Restart against the original studio to resume normal sync. Previously forgotten identities cannot be inferred. This check cannot identify a different server using the same studio identity, distinguish two unseeded servers at the same origin with the same behaviour or recall a request already accepted by a server. No new database format is required.

## Revisit when

Revisit when independent stores can be recovered or transferred per person, or when server identity can be checked atomically with each accepted operation.
