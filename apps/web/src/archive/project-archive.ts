// A project written as one zip on the device: each of its scripts as it is now, with its notes and import record, and
// the data of each named draft this device or a reachable server holds.
import {
  IMPORT_MAP,
  IMPORT_RECORD_KEY,
  NOTES_MAP,
  ORIGIN_LOAD,
  createDoc,
  jsonMap,
  scriptBody,
} from "@manent/crdt";
import type { CrdtDoc } from "@manent/crdt";
import {
  parseImportRecord,
  uniqueZipName,
  writeArchive,
} from "@manent/formats";
import type {
  ArchiveDocument,
  ArchiveDraft,
  ScriptForExport,
} from "@manent/formats";
import { openIdbStore } from "@manent/client-web";
import { projectHome } from "@manent/sync-protocol";
import { FORMATS, isScriptNote } from "@manent/schema";
import type { BlockJSON } from "@manent/schema";
import type { DocHandle, SideState, ViewHandle } from "@manent/sync-client";
import { LIBRARY_WORDS } from "@manent/ui";
import { personalDeskHeld } from "../session.ts";
import { browserStores } from "../services/sync/device-memory.ts";
import type { HistorySource } from "../history/source.ts";
import { loadArchiveAssetsForProject } from "../send/archive-assets.ts";
import type { WrittenFile } from "../send/script-file.ts";
import {
  backupWorkspaceIds,
  readArchiveIndex,
  waitForArchiveNode,
} from "./backup-projects.ts";
import type { PersonServices } from "../services/ports.ts";

/** What the archive is read with: the person's indexes and scripts, and history's drafts. */
type ArchiveServices = Pick<
  PersonServices,
  "api" | "userId" | "personSignedIn" | "openHandle"
> & {
  messages?: PersonServices["messages"];
  storage?: Storage | null;
  history: Pick<HistorySource, "archiveDrafts" | "content">;
};

/** A project as its workspace's index lists it: its id, title and scripts, oldest first. */
interface ListedProject {
  personal: boolean;
  projectId: string;
  title: string;
  scripts: readonly { docId: string; title: string }[];
}

/** A bulk backup already knows the workspace and must not re-enumerate unrelated indexes. */
async function projectOf(
  services: ArchiveServices,
  docId: string,
  knownWorkspace?: string | null,
): Promise<ListedProject | null> {
  const candidates =
    knownWorkspace === undefined
      ? [...(await backupWorkspaceIds(services)), null]
      : [knownWorkspace];
  for (const workspaceId of candidates) {
    // A standalone export can still find the requested document in another index.
    const index = await readArchiveIndex(services, workspaceId).catch(
      () => null,
    );
    if (index === null) continue;
    const projectId = index.documents.get(docId)?.projectId;
    if (projectId === undefined) continue;
    const project = index.projects.get(projectId);
    if (project === undefined) continue;
    const live = [...index.documents].filter(
      ([, entry]) => entry.projectId === projectId && entry.trashedAt === null,
    );
    // The archive format cannot represent a rundown, including one with linked scripts.
    if (
      !live.some(([id]) => id === docId) ||
      live.some(([, entry]) => entry.kind === "rundown")
    )
      throw new Error("Incomplete project archive");
    const scripts = live
      .filter(([, entry]) => entry.kind === "script")
      .toSorted(
        ([a, x], [b, y]) => x.createdAt - y.createdAt || a.localeCompare(b),
      )
      .map(([id, entry]) => ({
        docId: id,
        title: entry.title === "" ? LIBRARY_WORDS.untitledScript : entry.title,
      }));
    if (scripts.length === 0) throw new Error("Incomplete project archive");
    return {
      projectId,
      title: project.title,
      scripts,
      personal:
        (workspaceId === null || workspaceId === "you") &&
        project.createdByUserId === "you",
    };
  }
  return null;
}

/**
 * Where a script can be read whole from: its document, once caught up with the server or kept on the device while
 * offline; its reader's blocks, for a person who may only read it; not yet; or nowhere.
 */
type Reading =
  | { kind: "doc" }
  | { kind: "view"; blocks: readonly BlockJSON[] }
  | { kind: "waiting" }
  | { kind: "unreadable" };

