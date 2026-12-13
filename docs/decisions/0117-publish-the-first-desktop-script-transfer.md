# 0117. Publish the first desktop script transfer

- Date: 2026-12-13
- Status: Accepted
- Decided by: engineering lead

## Context

A new desktop script can have an empty counterpart already open on another device. Writing the first state straight to the file left active subscribers with an obsolete view. An empty journal can still have reserved writer identities, queued edits and pending metadata.

## Options considered

Waiting for everyone to leave can block other transfers indefinitely. Removing the room also releases presentation leases. Treating a matching person as proof of writer identity can discard text from a second device.

## Decision

Return the recorded reply for a successful transfer key before doing new work. For a new script transfer, let pending writes finish first. Check writer reservations within the file transaction. If an incoming identifier is already reserved, keep the draft on the device for export. Do not advance that writer’s clock.

After commit, refresh the active room in place. Send the committed update to editors and a complete view to readers. Tell subscribers about imported versions and production state. Preserve presentation leases. Hold comments until their own script is synced. Allow independent scripts to progress while an individual script waits.

## Consequences and trade-offs

A permanent writer identity collision needs a separate copy or export. A version identifier already held in the destination file can keep its script waiting. These checks concern script transfers. They do not change the replay format, replace the usual edit path or refresh a rundown.

## Revisit when

Revisit if writer reservations gain a durable device identity or imports become a normal queued write for every document type.
