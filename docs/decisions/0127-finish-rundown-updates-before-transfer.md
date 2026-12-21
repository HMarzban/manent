# 0127. Finish rundown updates before transfer

- Date: 2026-12-14
- Status: Accepted
- Decided by: engineering lead

## Context

A story can commit while its duration is still being calculated. A desktop that hands over the earlier rundown at that moment can leave the cloud showing the old timing. The local server can then try to send a system change as a writer’s edit. A viewer leaving the document can also cancel the calculation, even though the story is already stored.

The automatic prompter send waits for a pause in typing. Counting another full idle period from that send held a document longer than its editors needed it. Releasing it early without checking the operator and the write queue could lose control of the prompter or leave a busy show reporting an old status.

## Options considered

- Dropping a late system change leaves the cloud with the earlier value.
- Waiting for every document in the project can delay unrelated work. Replacing the snapshot on retry can give a single transfer key two meanings.
- Waiting for work attached to the affected rundown and checking current story lengths at the destination covers both arrival orders.
- Extending the lifetime of every loaded document while an operator holds a lease keeps the whole script in memory for a control that needs only a small amount of state.

## Decision

Before sealing a new rundown snapshot, wait for its scheduled work, its queued writes and the queued writes of stories it uses. Let other documents continue. A retry keeps the stored key and bytes. Once the cloud takes over, the device declines further automatic changes to the relayed rundown.

An imported script or rundown refreshes the corresponding open room and linked timings. A rundown also refreshes its air window. Apply the same editor identity check to both kinds before filling a previously empty document. Recalculate from the current links and text after the two documents arrive.

Keep the most recent activity time through delayed work. A later visit starts a fresh idle period. Keep accepted writes through commit and keep an operator’s controls through their lease. Loading pressure can postpone timing and status changes. Group them per rundown and check the current data again at intervals of up to four seconds while capacity is unavailable. Stop pending work at shutdown.

## Consequences and trade-offs

A busy show may have to wait before its first transfer. Sustained pressure can keep a scheduled calculation alive. A document that becomes idle no longer has to retain a full in-memory copy to preserve the control lease.

A transferred row’s status does not establish delivery to a prompter. The script log starts at a different position on the new server. Reusing the device’s position can show words that nobody sent. The first transfer cannot guarantee the earlier spoken text. During a live broadcast, keep the original approved copy available and check the receiving prompter independently.

## Revisit when

The transfer can carry an independently verifiable copy of the previously sent words, or load tests show that the retry schedule delays a working show.
