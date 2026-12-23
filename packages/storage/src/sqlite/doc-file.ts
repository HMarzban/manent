// One home's document file: its log, versions, history, generations, replays, adoptions, production, sharing,
// private-copy and prompter tables over one connection, and the checkpoints file beside it.
import type { Database } from "bun:sqlite";
import { createSqliteAssets } from "../assets/store.ts";
import { crc32 } from "../checksum.ts";
import type {
  AppendItem,
  DocFile,
  DocLog,
  DocumentRow,
  HealingRow,
  Home,
  UpdateOrigin,
  UpdateRow,
} from "../ports/index.ts";
import { COLOR_COUNT, StorageError } from "../ports/index.ts";
import { createSqlitePrivateCopies } from "../private-copy/sqlite.ts";
import { createSqliteProduction } from "../production/sqlite.ts";
import { createSqlitePrompter } from "../prompter/sqlite.ts";
import { createSqliteSharing } from "../sharing/sqlite.ts";
import { createSqliteAdoptions } from "./adoptions.ts";
import { createCheckpointsFile } from "./checkpoints.ts";
import { docFilePath, migrate, openDatabase, transact } from "./files.ts";
import type { SqliteDurability } from "./files.ts";
import { createSqliteGenerations } from "./generations.ts";
import { createSqliteHistory, createSqliteVersions } from "./history.ts";
import { createSqliteReplays } from "./replays.ts";

/** A document file the storage closes when it closes. */
export interface SqliteDocFile extends DocFile {
  close(): void;
}

// The closed sets a stored name is checked against; a member added to a union fails typecheck here.
const ORIGINS = {
  edit: true,
  restore: true,
  import: true,
  replay: true,
  heal: true,
  system: true,
  upstream: true,
} satisfies Record<UpdateOrigin, true>;
const REASONS = {
  quarantine: true,
  behind: true,
  restore: true,
} satisfies Record<HealingRow["reason"], true>;

const isIn = <T extends string>(
  table: Record<T, true>,
  value: string,
): value is T => Object.hasOwn(table, value);

/** A stored name outside its closed set is damage, never a value. */
function member<T extends string>(table: Record<T, true>, value: string): T {
  if (isIn(table, value)) return value;
  throw new StorageError("corrupt");
}

const DOCUMENT = `SELECT id, kind, owner_id AS ownerUserId, generation, head_seq AS headSeq, schema_version AS schemaVersion,
  engine_version AS engineVersion, locked, created_at AS createdAt, deleted_at AS deletedAt FROM documents WHERE id = ?1`;

interface StoredUpdate {
  seq: number;
  update: Uint8Array;
  crc: number;
  userId: string;
  origin: string;
  createdAt: number;
}

function prepareLog(db: Database) {
  return {
    document: db.query<DocumentRow, [string]>(DOCUMENT),
    create: db.query<
      never,
      [string, string, string | null, number, number | null, number]
    >(
      "INSERT INTO documents (id, kind, owner_id, schema_version, engine_version, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6) ON CONFLICT (id) DO NOTHING",
    ),
    append: db.query<
      never,
      [string, number, number, Uint8Array, number, string, string, number]
    >(
      "INSERT INTO doc_updates (doc_id, generation, seq, update_blob, crc32, user_id, origin, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)",
    ),
    head: db.query<never, [string, number]>(
      "UPDATE documents SET head_seq = ?2 WHERE id = ?1",
    ),
    raiseSchema: db.query<never, [string, number]>(
      "UPDATE documents SET schema_version = ?2 WHERE id = ?1 AND schema_version < ?2",
    ),
    setEngineVersion: db.query<never, [string, number]>(
      "UPDATE documents SET engine_version = ?2 WHERE id = ?1",
    ),
    tail: db.query<StoredUpdate, [string, number, number]>(
      'SELECT seq, update_blob AS "update", crc32 AS crc, user_id AS userId, origin, created_at AS createdAt FROM doc_updates WHERE doc_id = ?1 AND generation = ?2 AND seq > ?3 ORDER BY seq',
    ),
    tailThrough: db.query<StoredUpdate, [string, number, number, number]>(
      'SELECT seq, update_blob AS "update", crc32 AS crc, user_id AS userId, origin, created_at AS createdAt FROM doc_updates WHERE doc_id = ?1 AND generation = ?2 AND seq > ?3 AND seq <= ?4 ORDER BY seq',
    ),
    quarantine: db.query<never, [string, number, number, number]>(
      `INSERT INTO doc_quarantine (doc_id, generation, seq, update_blob, crc32, user_id, origin, created_at, quarantined_at)
       SELECT doc_id, generation, seq, update_blob, crc32, user_id, origin, created_at, ?4 FROM doc_updates
       WHERE doc_id = ?1 AND generation = ?2 AND seq = ?3`,
    ),
    drop: db.query<never, [string, number, number]>(
      "DELETE FROM doc_updates WHERE doc_id = ?1 AND generation = ?2 AND seq = ?3",
    ),
  };
}

