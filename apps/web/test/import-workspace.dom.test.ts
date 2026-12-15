import { withDom } from "@manent/testkit/dom";
import * as formats from "@manent/formats";
import { fixtureBytes } from "@manent/formats/testing";
import { createValue, FDR_NOT_READABLE } from "@manent/ui";
import { afterEach, expect, spyOn, test } from "bun:test";
import {
  forgetSelection,
  publishSelection,
} from "../src/handlers/shown-workspace.ts";
import { readyFileOpener } from "../src/import/open-files.ts";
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
const studio = "demo-ws-fr";
const file = (name: string) => ({
  name,
  bytes: fixtureBytes("fountain/" + name),
});
const first = file("elements.fountain");
const next = file("title-notes.fountain");

function barrier() {
  let release!: () => void;
  const wait = new Promise<void>((done) => {
    release = done;
  });
  return { wait, release };
}
let clean = () => {};
afterEach(() => clean());

async function library() {
  const env = testEnvironment();
  bindGuard(env.guard);
  const person = { userId: "dana", name: "Dana", token: "fixture" };
  const usePerson = createPersonStore(null);
  usePerson.getState().setPerson(person);
  const location = { routeId: "/", href: "/", search: {} };
  const route = createNavigation(location);
  const services = createPersonServices({
    ...env,
    person,
    usePerson,
    router: route.navigation,
    demo: createValue(false),
    api: fakeApi({
      me: async () => ({
        ok: true,
        me: {
          userId: "dana",
          name: "Dana",
          workspaces: [{ id: "medium", name: "English", seeding: null }],
        },
      }),
    }),
  });
  clean = () => {
    forgetSelection(services);
    services.dispose();
  };
  await services.ready;
  const opener = await readyFileOpener();
  if (!opener) throw Error("missing file opener");
  const visit = route.navigation.navigate;
  route.navigation.navigate = (href) => {
    visit(href);
    forgetSelection(services);
    location.href = href;
    location.routeId = "/s/$docId";
  };
  const show = () => {
    location.href = location.routeId = "/";
    publishSelection(services, studio, studio);
  };
  show();
  const made: string[] = [];
  services.library.importProject = async (workspace, project) => {
    made.push(workspace);
    expect(project.record.fileSha256).toBe(
      await crypto.subtle
        .digest(
          "SHA-256",
          new Uint8Array(
            project.record.fileName === first.name ? first.bytes : next.bytes,
          ),
        )
        .then((bytes) => new Uint8Array(bytes).toHex()),
    );
    return { projectId: "p", docId: String(made.length) };
  };
  return { opener, services, usePerson, show, made, visited: route.visited };
}

test("a batch keeps the displayed studio across the editor openings, including reopen and Import again", async () => {
  const { opener, services, show, made, visited } = await library();
  await opener.open([first, next]);
  expect(made).toEqual([studio, studio]);
  expect(visited).toEqual(["/s/1", "/s/2"]);
  show();
  services.library.documentTitle = () => createValue("Listed");
  services.library.readProjects = async () => [];
  await opener.open([first]);
  expect(made).toEqual([studio, studio]);
  expect(visited).toEqual(["/s/1", "/s/2", "/s/1"]);
  await opener.importAgain();
  expect(made).toEqual([studio, studio, studio]);
  expect(visited).toEqual(["/s/1", "/s/2", "/s/1", "/s/3"]);
});

test("the file picker cannot hand an earlier choice to another person", async () => {
  const { services, opener, usePerson, made, visited } = await library();
  const picker = spyOn(HTMLInputElement.prototype, "click").mockImplementation(
    function (this: HTMLInputElement) {
      expect(this.type).toBe("file");
      const item = new File([new Uint8Array(first.bytes)], first.name);
      Object.defineProperty(this, "files", { value: [item] });
      this.dispatchEvent(new Event("change"));
    },
  );
  const open = spyOn(opener, "open");
  try {
    expect(services.commands.run("file.import", "control")).toBe("ran");
    expect(picker).toHaveBeenCalledTimes(1);
    usePerson
      .getState()
      .setPerson({ userId: "sam", name: "Sam", token: "second" });
    await turn();
    expect(open).not.toHaveBeenCalled();
    expect([made, visited]).toEqual([[], []]);
  } finally {
    open.mockRestore();
    picker.mockRestore();
  }
});

