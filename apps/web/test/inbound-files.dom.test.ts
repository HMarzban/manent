import { withDom } from "@manent/testkit/dom";
import { afterEach, test, expect, spyOn } from "bun:test";
import { readFountain, decodeText } from "@manent/formats";
import {
  createDoc,
  jsonMap,
  IMPORT_MAP,
  IMPORT_RECORD_KEY,
  ORIGIN_LOAD,
  scriptBody,
} from "@manent/crdt";
import { blockText, blockView, blocksOf } from "@manent/schema";
import { fixtureBytes, counter } from "@manent/formats/testing";
import { createMemoryStoreSpace } from "@manent/sync-client";
import { createValue } from "@manent/ui";
import * as intake from "../src/import/file-intake.ts";
import { watchRefusedFiles } from "../src/desktop/file-messages.ts";
import {
  forgetSelection,
  publishSelection,
} from "../src/handlers/shown-workspace.ts";
import {
  registerPendingFileOpener,
  readyFileOpener,
} from "../src/import/open-files.ts";
import { processLaunchFiles } from "../src/pwa/launch-queue.ts";
import type { PersonServices } from "../src/services/ports.ts";
import { createPersonServices } from "../src/services/services.ts";
import { bindGuard } from "../src/state/guard.ts";
import { createPersonStore } from "../src/state/person.store.ts";
import { fakeHost, recordingQueue } from "./desktop.fixtures.ts";
import {
  createNavigation,
  fakeApi,
  testEnvironment,
} from "./services.fixtures.ts";
import { turn, until } from "./sync.fixtures.ts";
withDom();
const bytes = fixtureBytes("fountain/elements.fountain");
const name = "elements.fountain";
const studio = "demo-ws-fr";
const other = "medium";
const expected = readFountain(decodeText(bytes), {
  ids: counter(),
  titlePage: true,
}).blocks.map((b) => blockText(blockView(b)));

let clean = () => {};
afterEach(() => clean());

function screen() {
  const stores = createMemoryStoreSpace();
  const env = testEnvironment({}, stores);
  bindGuard(env.guard);
  const usePerson = createPersonStore(null);
  const route = createNavigation({ routeId: "/", href: "/", search: {} });
  const work: Promise<unknown>[] = [];
  let services: PersonServices | null = null;
  const close = () => {
    if (!services) return;
    forgetSelection(services);
    env.personServices.set(null);
    services.dispose();
    services = null;
  };
  clean = close;
  function choose(userId: string, room: string, commit = true) {
    close();
    const person = { userId, name: userId, token: "fixture-" + userId };
    usePerson.getState().setPerson(person);
    services = createPersonServices({
      ...env,
      person,
      usePerson,
      router: route.navigation,
      demo: createValue(false),
      api: fakeApi(),
    });
    if (commit) env.personServices.set(services);
    publishSelection(services, room, room);
    const real = services.library.importProject.bind(services.library);
    services.library.importProject = (ws, project) => {
      const result = real(ws, project);
      work.push(result);
      return result;
    };
  }
  function switchTo(change: string) {
    if (change === "person") choose("sam", other);
    if (change === "workspace") publishSelection(services!, other, other);
  }
  async function settled() {
    await services!.ready;
    const active = await readyFileOpener();
    if (!active) throw Error("missing opener");
    const open = active.open.bind(active);
    active.open = (files) => {
      const done = open(files);
      work.push(done);
      return done;
    };
    await turn();
  }
  async function outcome() {
    await turn();
    await Promise.all(work);
    const saved = [];
    for (const userId of ["dana", "sam"]) {
      const store = stores.store(userId);
      for (const meta of await store.documents()) {
        if (meta.create?.kind !== "script") continue;
        const held = await store.load(meta.docId);
        expect(held?.entries.some((e) => e.kind === "update" && e.own)).toBe(
          true,
        );
        const doc = createDoc();
        try {
          if (held?.checkpoint)
            doc.applyUpdate(held.checkpoint.state, ORIGIN_LOAD);
          for (const e of held!.entries)
            if (e.kind === "update") doc.applyUpdate(e.update, ORIGIN_LOAD);
          expect(
            blocksOf(scriptBody(doc).materialize()).map(blockText),
          ).toEqual(expected);
          const record = jsonMap(doc, IMPORT_MAP).get(IMPORT_RECORD_KEY);
          expect(record).toMatchObject({
            fileName: name,
            importedByUserId: userId,
            fileSha256: await crypto.subtle
              .digest("SHA-256", new Uint8Array(bytes))
              .then((value) => new Uint8Array(value).toHex()),
          });
        } finally {
          doc.destroy();
        }
        saved.push([userId, meta.create.workspaceId]);
      }
    }
    return { saved, visits: route.visited.length };
  }
  return {
    choose,
    switchTo,
    settled,
    outcome,
    shown: env.personServices,
    commit: () => env.personServices.set(services),
    saved: () => route.visited.length !== 0,
  };
}
const same = { saved: [["dana", studio]], visits: 1 };
const cancelled = { saved: [], visits: 0 };

