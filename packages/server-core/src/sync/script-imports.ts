// A first desktop hand-off writes the entire script or rundown directly to its file.
import { prepareMessage } from "@manent/sync-protocol";
import type { ControlKind, Message } from "@manent/sync-protocol";
import { controlOf } from "../history/requests.ts";
import { itemOf } from "../history/summaries.ts";
import type { SyncHooks, SyncService, WritePath } from "./ports.ts";
import type { Room, Rooms } from "./rooms.ts";
import { docOf } from "./subscribe.ts";

/** Refresh linked timings and publish only to subscribers already present. */
export function createScriptImports(ports: {
  rooms: Pick<Rooms, "find" | "adopted">;
  adopted: Required<SyncHooks>["adopted"];
  writePath: Pick<WritePath, "pendingFor">;
  snapshotOf(room: Room): Message;
  control(room: Room, kind: ControlKind, body: unknown): void;
}): SyncService["scriptImports"] {
  const { rooms, writePath, snapshotOf, control } = ports;
  return {
    pendingFor: writePath.pendingFor,
    committed(docId, update, production, latestVersion, adopted) {
      const room = rooms.find(docId);
      // Keep the subscribers and their presentation leases. The old room was empty.
      if (room !== null) rooms.adopted(room);
      if (adopted) ports.adopted(docId, adopted.home, adopted.rundown);
      if (room === null) return;
      if (room.editors.size > 0) {
        const message = prepareMessage({
          type: "SYNC",
          ...docOf(room),
          step: "update",
          data: update,
        });
        for (const peer of room.editors.keys()) peer.send(message);
      }
      if (room.viewers.size > 0) {
        const snapshot = prepareMessage(snapshotOf(room));
        for (const peer of room.viewers.keys()) peer.send(snapshot);
      }
      // The versions arrived together. One notice refreshes an open list.
      if (latestVersion !== undefined) {
        const version = room.file.history.get(latestVersion);
        if (version !== null) {
          const notice = controlOf(
            "version_created",
            itemOf(room.file, version),
          );

          control(room, notice.kind, notice);
        }
      }
      if (production)
        control(room, "lock_anchors_changed", {
          v: 1,
          headSeq: room.row.headSeq,
        });
    },
  };
}
