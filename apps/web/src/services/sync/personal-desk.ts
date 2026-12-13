// A personal browser journal can contain material shared by an earlier demo.
// Keep it readable for backup without sending its old changes to a new studio.
import {
  hasLocalDatabase,
  openIdbAssetStore,
  openIdbStore,
} from "@manent/client-web";
import { ConnectError } from "@manent/sync-client";
import type { LoadedDocument, Transport } from "@manent/sync-client";
import {
  commentsDocId,
  indexDocId,
  isDocKind,
  projectHome,
} from "@manent/sync-protocol";
import { PERSONAL_SEED_KEY, personalDeskHeld } from "../../session.ts";
import { browserStores } from "./device-memory.ts";

type DeskStores = Pick<ReturnType<typeof browserStores>, "local" | "indexedDb">;

// Older Clean profiles can have lost both seed keys. Only a local creation
// request with no trace of server participation can still join its first studio.
function onlyLocal({ meta, entries, syncedBase }: LoadedDocument): boolean {
  return (
    meta.neverSynced &&
    meta.generation === 0 &&
    meta.lastServerSeq === 0 &&
    meta.lastSyncedAt === null &&
    !Object.keys(meta.ackedClocks).length &&
    !meta.parked &&
    !meta.recovering &&
    !meta.moving &&
    !syncedBase &&
    entries.every((e) => !e.acked && (e.kind === "set" || e.own))
  );
}

async function needsProtection(
  indexedDb: IDBFactory | null,
  unbound: boolean,
): Promise<boolean> {
  if (!indexedDb) return true;
  const userId = "you";
  if ((await hasLocalDatabase(indexedDb, userId)) === false) return false;
  const localProjects = new Set<string>();
  const localScripts = new Map<string, string>();
  const references = new Map<string, string>();
  const store = await openIdbStore({ userId, indexedDb });
  try {
    const indexes = new Set([
      indexDocId("user", userId),
      indexDocId("workspace", userId),
    ]);
    for (const { docId } of await store.documents()) {
      const index = indexes.has(docId);
      if (!unbound && !index) return true;
      // Even without its script, a private index can contain both sides of a review.
      const doc = await store.load(docId);
      if (!doc) return true;
      if (unbound && !onlyLocal(doc)) return true;
      const versions = await store.versions(docId);
      if ((await store.recovered(docId)).length) return true;
      if (
        index &&
        !doc.entries.length &&
        !doc.checkpoint &&
        !doc.syncedBase &&
        !versions.length
      )
        continue;
      const create = doc.meta.create;
      if (
        !unbound ||
        !create ||
        !isDocKind(create.kind) ||
        (create.workspaceId !== null && create.workspaceId !== userId) ||
        versions.some((v) => v.uploaded || v.kind === "recovered")
      )
        return true;
      if (index) continue;
      if (create.kind === "index" || create.kind === "comments")
        references.set(docId, create.home);
      else {
        localProjects.add(create.home);
        localScripts.set(commentsDocId(docId), create.home);
      }
    }
  } finally {
    await store.close();
  }
  // Project indexes and comments can belong to another writer's script.
  for (const [id, home] of references) {
    if (localScripts.get(id) === home) continue;
    if (
      !localProjects.has(home) ||
      id !== indexDocId("project", home.slice("project:".length))
    )
      return true;
  }
  const assets = await openIdbAssetStore({ userId, indexedDb });
  try {
    return (await assets.listPendingAssets()).some(
      (asset) => !localProjects.has(projectHome(asset.projectId)),
    );
  } finally {
    await assets.close();
  }
}

/** Capture both bindings before any asynchronous read. A newer tab can take precedence. */
export function deskBinding(local: Storage | null): string | null {
  return (
    local?.getItem(PERSONAL_SEED_KEY) ?? local?.getItem("manent.seed") ?? null
  );
}

// Private markers never become a demo seed and never authorise a request.
const SOURCE_PREFIX = "urn:manent:local-source:";

function named(seed: unknown): seed is string {
  return (
    typeof seed === "string" &&
    seed.trim() !== "" &&
    !seed.startsWith(SOURCE_PREFIX)
  );
}

export async function confirmPersonalSeed(
  stores: DeskStores,
  seedId: string | null,
  before = deskBinding(stores.local),
): Promise<boolean> {
  if (!named(seedId)) return false;
  return bindDesk(stores, seedId, before);
}

async function bindDesk(
  { local, indexedDb }: DeskStores,
  seedId: string,
  before: string | null,
): Promise<boolean> {
  if (!local || before === "") return false;
  const protect =
    before !== seedId &&
    (await needsProtection(indexedDb, before === null).catch(() => true));
  if (before !== deskBinding(local)) return false;
  if (protect) {
    local.setItem(PERSONAL_SEED_KEY, "");
    globalThis.dispatchEvent(new Event(PERSONAL_SEED_KEY));
    return false;
  }
  if (local.getItem(PERSONAL_SEED_KEY) !== seedId)
    local.setItem(PERSONAL_SEED_KEY, seedId);
  return true;
}

/** A tab that started offline must check the studio before sending any old work. */
export async function checkPersonalStudio(baseUrl: string): Promise<void> {
  try {
    const stores = browserStores();
    const before = deskBinding(stores.local);
    if (before === "") throw new ConnectError("sign_in");
    const answer = await fetch(baseUrl + "/api/demo", { cache: "no-store" });
    const body: unknown = answer.status === 200 ? await answer.json() : null;
    const seed = Reflect.get(Object(body), "seedId");
    const blank = seed === null && Reflect.get(Object(body), "demo") === true;
    let confirmed: boolean;
    if (blank || answer.status === 404) {
      const kind = blank ? "blank" : "ordinary";
      const source = SOURCE_PREFIX + kind + ":" + new URL(baseUrl).origin;
      confirmed = await bindDesk(stores, source, before);
    } else if (named(seed)) confirmed = await bindDesk(stores, seed, before);
    else throw new ConnectError("unreachable");
    if (!confirmed)
      throw new ConnectError(
        deskBinding(stores.local) === "" ? "sign_in" : "unreachable",
      );
  } catch (cause) {
    throw cause instanceof ConnectError
      ? cause
      : new ConnectError("unreachable", { cause });
  }
}

export function personalTransport(
  transport: Transport,
  baseUrl: string,
): Transport {
  const send = async <T>(request: () => Promise<T>): Promise<T> => {
    await checkPersonalStudio(baseUrl);
    if (personalDeskHeld()) throw new ConnectError("sign_in");
    return request();
  };
  return {
    ...transport,
    connect: (handlers) => send(() => transport.connect(handlers)),
    createDocument: (request) => send(() => transport.createDocument(request)),
    replay: (request) => send(() => transport.replay(request)),
  };
}
