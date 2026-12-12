// Shared discovery and outcome reporting for the browser and desktop project exports.
import { jsonMap } from "@manent/crdt";
import { LOCALE_IDS } from "@manent/i18n";
import type { DocHandle } from "@manent/sync-client";
import { indexDocId } from "@manent/sync-protocol";
import type { MessageQueue, UiWordTables } from "@manent/ui";
import { storageOfServices } from "../services/api-cache.ts";
import type { PersonServices } from "../services/ports.ts";
import {
  browserStores,
  createDeviceMemory,
} from "../services/sync/device-memory.ts";
import { readWorkspace } from "../services/sync/index-entries.ts";
import type { WorkspaceEntries } from "../services/sync/index-entries.ts";

const NODE_WAIT_MS = 15_000;
type Source = "desktop" | "browser";

interface BackupProject {
  /** Null for a project in the person's Private folder. */
  readonly workspaceId: string | null;
  readonly projectId: string;
  readonly firstDocId: string;
}

export interface PartialBackup {
  readonly kind: "partial";
  readonly count: number;
  /** Number of eligible projects in the workspaces we could read. */
  readonly expected: number;
  readonly unreadableWorkspaces: number;
}

/** Each locale remembers its own workspaces for this person. Read each workspace only once. */
export async function backupWorkspaceIds(
  services: Pick<PersonServices, "userId" | "api"> & {
    storage?: Storage | null;
  },
): Promise<Set<string>> {
  const me = await services.api.me().catch(() => ({ ok: false as const }));
  const local =
    services.storage !== undefined
      ? services.storage
      : (storageOfServices(services as PersonServices) ??
        browserStores().local);
  const memory = createDeviceMemory({ local, session: null });
  const listed = me.ok ? me.me.workspaces : [];
  const cached = LOCALE_IDS.flatMap(
    (locale) => memory.workspaces(services.userId, locale) ?? [],
  );
  const available = [...listed, ...cached]
    .filter((ws) => ws.seeding === null)
    .map((ws) => ws.id);
  return new Set([...available, services.userId]);
}

/** An offline cloud can answer before the desktop window has received its actual local data. */
export function waitForArchiveNode(handle: DocHandle): Promise<void> {
  const settled = (): boolean => {
    const { nodeReady, saved, side } = handle.status.get();
    return nodeReady === undefined || (nodeReady && saved) || side.length > 0;
  };
  if (settled()) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      stop();
      reject(new Error("Unavailable desktop snapshot"));
    }, NODE_WAIT_MS);
    const stop = handle.status.subscribe(() => {
      if (!settled()) return;
      clearTimeout(timer);
      stop();
      resolve();
    });
  });
}

/** Private projects and documents share one map, separate from the personal workspace. */
export async function readArchiveIndex(
  services: Pick<PersonServices, "openHandle" | "userId">,
  workspaceId: string | null,
): Promise<WorkspaceEntries> {
  const id =
    workspaceId === null
      ? indexDocId("user", services.userId)
      : indexDocId("workspace", workspaceId);
  const handle = await services.openHandle(id);
  try {
    await waitForArchiveNode(handle);
    const status = handle.status.get();
    if (
      status.nodeReady === false ||
      status.side.some(
        (side) =>
          side === "access_removed" ||
          side === "deleted" ||
          side === "not_saved",
      )
    )
      throw new Error("Unavailable project index");
    const doc = handle.doc();
    if (workspaceId === null) {
      const folder = jsonMap(doc, "private_folder");
      const index = readWorkspace({ projects: folder, documents: folder });
      for (const [projectId, project] of index.projects)
        if (project.createdByUserId !== services.userId)
          index.projects.delete(projectId);
      for (const [docId, entry] of index.documents)
        if (!index.projects.has(entry.projectId)) index.documents.delete(docId);
      return index;
    }
    return readWorkspace({
      projects: jsonMap(doc, "projects"),
      documents: jsonMap(doc, "documents"),
    });
  } finally {
    await handle.close();
  }
}

/** A shelf's place describes its first document only. A later episode can be the only cached one. */
async function projectsIn(
  services: PersonServices,
  workspaceId: string | null,
  source: Source,
): Promise<BackupProject[]> {
  const projects: BackupProject[] = [];
  if (workspaceId !== null) {
    const listed = await services.library.readProjects(workspaceId);
    if (services.library.loadState(workspaceId).get() === "problem")
      throw new Error("Unavailable workspace");
    let missing = false;
    for (const { firstDocId, projectId, place } of listed) {
      if (firstDocId === null) continue;
      if (place.kind === "not_on_device") missing = true;
      else projects.push({ workspaceId, projectId, firstDocId });
    }
    if (source === "browser" && !missing) return projects;
  }
  const index = await readArchiveIndex(services, workspaceId);
  if (index.documents.size === 0) return projects;
  // Desktop windows keep only a transient memory store. The node checks each document when opened.
  const cached =
    source === "desktop"
      ? null
      : await services.onDevice([...index.documents.keys()]);
  for (const [docId, doc] of index.documents) {
    if (
      doc.trashedAt !== null ||
      doc.kind === "outline" ||
      cached?.has(docId) === false
    )
      continue;
    projects.push({ workspaceId, projectId: doc.projectId, firstDocId: docId });
  }
  return projects;
}

export async function discoverCachedProjects(
  services: PersonServices,
  source: Source,
): Promise<{ projects: BackupProject[]; unreadableWorkspaceIds: string[] }> {
  const workspaceIds = await backupWorkspaceIds(services);
  const seen = new Set<string>();
  const found: BackupProject[] = [];
  const unreadableWorkspaceIds: string[] = [];
  for (const workspaceId of [...workspaceIds, null]) {
    try {
      for (const project of await projectsIn(services, workspaceId, source)) {
        if (seen.has(project.projectId)) continue;
        seen.add(project.projectId);
        found.push(project);
      }
    } catch {
      unreadableWorkspaceIds.push(
        workspaceId ?? indexDocId("user", services.userId),
      );
    }
  }
  return { projects: found, unreadableWorkspaceIds };
}

/** Keep an incomplete backup visible until dismissed or superseded by a later attempt. */
export function reportBackupResult(
  messages: MessageQueue,
  words: UiWordTables["preferences"],
  outcome:
    PartialBackup | { kind: "exported" | "empty" | "refused" | "cancelled" },
): void {
  if (outcome.kind === "cancelled") return;
  const id = "backup_incomplete";
  messages.withdraw(id);
  if (outcome.kind !== "partial" && outcome.kind !== "refused") return;
  messages.push({
    id,
    text:
      outcome.kind === "partial"
        ? words.backupPartial(
            outcome.count,
            outcome.expected,
            outcome.unreadableWorkspaces,
          )
        : words.exportEverythingRefused,
    actions: [],
    lifetime: "until_dismissed",
    ownWork: true,
  });
}