/** The sides whose script is read through the handle's reader. */
const READER_SIDES: readonly SideState[] = ["read_only", "view_only"];

function readingOf(handle: DocHandle, localPerson: boolean): Reading {
  const status = handle.status.get();
  const view = handle.readOnly.get();
  // The local desk has no session. Only a saved, locally written script can be complete here.
  if (
    localPerson &&
    view === null &&
    status.side.length === 1 &&
    status.side[0] === "sign_in" &&
    status.link === "offline" &&
    status.docSync === "local" &&
    status.neverSynced &&
    status.saved &&
    status.waiting > 0
  )
    return { kind: "doc" };
  if (status.side.some((side) => !READER_SIDES.includes(side)))
    return { kind: "unreadable" };
  if (view !== null) {
    const { live, link } = view.status.get();
    if (live) return { kind: "view", blocks: view.blocks.get() };
    return { kind: link === "offline" ? "unreadable" : "waiting" };
  }
  // a reader side with no reader: a tab that follows another tab's session is never given one
  if (status.side.length > 0) return { kind: "unreadable" };
  if (status.nodeReady !== undefined)
    return { kind: status.nodeReady && status.saved ? "doc" : "unreadable" };
  if (status.docSync === "synced") return { kind: "doc" };
  if (status.link !== "offline") return { kind: "waiting" };
  // a record never synced with nothing waiting holds none of the script: it was never fetched to this device
  return {
    kind: status.neverSynced && status.waiting === 0 ? "unreadable" : "doc",
  };
}

/**
 * Settles once `handle`'s script can be read whole, or cannot be. Each change is read a microtask later, because the
 * session sets a reader in the same task as the side that calls for it, just after it.
 */
function settledReading(
  handle: DocHandle,
  localPerson: boolean,
): Promise<Exclude<Reading, { kind: "waiting" }>> {
  return new Promise((resolve) => {
    const stops: (() => void)[] = [];
    let watched: ViewHandle | null = null;
    let settled = false;
    const read = (): void => {
      if (settled) return;
      const view = handle.readOnly.get();
      if (view !== null && view !== watched) {
        watched = view;
        stops.push(view.status.subscribe(check));
      }
      const reading = readingOf(handle, localPerson);
      if (reading.kind === "waiting") return;
      settled = true;
      for (const stop of stops.splice(0)) stop();
      resolve(reading);
    };
    const check = (): void => queueMicrotask(read);
    stops.push(
      handle.status.subscribe(check),
      handle.readOnly.subscribe(check),
    );
    check();
  });
}

/** A script's document as it stands: its blocks, notes and import record. */
function contentOf(
  doc: CrdtDoc,
): Pick<ScriptForExport, "blocks" | "notes" | "record"> {
  return {
    blocks: (scriptBody(doc).materialize().content ?? []).flatMap(
      (section) => section.content ?? [],
    ),
    notes: Object.entries(jsonMap(doc, NOTES_MAP).entries()).flatMap(
      ([id, note]) => (isScriptNote(note) ? [{ id, note }] : []),
    ),
    record: parseImportRecord(jsonMap(doc, IMPORT_MAP).get(IMPORT_RECORD_KEY)),
  };
}

function readableOffline(handle: DocHandle): boolean {
  const status = handle.status.get();
  return (
    status.nodeReady === undefined &&
    status.saved &&
    (!status.neverSynced || status.waiting > 0) &&
    status.docSync === "local" &&
    status.link === "offline" &&
    handle.readOnly.get() === null &&
    status.side.every((side) => side === "sign_in")
  );
}

/** A separated, unsigned personal desk can recover its own previously synced draft.
 * Confirm the saved journal belongs to this project and reproduces the whole open script. */
