import { afterAll, expect, spyOn, test } from "bun:test";
import { existsSync } from "node:fs";
import * as fs from "node:fs/promises";
import { join } from "node:path";
import { createDoc, scriptBody } from "@manent/crdt";
import { blockView } from "@manent/schema";
import { openSqliteStorage } from "@manent/storage";
import { createTempTrees } from "@manent/testkit";
import { HOME, docIdOf } from "../server/support.ts";
import { copyCut } from "../server/power-loss/power-loss.bench.ts";
import { markerLines } from "../server/power-loss/readout.ts";
import { createCutAudit } from "../server/power-loss/report.ts";

const docId = docIdOf(0);
const trees = createTempTrees("manent-private-");
afterAll(() => trees.removeAll());
const first = "private marker one";
const second = "private marker two";
const closed = (dataDir: string) => ({ dataDir, stop: async () => {} });
const writers = { maxServerSeq: 2, rejected: 0, recovered: 0 };
const file = `project-${HOME.id}.sqlite`;

function edits(opening = first) {
  const doc = createDoc({ clientId: 17 });
  const updates: Uint8Array[] = [];
  doc.subscribe((bytes) => updates.push(bytes));
  for (const [i, text] of [opening, second].entries())
    scriptBody(doc).write((writer) =>
      writer.insertBlocks(null, [
        {
          type: "block",
          attrs: { id: "b" + String(i).padStart(15, "0"), type: "action" },
          content: [{ type: "text", text }],
        },
      ]),
    );
  doc.destroy();
  return updates;
}

async function saved(updates: Uint8Array[]) {
  const dir = await trees.tree({});
  const store = openSqliteStorage({ dir: join(dir, "data"), now: () => 10 });
  try {
    const log = store.open(HOME).log;
    log.create({
      id: docId,
      kind: "script",
      ownerUserId: null,
      schemaVersion: 1,
      engineVersion: 0,
    });
    for (const update of updates)
      log.append({
        docId,
        generation: 1,
        userId: "private author",
        update,
        origin: "edit",
        clocks: [],
      });
  } finally {
    store.close();
  }
  return dir;
}

async function header(dir: string, pages: number, cycle: number) {
  const db = Buffer.alloc(100),
    wal = Buffer.alloc(32);
  db.write("SQLite format 3\0");
  db.writeUInt32BE(pages, 28);
  wal.writeUInt32BE(0x377f0682);
  wal.writeUInt32BE(cycle, 12);
  wal.writeUInt32BE(cycle + 37, 16);
  await Bun.write(join(dir, "data", file), db);
  await Bun.write(join(dir, "data", file + "-wal"), wal);
}

test("a shorter reader log is checked against the closed writer without changing either input", async () => {
  const rows = edits();
  const source = await saved(rows),
    target = await saved(rows.slice(0, 1));
  const bytes = () =>
    Promise.all(
      [source, target].map((dir) => Bun.file(join(dir, "data", file)).bytes()),
    );
  const before = await bytes();
  const audit = createCutAudit(docId, { pid: 73 });
  const run = (lines: string[]) =>
    audit.observe({
      source,
      target,
      acknowledged: [first, second],
      writers,
      copy: async () => {},
      read: async (record) => record(new Set(lines)),
    });
  await run([first]);
  await run([first, second]);
  const result = await audit.finish(closed(source));
  const counts = Object.fromEntries(result.map((m) => [m.metric, m.samples]));
  expect(counts.acked_lost).toEqual([1]);
  expect(counts.cut_missing).toEqual([1, 0]);
  expect(counts.first_miss_cut).toEqual([1]);
  expect(counts.first_miss_reader_rows).toEqual([1]);
  expect(counts.first_miss_writer_rows).toEqual([2]);
  expect(counts.first_miss_matching_prefix).toEqual([1]);
  expect(counts.first_miss_absent_from_writer).toEqual([0]);
  expect(counts.first_miss_absent_from_reader_log).toEqual([1]);
  expect(JSON.stringify(result)).not.toContain("private");
  expect(await bytes()).toEqual(before);
});

