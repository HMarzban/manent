// Shared discovery and file naming for the browser and desktop project exports.
import { jsonMap } from "@manent/crdt";
import { LOCALE_IDS } from "@manent/i18n";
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

const ZIP_EXTENSION = ".zip";
const NAME_LIMIT = 200;
const REFUSED_IN_NAME = new RegExp('[/\\\\:*?"<>|]', "g");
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

function stripControlChars(value: string): string {
  let out = "";
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code > 0x1f && code !== 0x7f) out += value[i];
  }
  return out;
}

export function uniqueZipName(
  suggested: string,
  usedLower: Set<string>,
): string {
  const withoutExt = suggested.endsWith(ZIP_EXTENSION)
    ? suggested.slice(0, -ZIP_EXTENSION.length)
    : suggested;
  const cleaned = stripControlChars(withoutExt)
    .replace(REFUSED_IN_NAME, "-")
    .trim();
  const base =
    cleaned.length === 0 || cleaned === "." || cleaned === ".."
      ? "Untitled"
      : cleaned;
  for (let index = 1; ; index += 1) {
    const suffix = index === 1 ? ZIP_EXTENSION : ` (${index})${ZIP_EXTENSION}`;
    const trimmedBase = [...base].slice(0, NAME_LIMIT - suffix.length).join("");
    const candidate = `${trimmedBase}${suffix}`;
    const key = candidate.toLowerCase();
    if (!usedLower.has(key)) {
      usedLower.add(key);
      return candidate;
    }
  }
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
    if (
      handle.status
        .get()
        .side.some(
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
    if (!missing) return projects;
  }
  const index = await readArchiveIndex(services, workspaceId);
  if (index.documents.size === 0) return projects;
  const cached = await services.onDevice([...index.documents.keys()]);
  for (const [docId, doc] of index.documents) {
    if (doc.trashedAt !== null || doc.kind === "outline" || !cached.has(docId))
      continue;
    projects.push({ workspaceId, projectId: doc.projectId, firstDocId: docId });
  }
  return projects;
}

export async function discoverCachedProjects(
  services: PersonServices,
): Promise<{ projects: BackupProject[]; unreadableWorkspaceIds: string[] }> {
  const workspaceIds = await backupWorkspaceIds(services);
  const seen = new Set<string>();
  const found: BackupProject[] = [];
  const unreadableWorkspaceIds: string[] = [];
  for (const workspaceId of [...workspaceIds, null]) {
    try {
      for (const project of await projectsIn(services, workspaceId)) {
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