async function personalCopy(
  handle: DocHandle,
  project: ListedProject,
): Promise<boolean> {
  if (!project.personal || !readableOffline(handle)) return false;
  const indexedDb = browserStores().indexedDb;
  if (!indexedDb) return false;
  const store = await openIdbStore({ userId: "you", indexedDb });
  try {
    const saved = await store.load(handle.docId);
    if (!saved) return false;
    const { meta } = saved;
    if (
      meta.create?.kind !== "script" ||
      meta.create.home !== projectHome(project.projectId) ||
      (meta.create.workspaceId !== null && meta.create.workspaceId !== "you") ||
      meta.parked ||
      meta.recovering ||
      meta.moving ||
      meta.neverSynced !== handle.status.get().neverSynced
    )
      return false;
    const held = createDoc();
    try {
      if (saved.checkpoint)
        held.applyUpdate(saved.checkpoint.state, ORIGIN_LOAD);
      for (const entry of saved.entries)
        if (entry.kind === "update")
          held.applyUpdate(entry.update, ORIGIN_LOAD);
      if (held.hasPendingStructs()) return false;
      const current = handle.doc().encodeState(),
        bytes = held.encodeState();
      return (
        personalDeskHeld() &&
        readableOffline(handle) &&
        current.length === bytes.length &&
        bytes.every((v, i) => v === current[i])
      );
    } finally {
      held.destroy();
    }
  } finally {
    await store.close();
  }
}

/**
 * The script `docId` as it is now, read whole: its blocks, notes and import record, out of production. A reader holds
 * blocks only, so a script the person may only read has no notes and no import record. Rejects when the device
 * cannot read it whole: never fetched while offline, or refused by the server.
 */
async function documentOf(
  services: ArchiveServices,
  docId: string,
  title: string,
  project: ListedProject,
): Promise<ArchiveDocument> {
  const handle = await services.openHandle(docId);
  try {
    await waitForArchiveNode(handle);
    const localPerson =
      services.userId === "you" && services.personSignedIn === false;
    const held = services.userId === "you" && personalDeskHeld();
    const reading: Reading = held
      ? localPerson && (await personalCopy(handle, project).catch(() => false))
        ? { kind: "doc" }
        : { kind: "unreadable" }
      : await settledReading(handle, localPerson);
    if (reading.kind === "unreadable")
      throw new Error(`${docId} cannot be read whole on this device`);
    const stored = handle.settings.get()["script.format"];
    const script: ScriptForExport = {
      title,
      // with no format of its own a script is a screenplay, the setting's default and the first format
      format: FORMATS.find((id) => id === stored) ?? FORMATS[0],
      ...(reading.kind === "view"
        ? { blocks: [...reading.blocks], notes: [], record: null }
        : contentOf(handle.doc())),
      production: null,
    };
    if ((held || handle.status.get().nodeReady) && script.blocks.length === 0)
      throw new Error(`${docId} cannot be read whole on this device`);
    // Keep the shared handle open while History decides whether the local node holds named drafts.
    const drafts = await draftsOf(services.history, docId);
    return { docId, script, drafts };
  } finally {
    await handle.close();
  }
}

/** An unreadable listed draft makes the archive incomplete, just like an unreadable script. */
async function draftsOf(
  history: ArchiveServices["history"],
  docId: string,
): Promise<ArchiveDraft[]> {
  const drafts: ArchiveDraft[] = [];
  for (const item of await history.archiveDrafts(docId)) {
    const content = await history.content(docId, { versionId: item.id });
    if (content === null) throw new Error("Incomplete named draft");
    drafts.push({
      versionId: item.id,
      name: item.name,
      json: JSON.stringify(content),
    });
  }
  return drafts;
}

/**
 * The archive of the project holding `docId`, named `{project title}.zip`, read one script at a time. Rejects when no
 * index of the person's lists the document, or a script cannot be opened or read whole: an archive never holds a
 * script as an empty file.
 */
export async function writeProjectArchive(
  services: ArchiveServices,
  docId: string,
  now: () => number,
  workspaceId?: string | null,
): Promise<WrittenFile> {
  const project = await projectOf(services, docId, workspaceId);
  if (project === null) throw new Error(`no index lists ${docId}`);
  const documents: ArchiveDocument[] = [];
  for (const script of project.scripts)
    documents.push(
      await documentOf(services, script.docId, script.title, project),
    );
  const assets = await loadArchiveAssetsForProject(
    services,
    project.projectId,
    documents,
  );
  const bytes = writeArchive({
    project: project.title,
    exportedAt: now(),
    documents,
    assets,
  });
  return { bytes, name: uniqueZipName(`${project.title}.zip`) };
}
