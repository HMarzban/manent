import { withDom } from "@manent/testkit/dom";
import * as formats from "@manent/formats";
import { fixtureBytes } from "@manent/formats/testing";
import { createValue } from "@manent/ui";
import { afterEach, expect, spyOn, test } from "bun:test";
import {
  forgetSelection,
  publishSelection,
} from "../src/handlers/shown-workspace.ts";
import { captureFileOpen } from "../src/import/file-intake.ts";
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
const file = {
  name: "elements.fountain",
  bytes: fixtureBytes("fountain/elements.fountain"),
};
const cleanup: Array<() => void> = [];
afterEach(() => {
  for (const f of cleanup.splice(0)) f();
});

function prepare() {
  const env = testEnvironment();
  bindGuard(env.guard);
  const person = { userId: "dana", name: "Dana", token: "first" };
  const usePerson = createPersonStore(null);
  usePerson.getState().setPerson(person);
  const target = { routeId: "/", href: "/", search: {} };
  const route = createNavigation(target);
  const writes: string[][] = [];
  function render(label: string) {
    const services = createPersonServices({
      ...env,
      person,
      usePerson,
      router: route.navigation,
      api: fakeApi(),
      demo: createValue(false),
    });
    cleanup.push(() => services.dispose());
    services.library.importProject = async (ws, project) => {
      writes.push([label, ws, project.record.importedByUserId]);
      return { docId: label, projectId: "p" };
    };
    return services;
  }
  return {
    env,
    person,
    render,
    writes,
    usePerson,
    target,
    visited: route.visited,
  };
}
test("files cannot land in a render that has not committed", async () => {
  const { env, render, writes, visited } = prepare();
  const abandoned = render("discarded");
  publishSelection(abandoned, "other", "other");
  const delivery = captureFileOpen();
  env.personServices.set(abandoned);
  await delivery?.([file]);
  expect([writes, visited]).toEqual([[], []]);
});

test("a discarded render never replaces the person the shell actually draws", async () => {
  const { env, render, writes, visited } = prepare();
  const drawn = render("drawn");
  const discarded = render("later");
  env.personServices.set(drawn);
  publishSelection(drawn, "correct", "correct");
  publishSelection(discarded, "other", "other");
  await captureFileOpen()?.([file]);
  await captureFileOpen(drawn)?.([file]);
  expect(writes).toEqual([
    ["drawn", "correct", "dana"],
    ["drawn", "correct", "dana"],
  ]);
  expect(visited).toEqual(["/s/drawn", "/s/drawn"]);
});
test("clearing the visible person during a read retires the delivery", async () => {
  const { env, render, writes, visited } = prepare();
  const drawn = render("drawn");
  env.personServices.set(drawn);
  publishSelection(drawn, "correct", "correct");
  const delivery = captureFileOpen();
  env.personServices.set(null);
  await delivery?.([file]);
  expect([writes, visited]).toEqual([[], []]);
});
test("replacing the sign-in for the same person retires a file while it is read", async () => {
  const { env, person, render, writes, visited, usePerson } = prepare();
  const drawn = render("drawn");
  env.personServices.set(drawn);
  publishSelection(drawn, "correct", "correct");
  const delivery = captureFileOpen();
  usePerson.getState().setPerson({ ...person, token: "next" });
  await delivery?.([file]);
  expect([writes, visited]).toEqual([[], []]);
});

test("an early import waits for the Library's actual studio and permission", async () => {
  const { env, render, writes, visited } = prepare();
  const s = render("drawn");
  env.personServices.set(s);
  await s.ready;
  let lookups = 0;
  s.api.me = async () => {
    lookups++;
    return {
      ok: true,
      me: {
        userId: "dana",
        name: "Dana",
        workspaces: [{ id: "other", name: "English", seeding: null }],
      },
    };
  };
  const opening = captureFileOpen()?.([file]);
  await turn();
  expect([lookups, writes, visited]).toEqual([0, [], []]);
  publishSelection(s, "demo-ws-fr", undefined);
  await turn();
  expect([writes, visited]).toEqual([[], []]);
  publishSelection(s, "demo-ws-fr", "demo-ws-fr");
  await opening;
  expect([lookups, writes, visited]).toEqual([
    0,
    [["drawn", "demo-ws-fr", "dana"]],
    ["/s/drawn"],
  ]);
});
test("an early file cannot outlive a refused first workspace", async () => {
  const { env, render, writes, visited } = prepare();
  const s = render("drawn");
  env.personServices.set(s);
  const opening = captureFileOpen()?.([file]);
  await turn();
  publishSelection(s, "other", null);
  publishSelection(s, "other", "other");
  await opening;
  expect([writes, visited]).toEqual([[], []]);
});
test("leaving the Library before it appears retires its waiting file", async () => {
  const { env, render, writes, visited } = prepare();
  const s = render("drawn");
  env.personServices.set(s);
  const deliver = captureFileOpen();
  forgetSelection(s);
  publishSelection(s, "new", "new");
  await deliver?.([file]);
  expect([writes, visited]).toEqual([[], []]);
});
test("a read already waiting for a role ends when its services are disposed", async () => {
  const { env, render, writes, visited } = prepare();
  const s = render("drawn");
  env.personServices.set(s);
  publishSelection(s, "room", undefined);
  await s.ready;
  // Isolate the role wait from hashing the file. Disposal must still release the reader by the next turn.
  const finished = Promise.withResolvers<void>();
  const digest = crypto.subtle.digest.bind(crypto.subtle);
  const observe = spyOn(crypto.subtle, "digest").mockImplementation(
    async (name, input) => {
      const result = await digest(name, input);
      if (input.byteLength === file.bytes.byteLength) finished.resolve();
      return result;
    },
  );
  try {
    let returned = false;
    const task = captureFileOpen()?.([file]).then(() => {
      returned = true;
    });
    await finished.promise;
    await turn();
    expect(returned).toBe(false);
    env.personServices.set(null);
    cleanup.pop()!();
    await turn();
    const ended = returned;
    forgetSelection(s);
    await task;
    expect([ended, writes, visited]).toEqual([true, [], []]);
  } finally {
    observe.mockRestore();
  }
});

test("a person leaving during parsing receives no write or navigation", async () => {
  const { env, render, writes, visited } = prepare();
  const s = render("drawn");
  env.personServices.set(s);
  publishSelection(s, "correct", "correct");
  const parse = formats.readFountain;
  const held = spyOn(formats, "readFountain").mockImplementation(
    (text, options) => {
      const result = parse(text, options);
      env.personServices.set(null);
      return result;
    },
  );
  try {
    await captureFileOpen()?.([file]);
    expect(held).toHaveBeenCalledTimes(1);
    expect([writes, visited]).toEqual([[], []]);
  } finally {
    held.mockRestore();
  }
});

test("a workspace address that disagrees with the drawn studio accepts no file", async () => {
  const { env, render, target, writes, visited } = prepare();
  const s = render("drawn");
  env.personServices.set(s);
  publishSelection(s, "previous", "previous");
  target.href = "/?w=incoming";
  target.search = { w: "incoming" };
  await captureFileOpen()?.([file]);
  expect([writes, visited]).toEqual([[], []]);
});
test("a delayed role answer cannot navigate a hidden Library", async () => {
  const { env, render, writes, visited } = prepare();
  const s = render("drawn");
  env.personServices.set(s);
  publishSelection(s, "correct", undefined);
  const task = captureFileOpen()?.([file]);
  await turn();
  const newer = render("other render");
  env.personServices.set(newer);
  publishSelection(s, "correct", "correct");
  await task;
  expect([writes, visited]).toEqual([[], []]);
});
