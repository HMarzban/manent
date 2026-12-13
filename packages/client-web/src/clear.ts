// What Manent keeps in this browser: telling whether a person's store exists, and clearing it all.
import { localDatabaseName } from "./idb-store.ts";
import { nudgeIdbRelease } from "./idb-tx.ts";
import type { IdbBroadcastChannelLike } from "./idb-tx.ts";

// every person's database name starts with this
const DATABASE_PREFIX = localDatabaseName("");

const KEY_PREFIX = "manent.";

// keys that outlive a browser clear: device identity and the writer's clean-workspace choice
const KEPT_KEYS = new Set(["manent.device.id", "manent.workspace.clean"]);

/** Answers null when there is no IndexedDB or the browser cannot list its databases; never opens one. */
export async function hasLocalDatabase(
  indexedDb: IDBFactory | null,
  userId: string,
): Promise<boolean | null> {
  if (typeof indexedDb?.databases !== "function") return null;
  const name = localDatabaseName(userId);
  try {
    return (await indexedDb.databases()).some((info) => info.name === name);
  } catch {
    // a browser that refuses the listing cannot say, which is what null means
    return null;
  }
}

export interface DeleteDatabaseOptions {
  readonly onBlocked?: (event: IDBVersionChangeEvent) => void;
  readonly createChannel?: (name: string) => IdbBroadcastChannelLike | null;
}

/** Deletes `name`, nudging peer tabs via `manent:idb-release` and invoking `onBlocked` if another tab holds it open. */
export function deleteDatabase(
  indexedDb: IDBFactory,
  name: string,
  options?: DeleteDatabaseOptions,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = indexedDb.deleteDatabase(name);
    request.addEventListener("blocked", (event) => {
      nudgeIdbRelease(indexedDb, name, options?.createChannel);
      options?.onBlocked?.(event);
    });
    request.addEventListener("success", () => resolve());
    request.addEventListener("error", () => reject(request.error));
  });
}

async function clearDatabases(
  indexedDb: IDBFactory,
  kept: string | null,
  options?: DeleteDatabaseOptions,
): Promise<Set<string>> {
  const names = (await indexedDb.databases()).flatMap(({ name }) =>
    name?.startsWith(DATABASE_PREFIX) && name !== kept ? [name] : [],
  );
  // a database that cannot be deleted is passed over; the others are still deleted
  const results = await Promise.allSettled(
    names.map((name) => deleteDatabase(indexedDb, name, options)),
  );
  const retained = new Set(kept === null ? [] : [kept]);
  results.forEach((result, index) => {
    if (result.status === "rejected") retained.add(names[index]!);
  });
  return retained;
}

function clearKeys(
  storage: Storage,
  retained?: ReadonlySet<string> | null,
): void {
  const keys = Array.from({ length: storage.length }, (_, index) =>
    storage.key(index),
  );
  const prefix = "manent.seed.";
  for (const key of keys) {
    if (!key?.startsWith(KEY_PREFIX) || KEPT_KEYS.has(key)) continue;
    if (
      key.startsWith(prefix) &&
      (retained === null ||
        retained?.has(localDatabaseName(key.slice(prefix.length))))
    )
      continue;
    storage.removeItem(key);
  }
}

interface BrowserData extends DeleteDatabaseOptions {
  indexedDb: IDBFactory | null;
  local: Storage | null;
  session: Storage | null;
}

/** Explicitly clearing this device removes every person's database. */
export function clearManentData(options: BrowserData): Promise<void> {
  return clear(options, null);
}

/** A studio reset leaves the personal journal on this device, including its pending assets. */
export function clearDemoData(
  options: BrowserData,
  personalUserId: string,
): Promise<void> {
  return clear(options, localDatabaseName(personalUserId));
}

/** A store that is missing or refuses is passed over. */
async function clear(options: BrowserData, kept: string | null): Promise<void> {
  const { indexedDb, local, session, onBlocked, createChannel } = options;
  let retained: ReadonlySet<string> | null = null;
  try {
    if (indexedDb)
      retained = await clearDatabases(indexedDb, kept, {
        onBlocked,
        createChannel,
      });
  } catch {
    // a browser that cannot list its databases leaves none that can be found
  }
  // Keep the original binding until any tabs holding the journal have closed.
  for (const storage of [local, session]) {
    try {
      if (storage) clearKeys(storage, storage === local ? retained : undefined);
    } catch {
      // a storage the browser blocks holds nothing Manent can clear
    }
  }
}