test("reader failure preserves its cause and original pre-open page and WAL observations", async () => {
  const source = await trees.tree({}),
    target = await trees.tree({});
  await header(source, 97, 2);
  const audit = createCutAudit(docId, { pid: 73 });
  const failure = Object.assign(new Error("private path"), {
    code: "SQLITE_CORRUPT",
  });
  const calls: string[] = [];
  await expect(
    audit.observe({
      source,
      target,
      acknowledged: [first, second],
      writers,
      async copy() {
        calls.push("copy");
        await header(target, 97, 3);
        await header(source, 117, 3);
      },
      async read() {
        calls.push("read");
        await header(target, 118, 4);
        throw failure;
      },
    }),
  ).rejects.toBe(failure);
  const lines: string[] = [];
  await audit.finish(closed(source), (s: string) => lines.push(s));
  expect(calls).toEqual(["copy", "read"]);
  expect(lines.length).toBe(1);
  expect(JSON.parse(lines[0]!)).toMatchObject({
    cut: 1,
    phase: "reader",
    acknowledged: 2,
    max_server_seq: 2,
    missing: null,
    pages_before: 97,
    pages_copy: 97,
    pages_after: 117,
    wal_changed: 1,
    wal_matches_after: 1,
    reader_rows: null,
    writer_rows: null,
  });
  expect(lines[0]).not.toContain("private");
});

test("a failed staging copy is never retried and records no fictitious reader loss", async () => {
  const source = await trees.tree({}),
    target = await trees.tree({});
  const audit = createCutAudit(docId, { pid: 73 });
  const cause = new Error("private staging path");
  let copies = 0,
    reads = 0;
  await expect(
    audit.observe({
      source,
      target,
      acknowledged: [first],
      writers,
      async copy() {
        copies++;
        throw cause;
      },
      async read() {
        reads++;
      },
    }),
  ).rejects.toBe(cause);
  const lines: string[] = [];
  await audit.finish(closed(source), (s: string) => lines.push(s));
  expect([copies, reads]).toEqual([1, 0]);
  expect(JSON.parse(lines[0]!)).toMatchObject({
    cut: 1,
    phase: "copy",
    missing: null,
    pages_copy: null,
    reader_rows: null,
    writer_rows: null,
  });
  expect(lines[0]).not.toContain("private");
});

test("an unreadable later cut keeps its known head and the earlier loss union", async () => {
  const source = await saved(edits());
  const broken = await saved([new Uint8Array([255])]);
  const read = new Error("private read");
  const audit = createCutAudit(docId, { pid: 73 });
  const options = {
    source,
    target: source,
    acknowledged: [first, second],
    writers,
    copy: async () => {},
  };
  await audit.observe({
    ...options,
    read: async (record) => record(new Set([first])),
  });
  await expect(
    audit.observe({
      ...options,
      target: broken,
      async read() {
        throw read;
      },
    }),
  ).rejects.toBe(read);
  const lines: string[] = [];
  const results = await audit.finish(closed(source), (line) =>
    lines.push(line),
  );
  expect(results[0]).toEqual({
    metric: "acked_lost",
    unit: "count",
    samples: [1],
  });
  expect(lines).toHaveLength(2);
  expect(JSON.parse(lines[0]!)).toMatchObject({
    cut: 1,
    missing: 1,
    reader_head: 2,
    absent_from_reader_log: 0,
    absent_from_writer: 0,
  });
  expect(JSON.parse(lines[1]!)).toMatchObject({
    cut: 2,
    phase: "reader",
    reader_head: 1,
    absent_from_reader_log: null,
    matching_prefix: null,
    writer_rows: 2,
    absent_from_writer: 0,
    missing: null,
    recorded_union: 1,
  });
  expect(lines.join("")).not.toContain("private");
});

