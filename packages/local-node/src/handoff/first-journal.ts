// Start the upstream journal after adoption. A restart can encounter any
// prefix of these writes. Refuse to overwrite unrelated pending changes.
import { updateMeta } from "@manent/crdt";
import type { Clock, LoadedDocument, LocalStore } from "@manent/sync-client";
import type { AdoptResponse } from "@manent/sync-protocol";
import type { Handoff, HandoffSetting, NodeRecords } from "../records/ports.ts";
import { equal } from "./local-prefix.ts";

function matches(
  previous: LoadedDocument,
  handoff: Handoff,
  body: AdoptResponse,
  held: readonly HandoffSetting[],
): boolean {
  const { meta, checkpoint, syncedBase, entries } = previous;
  if (
    meta.docId !== handoff.docId ||
    meta.generation !== body.generation ||
    meta.lastServerSeq !== body.adoptedSeq ||
    meta.neverSynced ||
    meta.create ||
    meta.recovering ||
    meta.moving ||
    meta.parked ||
    meta.relayPause
  )
    return false;
  if (!checkpoint) return syncedBase === null && entries.length === 0;
  if (
    checkpoint.throughLocalSeq !== 0 ||
    !syncedBase ||
    !equal(checkpoint.state, handoff.snapshot) ||
    !equal(syncedBase, handoff.snapshot)
  )
    return false;
  return entries.every(
    (entry, i) =>
      entry.kind === "set" &&
      !entry.acked &&
      entry.localSeq === i + 1 &&
      held[i]?.key === entry.key &&
      held[i]?.value === entry.value,
  );
}

export async function firstJournal(
  store: LocalStore,
  records: NodeRecords,
  clock: Clock,
  handoff: Handoff,
  body: AdoptResponse,
): Promise<HandoffSetting[] | null> {
  const { docId, snapshot } = handoff;
  const existing = await store.load(docId);
  const current = () => {
    const active = records.docState(docId);
    return (
      active?.state === "handing_off" &&
      active.userId === store.userId &&
      records.handoff(docId)?.key === handoff.key
    );
  };
  if (!current()) return null;
  if (
    existing &&
    !matches(existing, handoff, body, records.heldSettings(docId))
  )
    return null;
  const clocks = new Map<number, number>();
  for (const { clientId, toClock } of updateMeta(snapshot))
    clocks.set(clientId, Math.max(clocks.get(clientId) ?? 0, toClock));
  if (!existing)
    await store.create({
      docId,
      generation: body.generation,
      lastServerSeq: body.adoptedSeq,
      clientIds: [...clocks.keys()],
      ackedClocks: Object.fromEntries(
        [...clocks].map(([clientId, next]) => [String(clientId), next]),
      ),
      neverSynced: false,
      create: null,
      parked: null,
      recovering: null,
      lastDeviceVersionAt: 0,
      lastSyncedAt: clock.now(),
      moving: null,
    });

  if (!existing?.checkpoint) await store.checkpoint(docId, snapshot, 0, true);
  let held = records.heldSettings(docId);
  let copied = existing?.entries.length ?? 0;
  // Keep the staging rows through a restart. Copy each to the same journal
  // position on retry and catch arrivals during the final asynchronous write.
  while (copied < held.length) {
    for (const request of held.slice(copied)) {
      const { key, value } = request;
      await store.append(docId, {
        kind: "set",
        key,
        value,
        localSeq: ++copied,
        acked: false,
      });
    }
    held = records.heldSettings(docId);
  }
  if (!current()) return null;
  records.finishHandoff(docId, body.generation);

  return held;
}
