import { withDom } from "@manent/testkit/dom";
import { afterEach, expect, spyOn, test } from "bun:test";
import { fixtureBytes } from "@manent/formats/testing";
import { createValue } from "@manent/ui";
import type { DragEvent } from "react";
import {
  forgetSelection,
  publishSelection,
} from "../src/handlers/shown-workspace.ts";
import { useFileDrop } from "../src/import/file-drop.ts";
import {
  readyFileOpener,
  registerPendingFileOpener,
} from "../src/import/open-files.ts";
import type { FileOpener } from "../src/import/open-files.ts";
import type { PersonServices } from "../src/services/ports.ts";
import { createPersonServices } from "../src/services/services.ts";
import { bindGuard } from "../src/state/guard.ts";
import { createPersonStore } from "../src/state/person.store.ts";
import {
  createNavigation,
  fakeApi,
  testEnvironment,
} from "./services.fixtures.ts";
import { turn } from "./sync.fixtures.ts";

withDom();
const cleanup: (() => void)[] = [];
afterEach(() => {
  for (const clean of cleanup.splice(0)) clean();
});

function windowWithLibraries() {
  const env = testEnvironment();
  bindGuard(env.guard);
  const usePerson = createPersonStore(null);
  const route = createNavigation({ routeId: "/", href: "/", search: {} });
  const made: string[][] = [];
  let leave: (() => void) | undefined;
  cleanup.push(() => leave?.());
  async function select(
    userId: string,
    early?: (services: PersonServices) => void,
  ) {
    leave?.();
    const person = { userId, name: userId, token: userId };
    usePerson.getState().setPerson(person);
    const services = createPersonServices({
      ...env,
      person,
      usePerson,
      router: route.navigation,
      api: fakeApi(),
      demo: createValue(false),
    });
    env.personServices.set(services);
    leave = () => {
      env.personServices.set(null);
      forgetSelection(services);
      services.dispose();
    };
    publishSelection(services, "medium", "medium");
    services.library.importProject = async (workspace, { record }) => {
      made.push([userId, record.importedByUserId, workspace, record.fileName]);
      return { projectId: "p", docId: String(made.length) };
    };
    early?.(services);
    await services.ready;
    await turn();
    const opener = await readyFileOpener();
    if (!opener) throw new Error("missing opener");
    const open = spyOn(opener, "open");
    cleanup.push(() => open.mockRestore());
    return {
      services,
      deps: {
        ...env,
        api: services.api,
        services,
        usePerson,
        router: route.navigation,
        shellState: env.shellState.get,
        nodeCloud: null,
      },
      opener,
      open,
      finish: async () => {
        await turn();
        for (const { value } of open.mock.results) await value;
      },
    };
  }
  return { select, made, visited: route.visited };
}

function drop(services: PersonServices, names = ["elements.fountain"]) {
  const read = Promise.withResolvers<void>();
  const reading: string[] = [];
  const files = names.map((name) => ({
    name,
    async arrayBuffer() {
      reading.push(name);
      await read.promise;
      return new Uint8Array(fixtureBytes("fountain/" + name)).buffer;
    },
  }));
  let prevented = false;
  const task = useFileDrop(services).onDrop({
    dataTransfer: { files },
    preventDefault: () => {
      prevented = true;
    },
  } as unknown as DragEvent);
  expect(prevented).toBe(true);
  return {
    reading,
    release: async () => {
      read.resolve();
      await task;
    },
  };
}

test("a pending opener must not redirect a drop into another person's Library", async () => {
  const w = windowWithLibraries();
  const first = await w.select("dana");
  const pending = Promise.withResolvers<FileOpener>();
  registerPendingFileOpener(pending.promise, first.deps);
  const file = drop(first.services);
  expect(file.reading).toEqual(["elements.fountain"]);
  const delivery = file.release();
  await turn();
  const second = await w.select("sam");
  pending.resolve(first.opener);
  await delivery;
  await second.finish();
  expect([w.made, w.visited]).toEqual([[], []]);
  expect(second.open).not.toHaveBeenCalled();
  expect(first.open).not.toHaveBeenCalled();
});

test("a slow drop cannot follow a changed workspace", async () => {
  const w = windowWithLibraries();
  const first = await w.select("dana");
  const file = drop(first.services);
  await turn();
  publishSelection(first.services, "heavy", "heavy");
  await file.release();
  await first.finish();
  expect([w.made, w.visited]).toEqual([[], []]);
  expect(first.open).not.toHaveBeenCalled();
});

test("switching away and back retires a slow drop even for the same sign-in", async () => {
  const w = windowWithLibraries();
  const first = await w.select("dana");
  const file = drop(first.services);
  await turn();
  await w.select("sam");
  const last = await w.select("dana");
  await file.release();
  await first.finish();
  await last.finish();
  expect([w.made, w.visited]).toEqual([[], []]);
  expect(first.open).not.toHaveBeenCalled();
  expect(last.open).not.toHaveBeenCalled();
});

test("a drop reaching the previous shell cannot give files to the current opener", async () => {
  const w = windowWithLibraries();
  const first = await w.select("dana");
  const second = await w.select("sam");
  const file = drop(first.services);
  await file.release();
  await second.finish();
  expect([w.made, w.visited]).toEqual([[], []]);
  expect(second.open).not.toHaveBeenCalled();
});

test("a normal batch starts reading before dispatch returns and keeps its order", async () => {
  const w = windowWithLibraries();
  const first = await w.select("dana");
  const names = ["elements.fountain", "title-notes.fountain"];
  const file = drop(first.services, names);
  expect(file.reading).toEqual(names);
  await file.release();
  await first.finish();
  expect(w.made).toEqual(names.map((name) => ["dana", "dana", "medium", name]));
  expect(w.visited).toEqual(["/s/1", "/s/2"]);
});

test("the same person can drop a file before the initial opener finishes loading", async () => {
  const w = windowWithLibraries();
  let delivery: Promise<void> | undefined;
  const first = await w.select("dana", (services) => {
    const file = drop(services);
    expect(file.reading).toEqual(["elements.fountain"]);
    delivery = file.release();
  });
  await delivery;
  await first.finish();
  expect(w.made).toEqual([["dana", "dana", "medium", "elements.fountain"]]);
  expect(w.visited).toEqual(["/s/1"]);
});

test("dropping the same file after Back can reopen it while the Library is mounting", async () => {
  const w = windowWithLibraries();
  const first = await w.select("dana");
  await drop(first.services).release();
  await first.finish();
  expect(w.visited).toEqual(["/s/1"]);

  // Back has reached / but its Library has not published its workspace or role.
  forgetSelection(first.services);
  const answer = Promise.withResolvers<void>();
  first.services.api.me = async () => {
    await answer.promise;
    return {
      ok: true,
      me: {
        userId: "dana",
        name: "dana",
        workspaces: [{ id: "medium", name: "Medium", seeding: null }],
      },
    };
  };
  first.services.library.documentTitle = () => createValue("Listed");
  first.services.library.readProjects = async () => [];
  const reopened = drop(first.services).release();
  await turn();
  publishSelection(first.services, "medium", undefined);
  answer.resolve();
  await turn();
  expect(w.visited).toEqual(["/s/1"]);
  publishSelection(first.services, "medium", "medium");
  await reopened;
  await first.finish();
  expect(w.made).toEqual([["dana", "dana", "medium", "elements.fountain"]]);
  expect(w.visited).toEqual(["/s/1", "/s/1"]);
});
