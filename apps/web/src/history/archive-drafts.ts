// Backup reads complete pages independently so an export cannot change the visible history or last-opened position.
import type { DocHandle } from "@manent/sync-client";
import type { VersionItem } from "@manent/sync-protocol";
import { isVersionList } from "./bodies.ts";
import { readBody } from "./requests.ts";
import type { HistoryHttp } from "./requests.ts";

export async function listArchiveDrafts(
  http: HistoryHttp,
  handle: DocHandle,
  docId: string,
  opened: () => readonly VersionItem[],
): Promise<readonly { id: string; name: string }[]> {
  const names = new Map<string, string>();
  for (const version of await handle.deviceVersions()) {
    if (version.label === "named" && version.name !== null)
      names.set(version.id, version.name);
  }
  const add = (item: VersionItem): void => {
    if (item.kind === "named" && item.name !== null)
      names.set(item.id, item.name);
  };
  const status = handle.status.get();
  // A desktop node serves its own history locally until the document has been handed over.
  const localHistory = status.nodeReady === true && status.neverSynced;
  if (status.link !== "online" && !localHistory) {
    for (const item of opened()) add(item);
  } else {
    const seen = new Set<string>();
    let cursor: string | null = null;
    for (;;) {
      const response = await http.get(
        "/api/versions",
        cursor === null ? { docId } : { docId, cursor },
      );
      if (
        cursor === null &&
        response.status === 404 &&
        status.neverSynced &&
        !localHistory
      )
        break;
      const page = response.ok ? await readBody(response, isVersionList) : null;
      if (page === null) throw new Error("Incomplete version list");
      for (const item of page.value.versions) add(item);
      cursor = page.value.next;
      if (cursor === null) break;
      if (!cursor || seen.has(cursor))
        throw new Error("Incomplete version list");
      seen.add(cursor);
    }
  }
  return Array.from(names, ([id, name]) => ({ id, name }));
}