function prepareLedger(db: Database) {
  return {
    owner: db.query<{ userId: string }, [string, number]>(
      "SELECT user_id AS userId FROM doc_clients WHERE doc_id = ?1 AND client_id = ?2",
    ),
    register: db.query<never, [string, string, number, number, number]>(
      "INSERT INTO doc_clients (doc_id, user_id, client_id, first_seen, acked_clock) VALUES (?1, ?2, ?3, ?4, ?5)",
    ),
    person: db.query<never, [string, string, number]>(
      `INSERT INTO doc_people (doc_id, user_id, color_index, first_seen)
       VALUES (?1, ?2, (SELECT count(*) FROM doc_people WHERE doc_id = ?1) % ${COLOR_COUNT}, ?3) ON CONFLICT (doc_id, user_id) DO NOTHING`,
    ),
    acknowledge: db.query<never, [string, number, number]>(
      "UPDATE doc_clients SET acked_clock = max(acked_clock, ?3) WHERE doc_id = ?1 AND client_id = ?2",
    ),
    ledger: db.query<
      { clientId: number; userId: string; ackedClock: number },
      [string]
    >(
      "SELECT client_id AS clientId, user_id AS userId, acked_clock AS ackedClock FROM doc_clients WHERE doc_id = ?1 ORDER BY client_id",
    ),
    colors: db.query<{ userId: string; colorIndex: number }, [string]>(
      "SELECT user_id AS userId, color_index AS colorIndex FROM doc_people WHERE doc_id = ?1 ORDER BY first_seen, color_index",
    ),
    setRequest: db.query<never, [string, string, string, number]>(
      `INSERT INTO doc_set_requests (doc_id, user_id, device_id, client_seq) VALUES (?1, ?2, ?3, ?4)
       ON CONFLICT (doc_id, user_id, device_id) DO UPDATE SET client_seq = max(client_seq, excluded.client_seq)`,
    ),
    lastSetRequest: db.query<{ clientSeq: number }, [string, string, string]>(
      "SELECT client_seq AS clientSeq FROM doc_set_requests WHERE doc_id = ?1 AND user_id = ?2 AND device_id = ?3",
    ),
    healing: db.query<
      Omit<HealingRow, "reason"> & { reason: string },
      [string]
    >(
      "SELECT reason, verified_seq AS verifiedSeq, flagged_at AS flaggedAt, pre_heal_version_id AS preHealVersionId FROM doc_healing WHERE doc_id = ?1",
    ),
    flag: db.query<never, [string, string, number, number]>(
      `INSERT INTO doc_healing (doc_id, reason, verified_seq, flagged_at) VALUES (?1, ?2, ?3, ?4)
       ON CONFLICT (doc_id) DO UPDATE SET verified_seq = min(verified_seq, excluded.verified_seq)`,
    ),
    notePreHeal: db.query<never, [string, string]>(
      "UPDATE doc_healing SET pre_heal_version_id = ?2 WHERE doc_id = ?1",
    ),
  };
}

type Statements = ReturnType<typeof prepareLog> &
  ReturnType<typeof prepareLedger>;

// A client id nobody holds is registered to `userId`, who gets a colour with their first one; returns its holder.
function register(
  sql: Statements,
  at: number,
  entry: { docId: string; userId: string; clientId: number },
): string {
  const { docId, userId, clientId } = entry;
  const owner = sql.owner.get(docId, clientId)?.userId ?? null;
  if (owner !== null) return owner;
  sql.register.run(docId, userId, clientId, at, 0);
  sql.person.run(docId, userId, at);
  return userId;
}

// Runs inside the caller's transaction.
function appendRow(sql: Statements, item: AppendItem, at: number): number {
  const { docId, generation, update, userId, origin, setRequest } = item;
  const row = sql.document.get(docId);
  if (row?.generation !== generation)
    throw new RangeError(`no document ${docId} at generation ${generation}`);
  const seq = row.headSeq + 1;
  const crc = crc32(update);
  sql.append.run(docId, generation, seq, update, crc, userId, origin, at);
  sql.head.run(docId, seq);
  for (const { clientId, clock } of item.clocks) {
    register(sql, at, { docId, userId, clientId });
    sql.acknowledge.run(docId, clientId, clock);
  }
  if (setRequest !== undefined) {
    const { deviceId, clientSeq } = setRequest;
    sql.setRequest.run(docId, userId, deviceId, clientSeq);
  }
  return seq;
}

