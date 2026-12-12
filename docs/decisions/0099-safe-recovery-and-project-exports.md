# 0099. Keep recoverable copies before reporting success

- Date: 2026-12-12
- Status: Accepted
- Decided by: engineering lead

## Context

A device could decline a version write after the journal had handled the refusal. A restore then replaced the script without keeping its previous wording. Separately, a saved ZIP could hide a missing project or a draft outside the visible History page. A desktop version change could put one of two folders out of sight.

## Options considered

A general saving indicator cannot prove that a particular version exists. Allowing every export to stop at the first unreadable project would also keep people from rescuing other work. Choosing the most recently used folder automatically can hide newer edits.

## Decision

Require a durable version before a local script restore, then recheck the live script. Wait for pending changes before marking the server copy, and retry an interrupted restore with the same request identity for a bounded time.

Keep readable projects, count omissions and flag any unreadable index. Read every available page of named drafts independently of the History screen. When two desktop store versions already exist, ask before switching, with quitting as the default.

## Consequences and trade-offs

Offline rundown version actions wait for a server connection because the device version format represents scripts. Project ZIPs cover scripts, available named drafts and cached images. An unsupported rundown makes the project incomplete. The user must export it separately. A desktop folder switch keeps the two histories separate.

## Revisit when

Review when a durable rundown snapshot, a complete project restore format or a way to merge desktop histories is available.