test("equal row counts cannot hide a different journal or a missing writer marker", async () => {
  const source = await saved(edits().slice(0, 1)),
    target = await saved(edits(second).slice(0, 1));
  const audit = createCutAudit(docId, { pid: 73 });
  await audit.observe({
    source,
    target,
    acknowledged: [second],
    writers,
    copy: async () => {},
    read: async (record) => record(new Set()),
  });
  const counts = Object.fromEntries(
    (await audit.finish(closed(source))).map((m) => [m.metric, m.samples]),
  );
  expect(counts.acked_lost).toEqual([1]);
  expect(counts.first_miss_absent_from_writer).toEqual([1]);
  expect(counts.first_miss_matching_prefix).toEqual([0]);
  expect(counts.first_miss_absent_from_reader_log).toEqual([0]);
});

test("a stop refusal keeps its cause and still removes the disposable project", async () => {
  const source = await saved(edits());
  const audit = createCutAudit(docId, { pid: 73 });
  const problem = new Error("stop refused");
  const remove = spyOn(fs, "rm");
  try {
    await audit.observe({
      source,
      target: source,
      acknowledged: [first],
      writers,
      copy: async () => {},
      read: async (record) => record(new Set()),
    });
    await expect(
      audit.finish({
        dataDir: source,
        async stop() {
          throw problem;
        },
      }),
    ).rejects.toBe(problem);
    const removed = remove.mock.calls.map(([path]) => String(path));
    expect(removed).toHaveLength(1);
    expect(existsSync(removed[0]!)).toBe(false);
    expect(existsSync(source)).toBe(true);
  } finally {
    remove.mockRestore();
  }
});

for (const when of ["before", "copy", "reader", "replacement"] as const)
  test(
    "a cut requires the original live writer through the reader: " + when,
    async () => {
      const source = await saved(edits());
      const writer: { pid: number | null } = { pid: 73 };
      const audit = createCutAudit(docId, writer);
      const calls: string[] = [];
      const cut = () =>
        audit.observe({
          source,
          target: source,
          acknowledged: [first, second],
          writers,
          async copy() {
            calls.push("copy");
            if (when === "copy") writer.pid = null;
          },
          async read(record) {
            calls.push("reader");
            record(new Set([first, second]));
            if (when === "reader") writer.pid = null;
            if (when === "replacement") writer.pid = 74;
          },
        });
      if (when === "before") writer.pid = null;
      const lines: string[] = [];
      try {
        await expect(cut()).rejects.toThrow(
          "the original writer stopped during cut 1",
        );
      } finally {
        await audit.finish(closed(source), (line) => lines.push(line));
      }
      expect(calls).toEqual(when === "before" ? [] : ["copy", "reader"]);
      expect(lines).toHaveLength(1);
      expect(JSON.parse(lines[0]!)).toMatchObject({
        cut: 1,
        writer_running: 0,
        acknowledged: 2,
        missing: when === "before" ? null : 0,
      });
      expect(lines[0]).not.toContain("private");
    },
  );

test("a writer exit preserves a prior loss and identifies the interrupted cut", async () => {
  const source = await saved(edits());
  const writer: { pid: number | null } = { pid: 73 };
  const audit = createCutAudit(docId, writer);
  const cut = (held: readonly string[]) =>
    audit.observe({
      source,
      target: source,
      acknowledged: [first, second],
      writers,
      copy: async () => {},
      read: async (record) => record(new Set(held)),
    });
  await cut([first]);
  await cut([first, second]);
  writer.pid = null;
  const lines: string[] = [];
  try {
    await expect(cut([first, second])).rejects.toThrow(
      "the original writer stopped during cut 3",
    );
  } finally {
    await audit.finish(closed(source), (line) => lines.push(line));
  }
  const observations = lines.map((line) => JSON.parse(line));
  expect(observations).toHaveLength(2);
  expect(observations[0]).toMatchObject({
    cut: 1,
    missing: 1,
    recorded_union: 1,
  });
  expect(observations[1]).toMatchObject({
    cut: 3,
    writer_running: 0,
    recorded_union: 1,
  });
});

