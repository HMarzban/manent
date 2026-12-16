// Power-cut evidence. Header samples never open a SQLite connection. Replay only disposable clones.
import { closeSync, openSync, readSync } from "node:fs";
import { copyFile } from "node:fs/promises";
import { join } from "node:path";
import { createDoc, ORIGIN_LOAD, scriptBody } from "@manent/crdt";
import { blocksOf, blockText } from "@manent/schema";
import type { BlockView } from "@manent/schema";
import { openSqliteStorage } from "@manent/storage";
import type { TempTrees } from "@manent/testkit";
import { benchMode } from "../../env.ts";
import { HOME } from "../support.ts";

export const PROJECT = `project-${HOME.id}.sqlite`;

// Keep the original one-block-per-marker workload as the full control.
export const FIXTURES = {
  quick: { cuts: 5, linesPerBlock: 1 },
  standard: { cuts: 50, linesPerBlock: 16 },
  full: { cuts: 50, linesPerBlock: 1 },
} as const;

/** The live view and offline replay both compare whole lines, including the last in a block. */
export function markerLines(
  block: BlockView,
  mode: ReturnType<typeof benchMode>,
): string[] {
  const text = blockText(block);
  return FIXTURES[mode].linesPerBlock === 1 ? [text] : text.split("\n");
}

// Fixed-size file reads only. Opening a live SQLite connection could alter WAL reuse.
function header(path: string, size: number): Buffer | null {
  try {
    const fd = openSync(path, "r");
    try {
      const b = Buffer.alloc(size);
      return readSync(fd, b, 0, b.length, 0) === b.length ? b : null;
    } finally {
      closeSync(fd);
    }
  } catch {
    return null;
  }
}

export function sampleHeaders(root: string) {
  const path = join(root, "data", PROJECT);
  const db = header(path, 100),
    wal = header(path + "-wal", 32);
  const magic = wal?.readUInt32BE(0);
  return {
    pages:
      db?.toString("latin1", 0, 16) === "SQLite format 3\0" &&
      db.readUInt32BE(24) === db.readUInt32BE(92)
        ? db.readUInt32BE(28)
        : null,
    salt:
      magic === 0x377f0682 || magic === 0x377f0683
        ? wal?.toString("hex", 16, 24)
        : undefined,
  };
}

// Replay the journal without checkpoints. Only disposable clones are opened.
function inspect(
  dir: string | null,
  docId: string,
  expected: readonly string[],
  through?: number,
) {
  const result: {
    head?: number;
    rows?: number;
    missing?: number;
    digest?: string;
  } = {};
  if (dir === null) return result;
  try {
    const storage = openSqliteStorage({ dir, now: Date.now });
    const doc = createDoc();
    try {
      const { log } = storage.open(HOME);
      const row = log.get(docId);
      if (!row) return result;
      result.head = row.headSeq;
      const { rows, corrupt } = log.tail(docId, row.generation, 0, {
        quarantine: false,
      });
      result.rows = rows.length;
      if (corrupt.length || rows.some((r, i) => r.seq !== i + 1)) return result;
      const hash = new Bun.CryptoHasher("sha256").update(
        String(row.generation),
      );
      for (const [i, r] of rows.entries()) {
        if (through === undefined || i < through)
          hash.update("/" + r.update.length + ":").update(r.update);
        doc.applyUpdate(r.update, ORIGIN_LOAD);
      }
      if (doc.hasPendingStructs()) return result;
      const mode = benchMode();
      const lines = new Set(
        blocksOf(scriptBody(doc).materialize()).flatMap((block) =>
          markerLines(block, mode),
        ),
      );
      result.missing = expected.filter((m) => !lines.has(m)).length;
      if (rows.length) result.digest = hash.digest("hex");
    } finally {
      doc.destroy();
      storage.close();
    }
  } catch {
    // Keep a readable head even if SQLite could not read the update table.
  }
  return result;
}

export async function cloneProject(scratch: TempTrees, root: string) {
  try {
    const dir = await scratch.tree({});
    const file = join(root, "data", PROJECT);
    const dest = join(dir, PROJECT);
    await copyFile(file, dest);
    try {
      await copyFile(file + "-wal", dest + "-wal");
    } catch (e) {
      if (!(e instanceof Error && "code" in e && e.code === "ENOENT"))
        return null;
    }
    return dir;
  } catch {
    return null;
  }
}

/** Inspect clones after shutdown. A reader may have changed its copy before it closed.
 * Only compare hashes of sequence-ordered, CRC-checked update bytes in one generation. */
export function compareJournals(
  docId: string,
  copy: string | null,
  source: string | null,
  check: readonly string[],
) {
  const reader = inspect(copy, docId, check);
  const writer = inspect(source, docId, check, reader.rows);
  return {
    reader_head: reader.head ?? null,
    reader_rows: reader.rows ?? null,
    writer_head: writer.head ?? null,
    writer_rows: writer.rows ?? null,
    matching_prefix:
      reader.digest && writer.digest && writer.rows === writer.head
        ? Number(reader.digest === writer.digest)
        : null,
    absent_from_reader_log: reader.missing ?? null,
    absent_from_writer:
      writer.head === writer.rows ? (writer.missing ?? null) : null,
  };
}
