// A first desktop hand-off writes the entire script directly to its file.
import { prepareMessage } from "@manent/sync-protocol";
import type { ControlKind, Message } from "@manent/sync-protocol";
import { controlOf } from "../history/requests.ts";
import { itemOf } from "../history/summaries.ts";
import type { SyncService, WritePath } from "./ports.ts";
import type { Room, Rooms } from "./rooms.ts";
import { docOf } from "./subscribe.ts";

/** Publish the committed state only to rooms already open when the script arrived. */
export function createScriptImports(ports: {
  rooms: Pick<Rooms, "find" | "adopted">;
  writePath: Pick<WritePath, "pendingFor">;
  snapshotOf(room: Room): Message;
  control(room: Room, kind: ControlKind, body: unknown): void;
}): SyncService["scriptImports"] {
  const { rooms, writePath, snapshotOf, control } = ports;
  return {
    pendingFor: writePath.pendingFor,
    committed(docId, update, production, latestVersion) {
      const room = rooms.find(docId);
      if (room === null) return;
      // Keep the subscribers and their presentation leases. The old room was empty.
      rooms.adopted(room);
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