test("a completed import cannot navigate a new person to its script", async () => {
  const { services, opener, usePerson, visited } = await library();
  const entered = barrier(),
    release = barrier();
  services.library.importProject = async () => {
    entered.release();
    await release.wait;
    return { projectId: "p", docId: "before" };
  };
  const task = opener.open([first]);
  await entered.wait;
  usePerson
    .getState()
    .setPerson({ userId: "sam", name: "Sam", token: "second" });
  release.release();
  await task;
  expect(visited).toEqual([]);
});

test("a reopened file cannot navigate after a pending title lookup outlives its studio", async () => {
  const { services, opener, show, visited } = await library();
  await opener.open([first]);
  show();
  const entered = barrier(),
    release = barrier();
  services.library.documentTitle = () => createValue("Listed");
  services.library.readProjects = async () => {
    entered.release();
    await release.wait;
    return [];
  };
  const task = opener.open([first]);
  await entered.wait;
  publishSelection(services, "medium", "medium");
  release.release();
  await task;
  expect(visited).toEqual(["/s/1"]);
});

test("an unsupported file is refused without waiting for an outstanding workspace check", async () => {
  const { services, opener, made, visited } = await library();
  publishSelection(services, studio, undefined);
  const reading = opener.open([{ name: "wrong.bin", bytes: first.bytes }]);
  await turn();
  const before = services.messages.current()?.id;
  forgetSelection(services);
  await reading;
  expect(before).toBe("import_refused");
  expect([made, visited]).toEqual([[], []]);
});

test("a known unavailable workspace reports the unsaved file", async () => {
  const { services, opener, made, visited } = await library();
  publishSelection(services, studio, null);
  await opener.open([first]);
  expect(services.messages.current()?.id).toBe("import_refused");
  expect([made, visited]).toEqual([[], []]);
});

test("an import cannot use a studio that became unavailable during the file read", async () => {
  const { opener, services, made, visited } = await library();
  const read = formats.readFountain;
  const spy = spyOn(formats, "readFountain").mockImplementation(
    (text, options) => {
      const script = read(text, options);
      publishSelection(services, studio, null);
      return script;
    },
  );
  try {
    await opener.open([first]);
    expect(spy).toHaveBeenCalledTimes(1);
    expect([made, visited]).toEqual([[], []]);
  } finally {
    spy.mockRestore();
  }
});

test("revoking a studio before New script creates anything retires the press even on renewed access", async () => {
  const { services, visited } = await library();
  const writes: string[] = [];
  services.library.createProject = async (ws) => {
    writes.push(ws);
    return { projectId: "p", docId: "new" };
  };
  expect(services.commands.run("library.newScript", "control")).toBe("ran");
  publishSelection(services, studio, null);
  publishSelection(services, studio, studio);
  await turn();
  expect([writes, visited]).toEqual([[], []]);
});

test("losing access while the new script is saved never pulls the person into its editor", async () => {
  const { services, visited } = await library();
  const entered = barrier(),
    release = barrier();
  services.library.createProject = async () => {
    entered.release();
    await release.wait;
    return { projectId: "p", docId: "new" };
  };
  expect(services.commands.run("library.newScript", "control")).toBe("ran");
  await entered.wait;
  publishSelection(services, studio, null);
  release.release();
  await turn();
  expect(visited).toEqual([]);
});

test("a refusal-only reader gives the FDR advice while a role is pending", async () => {
  const { services, opener, made, visited } = await library();
  publishSelection(services, studio, undefined);
  const reading = opener.open([{ name: "early.fdr", bytes: first.bytes }]);
  await turn();
  const before = services.messages.current()?.text;
  forgetSelection(services);
  await reading;
  expect(before).toBe(FDR_NOT_READABLE("early.fdr"));
  expect([made, visited]).toEqual([[], []]);
});

test("Import again never retargets an earlier offer to a different person's session", async () => {
  const { services, opener, show, made, visited, usePerson } = await library();
  await opener.open([first]);
  show();
  services.library.documentTitle = () => createValue("Listed");
  services.library.readProjects = async () => [];
  await opener.open([first]);
  usePerson
    .getState()
    .setPerson({ userId: "sam", name: "Sam", token: "changed" });
  await opener.importAgain();
  expect(made).toEqual([studio]);
  expect(visited).toEqual(["/s/1", "/s/1"]);
});

test("the file opener retires when its services stop without a replacement", async () => {
  const { services } = await library();
  expect(await readyFileOpener()).not.toBeNull();
  services.dispose();
  clean = () => {};
  expect(await readyFileOpener()).toBeNull();
});
