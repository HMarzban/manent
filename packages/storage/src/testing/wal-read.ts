import { Database } from "bun:sqlite";
import { open, readdir } from "node:fs/promises";
import { join } from "node:path";

/** Only a database in WAL mode can keep a reader without blocking the writer.
 * Ordinary files and rollback journals are copied as they are. */
async function usesWal(path: string): Promise<boolean> {
  const file = await open(path, "r");
  try {
    const header = Buffer.alloc(20);
    const { bytesRead } = await file.read(header, 0, 20, 0);
    return (
      bytesRead === 20 &&
      header.toString("ascii", 0, 16) === "SQLite format 3\0" &&
      header[18] === 2 &&
      header[19] === 2
    );
  } finally {
    await file.close();
  }
}

/** Keep the current WALs from being reused while files are copied mid-write.
 * A database without a WAL needs no reader. Opening it could create sidecars
 * or refuse a read-only connection on systems that require a WAL to exist.
 * Read marks protect individual files, not a transaction across databases. */
export async function withWalReadMarks(
  data: string,
  copy: () => Promise<void>,
): Promise<readonly string[]> {
  const readers = new Map<string, Database>();
  try {
    const files = new Set(await readdir(data));
    for (const name of files) {
      if (!name.endsWith(".sqlite") || !files.has(name + "-wal")) continue;
      const path = join(data, name);
      if (!(await usesWal(path))) continue;
      const db = new Database(path, { readonly: true });
      readers.set(name, db);
      db.exec("BEGIN");
      // A deferred transaction takes its read mark only on the first read.
      db.query("SELECT count(*) FROM sqlite_schema").get();
    }
    await copy();
    return [...readers.keys()];
  } finally {
    for (const db of readers.values()) db.close(true);
  }
}
