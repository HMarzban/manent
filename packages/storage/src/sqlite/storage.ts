// The SQLite driver: the directory and the other control stores in control.sqlite, and one file per home beside it,
// each opened on first use.
import { Database } from "bun:sqlite";
import { existsSync, mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { createSqliteApiKeys } from "../api-keys/sqlite.ts";
import { wellFormedKey } from "../home.ts";
import { createSqliteOutbox } from "../outbox/sqlite.ts";
import type { Home, Storage } from "../ports/index.ts";
import { createSqliteShareLinks } from "../sharing/sqlite.ts";
import { createSqliteTrash } from "../trash/sqlite.ts";
import { createSqliteWorkspaceSettings } from "../workspace/sqlite.ts";
import { createSqliteDirectory } from "./directory.ts";
import type { SqliteDocFile } from "./doc-file.ts";
import { openDocFile } from "./doc-file.ts";
import {
  CONTROL_FILE,
  docFilePath,
  migrate,
  openDatabase,
  transact,
} from "./files.ts";
import type { SqliteDurability } from "./files.ts";

const connections = new WeakMap<
  Storage["directory"],
  { dir: string; control: Database; files: Map<string, SqliteDocFile> }
>();

/** A reserved home can contain an interrupted scratch move (no live WAL), or an
 * old, unused index. Inspect it without creating a file or caching a connection. */
export function canAdoptSqliteHome(
  live: Storage,
  dir: string,
  home: Home,
): boolean {
  // Renaming over a cached handle leaves the next live read on the old file.
  const connection = connections.get(live.directory);
  if (
    !connection ||
    connection.dir !== dir ||
    connection.files.has(wellFormedKey(home))
  )
    return false;
  const path = docFilePath(dir, home);
  if (!existsSync(path)) return true;
  const db = new Database(path, { readonly: true });
  try {
    if (live.directory.documentsIn(home).length === 0) {
      const mode = db
        .query<{ journal_mode: string }, []>("PRAGMA journal_mode")
        .get();
      if (mode?.journal_mode === "delete") return true;
    }
    return (
      db
        .query<unknown, [string]>(
          `SELECT 1 FROM documents WHERE id <> ?1 OR kind <> 'index' OR generation <> 1 OR head_seq <> 0 OR deleted_at IS NOT NULL
       UNION ALL SELECT 1 FROM doc_updates
       UNION ALL SELECT 1 FROM doc_quarantine
       UNION ALL SELECT 1 FROM doc_versions LIMIT 1`,
        )
        .get(home.id) === null
    );
  } finally {
    db.close(true);
  }
}

/** Retire only an empty index placeholder before a seed starts moving files.
 * Keep the original roles until the final adoption transaction replaces them. */
export function releaseEmptySqliteIndex(live: Storage, home: Home): void {
  const connection = connections.get(live.directory);
  if (
    !connection ||
    connection.control.inTransaction ||
    home.kind !== "project"
  )
    throw new RangeError("index needs a separate transaction");
  const { control, dir } = connection;
  transact(control, () => {
    const ids = live.directory.documentsIn(home);
    if (
      ids.length !== 1 ||
      ids[0] !== home.id ||
      live.directory.placeOf(home.id)?.kind !== "index" ||
      live.directory.tombstoneOf(home.id) !== null ||
      !canAdoptSqliteHome(live, dir, home)
    )
      throw new RangeError("existing index data");
    control.run("DELETE FROM doc_directory WHERE doc_id = ?1", [home.id]);
  });
}

/**
 * Storage in `dir`, which is created when missing. StorageError("corrupt") for
 * a file SQLite cannot read or a later build wrote; nothing is migrated downwards.
 */
export function openSqliteStorage(options: {
  dir: string;
  now: () => number;
  durability?: SqliteDurability;
  /** The server and its checkpoint worker read the same growing log through separate caches. */
  compactLogCache?: boolean;
}): Storage {
  const { dir, now, durability } = options;
  mkdirSync(dir, { recursive: true });
  // An exclusive create of the main file alone would still admit an orphaned journal.
  if (durability === "scratch" && readdirSync(dir).length > 0)
    throw new RangeError("a scratch seed needs an empty directory");
  const control = openDatabase(join(dir, CONTROL_FILE), { durability });
  try {
    migrate(control, "control");
  } catch (error) {
    control.close();
    throw error;
  }
  const files = new Map<string, SqliteDocFile>();
  const controlFile = { db: control, now };
  const directory = createSqliteDirectory(controlFile);
  connections.set(directory, { dir, control, files });
  return {
    directory,
    trash: createSqliteTrash(controlFile),
    workspace: createSqliteWorkspaceSettings(controlFile),
    apiKeys: createSqliteApiKeys(controlFile),
    outbox: createSqliteOutbox(controlFile),
    shareLinks: createSqliteShareLinks(controlFile),
    open(home) {
      const key = wellFormedKey(home);
      const file =
        files.get(key) ??
        openDocFile({
          dir,
          home,
          now,
          durability,
          compactLogCache: options.compactLogCache,
        });
      files.set(key, file);
      return file;
    },
    transaction: (fn) => transact(control, fn),
    close() {
      for (const file of files.values()) file.close();
      files.clear();
      control.close();
    },
  };
}
