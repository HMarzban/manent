// A demo reset clears all project and upstream files together. Keep the store
// intact when any person has work that is not a replaceable demo copy.
import { ConnectError } from "@manent/sync-client";
import type { ReseedController } from "./reseed.ts";
import { createShellChannel } from "../http/shell-channel.ts";
import { createCloudStatus } from "./cloud-status.ts";
import type { SyncService } from "@manent/server-core";
import type { NodeCoreOptions, CloudApi } from "./ports.ts";
import type { RelayBridge } from "../relay/bridge.ts";

export function hasDeviceWork(
  { storage, records }: Pick<NodeCoreOptions, "storage" | "records">,
  service: SyncService,
  relay: RelayBridge,
): boolean {
  const { directory } = storage;
  for (const home of directory.homes()) {
    const file = storage.open(home);
    if (file.assets.totalBytes() > 0) return true;
    for (const id of directory.documentsIn(home)) {
      const state = records.docState(id);
      if (
        state?.state !== "synced" ||
        records.handoff(id) !== null ||
        records.recovered(id).length > 0
      )
        return true;
      if (
        directory.roleOf(id, "you")?.role === "owner" ||
        service.scriptImports.pendingFor(id, null)
      )
        return true;
      const status = relay.status(id);
      if (
        status.waiting > 0 ||
        status.recovered.length > 0 ||
        status.device === "failing"
      )
        return true;
      const row = file.log.get(id);
      if (
        !row ||
        file.log.healing(id) !== null ||
        file.versions.list(id).length > 0
      )
        return true;
      // A mirrored placement alone is no evidence that edits since then were sent.
      const tail = file.log.tail(id, row.generation, 0, { quarantine: false });
      if (
        tail.corrupt.length > 0 ||
        tail.rows.length !== row.headSeq ||
        tail.rows.some((entry) => entry.origin !== "upstream")
      )
        return true;
    }
  }
  return false;
}

export async function hasOutbox(
  { records, upstream }: Pick<NodeCoreOptions, "records" | "upstream">,
  check: "binding" | "reset",
): Promise<boolean> {
  for (const { userId } of records.people()) {
    const store = upstream.store(userId);
    for (const meta of await store.documents()) {
      if (check === "binding") return true;
      const { docId } = meta;
      if (
        meta.parked ||
        meta.moving ||
        meta.recovering ||
        (meta.neverSynced && meta.create !== null)
      )
        return true;
      const loaded = await store.load(docId);
      if (!loaded || loaded.entries.some((entry) => !entry.acked)) return true;
      if (
        (await store.recovered(docId)).length > 0 ||
        (await store.versions(docId)).some((v) => !v.uploaded)
      )
        return true;
    }
  }
  return false;
}

function guardedCloud(options: {
  cloud: CloudApi;
  records: NodeCoreOptions["records"];
  current(): ReseedController;
}): CloudApi {
  const { cloud, records, current } = options;
  const guarded = async <T>(
    send: () => Promise<T>,
    placing = false,
  ): Promise<T> => {
    await current().beforeSend(placing);
    const seed = records.sourceSeed();
    const dismissed = records.demoDismissed();
    const answer = await send();
    if (
      current().active ||
      current().protected ||
      dismissed !== records.demoDismissed() ||
      (seed !== null && seed !== records.sourceSeed())
    )
      throw new ConnectError("unreachable");
    return answer;
  };
  return {
    demo: cloud.demo,
    signIn: (userId) => guarded(() => cloud.signIn(userId)),
    adopt: (token, request) => guarded(() => cloud.adopt(token, request), true),
    describe: (token, request) =>
      guarded(() => cloud.describe(token, request), true),
    forward: (token, request) => guarded(() => cloud.forward(token, request)),
  };
}

const SSE_HEARTBEAT_MS = 30_000;

/** Cloud requests respect the same demo identity as new upstream connections.
 * The shell follows forced offline mode as well as loss of network. */
export function deskConnection(
  options: NodeCoreOptions,
  current: () => ReseedController,
  recover: () => void,
) {
  const { clock } = options;
  const cloudStatus = createCloudStatus({
    cloud: options.cloud,
    clock,
    onOnlineChange: (online) =>
      shell.shell.send({ v: 1, t: "cloud_state", online }),
    onRecovered: recover,
  });
  const cloudMsg = () =>
    ({ v: 1, t: "cloud_state", online: cloudStatus.status().online }) as const;
  const shell = createShellChannel({
    clock,
    heartbeatMs: SSE_HEARTBEAT_MS,
    onOpen: (send) => send(cloudMsg()),
  });
  shell.shell.onMessage((m) => {
    if (m.t === "first_frame") shell.shell.send(cloudMsg());
  });
  return {
    shell,
    cloudStatus,
    cloud: guardedCloud({
      cloud: cloudStatus.cloud,
      records: options.records,
      current,
    }),
  };
}