// A row whose checksum fails, or whose origin is not one, is corrupt.
function readTail(
  sql: Statements,
  where: [docId: string, generation: number, afterSeq: number],
  throughSeq?: number,
) {
  const rows: UpdateRow[] = [];
  const corrupt: number[] = [];
  const raw =
    throughSeq === undefined
      ? sql.tail.all(...where)
      : sql.tailThrough.all(where[0], where[1], where[2], throughSeq);
  for (const { crc, origin, ...row } of raw) {
    if (crc32(row.update) === crc && isIn(ORIGINS, origin))
      rows.push({ ...row, origin });
    else corrupt.push(row.seq);
  }
  return { rows, corrupt };
}

function createLog(db: Database, sql: Statements, now: () => number): DocLog {
  const log: DocLog = {
    create(doc) {
      const { id, kind, ownerUserId, schemaVersion, engineVersion } = doc;
      return transact(db, () => {
        sql.create.run(
          id,
          kind,
          ownerUserId,
          schemaVersion,
          engineVersion,
          now(),
        );
        const row = sql.document.get(id);
        if (row === null) throw new StorageError("commit_failed");
        return row;
      });
    },
    get: (docId) => sql.document.get(docId),
    append: (item) => transact(db, () => appendRow(sql, item, now())),
    raiseSchema: (docId, toVersion) =>
      transact(db, () => sql.raiseSchema.run(docId, toVersion)),
    setEngineVersion: (docId, version) =>
      transact(db, () => sql.setEngineVersion.run(docId, version)),
    tail(docId, generation, afterSeq, options) {
      const tail = readTail(
        sql,
        [docId, generation, afterSeq],
        options?.throughSeq,
      );
      if (tail.corrupt.length > 0 && options?.quarantine !== false)
        transact(db, () => {
          for (const seq of tail.corrupt) {
            sql.quarantine.run(docId, generation, seq, now());
            sql.drop.run(docId, generation, seq);
            log.flagHealing(docId, "quarantine", seq - 1);
          }
        });
      return tail;
    },
    registerClients: (docId, userId, clientIds) =>
      transact(db, () => {
        const taken: number[] = [];
        for (const clientId of clientIds)
          if (register(sql, now(), { docId, userId, clientId }) !== userId)
            taken.push(clientId);
        return taken;
      }),
    ledger: (docId) =>
      new Map(sql.ledger.all(docId).map(({ clientId, ...e }) => [clientId, e])),
    colors: (docId) =>
      new Map(sql.colors.all(docId).map((p) => [p.userId, p.colorIndex])),
    lastSetRequest: (docId, userId, deviceId) =>
      sql.lastSetRequest.get(docId, userId, deviceId)?.clientSeq ?? 0,
    healing(docId) {
      const row = sql.healing.get(docId);
      if (row === null) return null;
      return { ...row, reason: member(REASONS, row.reason) };
    },
    flagHealing: (docId, reason, verifiedSeq) =>
      transact(db, () => sql.flag.run(docId, reason, verifiedSeq, now())),
    notePreHeal: (docId, versionId) =>
      transact(db, () => sql.notePreHeal.run(docId, versionId)),
  };
  return log;
}

// Each open file's connection, for the page limit a test sets on the driver's own connection.
const connections = new WeakMap<DocFile, Database>();

/** The driver's connection to an open document file; null for a file another driver opened. */
export const connectionOf = (file: DocFile): Database | null =>
  connections.get(file) ?? null;

/** Opens and migrates the home's file. RangeError for a home that is not well formed; StorageError("corrupt") for a file it cannot use. */
export function openDocFile(options: {
  dir: string;
  home: Home;
  now: () => number;
  durability?: SqliteDurability;
  compactLogCache?: boolean;
}): SqliteDocFile {
  const path = docFilePath(options.dir, options.home);
  const db = openDatabase(path, { durability: options.durability });
  try {
    // Keep the log's hot pages without caching the full history twice.
    if (options.compactLogCache) db.run("PRAGMA cache_size = -2048");
    migrate(db, "documents");
  } catch (error) {
    db.close();
    throw error;
  }
  const { now, durability } = options;
  const caches = createCheckpointsFile({
    path: path.replace(/\.sqlite$/, ".checkpoints.sqlite"),
    now,
    durability,
  });
  const log = createLog(db, { ...prepareLog(db), ...prepareLedger(db) }, now);
  const file: SqliteDocFile = {
    home: { ...options.home },
    log,
    versions: createSqliteVersions(db),
    history: createSqliteHistory(db),
    checkpoints: caches.checkpoints,
    generations: createSqliteGenerations({ db, log, now }),
    replays: createSqliteReplays(db),
    measures: caches.measures,
    adoptions: createSqliteAdoptions(db),
    production: createSqliteProduction(db),
    sharing: createSqliteSharing(db),
    privateCopies: createSqlitePrivateCopies(db),
    prompter: createSqlitePrompter(db),
    assets: createSqliteAssets(db),
    transaction: (fn) => transact(db, fn),
    close() {
      caches.close();
      db.close();
    },
  };
  connections.set(file, db);
  return file;
}