for (const change of ["stable", "person", "workspace"]) {
  test("launch file during a delayed read: " + change, async () => {
    const s = screen();
    s.choose("dana", studio);
    await s.settled();
    let release!: (file: File) => void;
    const handle = new Promise<File>((r) => {
      release = r;
    });
    const delivery = processLaunchFiles([
      { kind: "file", name, getFile: () => handle },
    ]);
    s.switchTo(change);
    if (change === "person") await s.settled();
    release(new File([new Uint8Array(bytes)], name));
    await delivery;
    expect(await s.outcome()).toEqual(change === "stable" ? same : cancelled);
  });
  test("desktop file received before lazy dispatch: " + change, async () => {
    const host = fakeHost();
    const s = screen();
    s.choose("dana", studio);
    await s.settled();
    const stop = watchRefusedFiles({ host, queue: recordingQueue() });
    try {
      host.emit({
        v: 1,
        t: "files_opened",
        files: [{ name, bytes: bytes.toBase64() }],
        refused: [],
      });
      s.switchTo(change);
      if (change === "person") await s.settled();
      await import("../src/desktop/opened-files.ts");
      await turn();
      expect(await s.outcome()).toEqual(change === "stable" ? same : cancelled);
    } finally {
      stop();
    }
  });
}

for (const replace of [false, true]) {
  test(
    replace
      ? "a pending desktop reader cannot pass its file to the next person"
      : "only the selected desktop reader opens the file, once it is ready",
    async () => {
      const host = fakeHost();
      const s = screen();
      const registration = spyOn(intake, "registerPendingFileOpener");
      try {
        s.choose("dana", studio);
        const deps = registration.mock.calls[0]?.[1];
        if (!deps) throw Error("the reader needs its original services");
        await s.settled();
        const old = await readyFileOpener();
        if (!old) throw Error("missing current opener");
        const selected = spyOn(old, "open");
        const pending = Promise.withResolvers<typeof old>();
        registerPendingFileOpener(pending.promise, deps);
        const stop = watchRefusedFiles({
          host,
          queue: recordingQueue(),
          shown: s.shown,
        });
        try {
          host.emit({
            v: 1,
            t: "files_opened",
            files: [{ name, bytes: bytes.toBase64() }],
            refused: [],
          });
          await import("../src/desktop/opened-files.ts");
          await turn();
          expect(selected).not.toHaveBeenCalled();
          expect(await s.outcome()).toEqual(cancelled);
          if (replace) {
            s.switchTo("person");
            await s.settled();
          }
          pending.resolve(old);
          await turn();
          for (const { value } of selected.mock.results) await value;
          expect(selected).toHaveBeenCalledTimes(replace ? 0 : 1);
          expect(await s.outcome()).toEqual(replace ? cancelled : same);
        } finally {
          pending.resolve(old);
          selected.mockRestore();
          stop();
        }
      } finally {
        registration.mockRestore();
      }
    },
  );
}
test("a launch waits for this person's fresh opener without changing its destination", async () => {
  const s = screen();
  s.choose("dana", studio);
  await processLaunchFiles([
    {
      kind: "file",
      name,
      getFile: async () => new File([new Uint8Array(bytes)], name),
    },
  ]);
  expect(await s.outcome()).toEqual(same);
});

test("a desktop receipt can precede its active person's lazy opener", async () => {
  const host = fakeHost();
  const s = screen();
  const stop = watchRefusedFiles({
    host,
    queue: recordingQueue(),
    shown: s.shown,
  });
  try {
    s.choose("dana", studio);
    host.emit({
      v: 1,
      t: "files_opened",
      files: [{ name, bytes: bytes.toBase64() }],
      refused: [],
    });
    await until(s.saved);
    expect(await s.outcome()).toEqual(same);
  } finally {
    stop();
  }
});

test("a launch before this person commits must not import after the commit", async () => {
  const s = screen();
  s.choose("dana", studio, false);
  await s.settled();
  const reading = processLaunchFiles([
    {
      kind: "file",
      name,
      getFile: async () => new File([new Uint8Array(bytes)], name),
    },
  ]);
  s.commit();
  await reading;
  expect(await s.outcome()).toEqual(cancelled);
});

test("a desktop receipt before this person commits never passes to a later session", async () => {
  const host = fakeHost();
  const s = screen();
  const stop = watchRefusedFiles({
    host,
    queue: recordingQueue(),
    shown: s.shown,
  });
  try {
    s.choose("dana", studio, false);
    await s.settled();
    host.emit({
      v: 1,
      t: "files_opened",
      files: [{ name, bytes: bytes.toBase64() }],
      refused: [],
    });
    s.commit();
    await import("../src/desktop/opened-files.ts");
    expect(await s.outcome()).toEqual(cancelled);
  } finally {
    stop();
  }
});

test("a file still being read cannot follow the same person back to a new session", async () => {
  const s = screen();
  s.choose("dana", studio);
  await s.settled();
  const reading = new File([new Uint8Array(bytes)], name);
  const read = reading.arrayBuffer.bind(reading);
  let entered!: () => void, release!: () => void;
  const started = new Promise<void>((resolve) => {
    entered = resolve;
  });
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  reading.arrayBuffer = async () => {
    entered();
    await held;
    return read();
  };
  const delivery = processLaunchFiles([
    { kind: "file", name, getFile: async () => reading },
  ]);
  await started;
  s.choose("sam", other);
  s.choose("dana", studio);
  await s.settled();
  release();
  await delivery;
  expect(await s.outcome()).toEqual(cancelled);
});

test("a pending launch cannot write through a session that has left the screen", async () => {
  const s = screen();
  s.choose("dana", studio);
  await s.settled();
  const reading = processLaunchFiles([
    {
      kind: "file",
      name,
      getFile: async () => new File([new Uint8Array(bytes)], name),
    },
  ]);
  s.shown.set(null);
  await reading;
  expect(await s.outcome()).toEqual(cancelled);
});