test("sharing restarts the setup server before the first cut, then the writer must stay", async () => {
  const source = await saved(edits());
  const writer: { pid: number | null } = { pid: 73 };
  const audit = createCutAudit(docId, writer);
  const seen: (number | null)[] = [];
  const cut = () =>
    audit.observe({
      source,
      target: source,
      acknowledged: [first, second],
      writers,
      async copy() {
        seen.push(writer.pid);
      },
      read: async (record) => record(new Set([first, second])),
    });
  const lines: string[] = [];
  // shareScript stops the setup server to grant the writers their roles.
  writer.pid = 74;
  try {
    await cut();
    await cut();
    writer.pid = 75;
    await expect(cut()).rejects.toThrow(
      "the original writer stopped during cut 3",
    );
  } finally {
    await audit.finish(closed(source), (line) => lines.push(line));
  }
  expect(seen).toEqual([74, 74]);
  expect(lines).toHaveLength(1);
  expect(JSON.parse(lines[0]!)).toMatchObject({
    cut: 3,
    writer_running: 0,
    recorded_union: 0,
  });
});

test("replay checks complete marker lines, including a missing middle line and a shared prefix", async () => {
  const source = await saved(edits("dana 0\ndana 1\ndana 10"));
  const target = await saved(edits("dana 0\ndana 10"));
  const audit = createCutAudit(docId, { pid: 73 });
  await audit.observe({
    source,
    target,
    acknowledged: ["dana 0", "dana 1", "dana 10", second],
    writers,
    copy: async () => {},
    read: async (record) => record(new Set(["dana 0", "dana 10", second])),
  });
  const counts = Object.fromEntries(
    (await audit.finish(closed(source))).map((m) => [m.metric, m.samples]),
  );
  expect(counts.cut_missing).toEqual([1]);
  expect(counts.first_miss_absent_from_reader_log).toEqual([1]);
  expect(counts.first_miss_absent_from_writer).toEqual([0]);
});

test("the full control requires one exact marker per block", () => {
  const block = blockView({
    type: "block",
    attrs: { id: "b000000000000001", type: "action" },
    content: [{ type: "text", text: "dana 1\ndana 10" }],
  });
  expect(markerLines(block, "standard")).toEqual(["dana 1", "dana 10"]);
  expect(markerLines(block, "full")).toEqual(["dana 1\ndana 10"]);
});

test("a live cut reports which real database files held read marks", async () => {
  const source = await saved(edits());
  const store = openSqliteStorage({ dir: join(source, "data"), now: () => 20 });
  try {
    const { log } = store.open(HOME);
    log.append({
      docId,
      generation: 1,
      userId: "private author",
      update: edits()[0]!,
      origin: "edit",
      clocks: [],
    });
    const marked = await copyCut(source, await trees.tree({}));
    expect(marked).toContain(file);
    expect(marked).toContain("control.sqlite");
  } finally {
    store.close();
  }
  // Closing a handle need not unlink its WAL. Check the files that actually remain.
  const names = await fs.readdir(join(source, "data"));
  const existing = names.filter(
    (name) => name.endsWith(".sqlite") && names.includes(name + "-wal"),
  );
  expect((await copyCut(source, await trees.tree({}))).toSorted()).toEqual(
    existing.toSorted(),
  );
  const cold = await trees.tree({});
  await fs.mkdir(join(cold, "data"));
  await fs.copyFile(join(source, "data", file), join(cold, "data", file));
  expect(await copyCut(cold, await trees.tree({}))).toEqual([]);
  expect(await fs.readdir(join(cold, "data"))).toEqual([file]);
});
