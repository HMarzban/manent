// The sync hooks as one.
import type { SyncHooks } from "./ports.ts";

/** The hooks as one: each member asks every hook in list order; `subscribed` answers the first non-null. */
export function combineHooks(hooks: readonly SyncHooks[]): Required<SyncHooks> {
  return {
    committed(committed) {
      for (const hook of hooks) hook.committed?.(committed);
    },
    adopted(id, home, rundown) {
      for (const hook of hooks) hook.adopted?.(id, home, rundown);
    },
    pendingForHandoff: (id) =>
      hooks.some((hook) => hook.pendingForHandoff?.(id)),
    editorLeft(room, userId) {
      for (const hook of hooks) hook.editorLeft?.(room, userId);
    },
    shutdown() {
      for (const hook of hooks) hook.shutdown?.();
    },
    subscriberLeft(room, peer) {
      for (const hook of hooks) hook.subscriberLeft?.(room, peer);
    },
    retainUntil(room) {
      let until = 0;
      for (const hook of hooks)
        until = Math.max(until, hook.retainUntil?.(room) ?? 0);
      return until;
    },
    forgotten(room) {
      for (const hook of hooks) hook.forgotten?.(room);
    },
    subscribed(docId) {
      for (const hook of hooks) {
        const extras = hook.subscribed?.(docId) ?? null;
        if (extras !== null) return extras;
      }
      return null;
    },
    checkPush: (room, report, pusher) =>
      hooks.flatMap((hook) => hook.checkPush?.(room, report, pusher) ?? []),
  };
}
