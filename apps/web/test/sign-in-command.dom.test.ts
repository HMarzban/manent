import { withDom } from "@manent/testkit/dom";
import { expect, test } from "bun:test";
import { createValue } from "@manent/ui";
import type { StatusFacts } from "@manent/ui";
import type { SignInResult } from "../src/api.ts";
import { createCommands } from "../src/services/person-commands.ts";
import { INITIAL_SHELL_STATE } from "../src/services/ports.ts";
import { PERSONAL_SEED_KEY } from "../src/session.ts";
import { createPersonStore } from "../src/state/person.store.ts";
import {
  createNavigation,
  fakeApi,
  testEnvironment,
  testServices,
} from "./services.fixtures.ts";

withDom();
const DOC = "01950000-0000-7000-8000-00000000c015";
const ACTION = "app.signInToSync";
const open = {
  ...INITIAL_SHELL_STATE,
  screen: "document" as const,
  docId: DOC,
};
const expired: StatusFacts = {
  access: "edit",
  device: "ok",
  network: "online",
  server: "sign_in",
  waiting: 1,
  notSent: 0,
  offlineSinceAt: null,
  neverSynced: false,
  shell: "web",
  toReview: 0,
  now: 0,
};

function fixture(userId = "dana", token: string | null = "old") {
  const env = testEnvironment();
  const usePerson = createPersonStore(null);
  const person = { userId, name: userId, token };
  usePerson.getState().setPerson(person);
  const status = createValue<StatusFacts>(expired);
  const network = createValue(true);
  const asked: string[] = [];
  const reply = Promise.withResolvers<SignInResult>();
  const api = fakeApi({
    signIn(id) {
      asked.push(id);
      return reply.promise;
    },
  });
  const base = testServices({ userId, environment: env });
  const doc = base.documents.open(DOC);
  const documents = { open: () => ({ ...doc, status }), close: () => {} };
  const options = {
    ...env,
    api,
    usePerson,
    demo: createValue(false),
    router: createNavigation({
      routeId: "/s/$docId",
      href: `/s/${DOC}`,
      search: {},
    }).navigation,
  };
  const service = createCommands(options, {
    ...base,
    network,
    documents,
    control: base.editor,
  });
  const { commands } = service;
  const localSave = createValue<StatusFacts["device"]>("ok");
  service.fillHandlers({
    ...base,
    documents,
    commands,
    closing: { ...base.closing, localSave },
  });
  env.shellState.set(open);
  return {
    person,
    status,
    localSave,
    network,
    commands,
    asked,
    usePerson,
    shell: env.shellState,
    async finish(id = userId) {
      reply.resolve({
        ok: true,
        person: { userId: id, name: id, token: "fresh" },
      });
      await reply.promise;
    },
    dispose() {
      service.stop();
      base.documents.close(DOC);
      base.dispose();
    },
  };
}

test("a saved web document asking for sign-in can refresh the same person on request", async () => {
  const f = fixture();
  try {
    const visible = () => f.commands.state(ACTION).visible;
    f.status.set({ ...expired, server: "synced" });
    expect(visible()).toBe(false);
    const changed: boolean[] = [];
    const stop = f.commands.subscribe(() => changed.push(visible()));
    f.status.set({ ...expired, server: "syncing", device: "saving" });
    f.status.set({ ...expired, server: "syncing" });
    expect(changed).toEqual([]);
    f.status.set(expired);
    expect(changed).toEqual([true]);
    stop();
    expect(f.commands.state("app.signOut").visible).toBe(true);
    expect(f.asked).toEqual([]);
    expect(f.commands.run(ACTION, "control")).toBe("ran");
    expect(f.asked).toEqual(["dana"]);
    await f.finish();
    expect(f.usePerson.getState().person).toEqual({
      ...f.person,
      token: "fresh",
    });
  } finally {
    f.dispose();
  }
});

test("the signed-in shortcut is limited to an open saved web document while online", () => {
  const f = fixture();
  try {
    for (const facts of [
      { device: "saving" },
      { device: "failing" },
      { network: "offline" },
      { server: "synced" },
      { neverSynced: true },
      { shell: "desktop" },
    ] as const) {
      f.status.set({ ...expired, ...facts });
      expect(f.commands.run(ACTION, "control")).toBe("absent");
    }
    f.status.set(expired);
    f.network.set(false);
    expect(f.commands.run(ACTION, "control")).toBe("disabled");
    f.network.set(true);
    f.shell.set({ ...open, screen: "send" });
    expect(f.commands.run(ACTION, "control")).toBe("absent");
    f.shell.set(INITIAL_SHELL_STATE);
    expect(f.commands.run(ACTION, "control")).toBe("absent");
    expect(f.asked).toEqual([]);
  } finally {
    f.dispose();
  }
});

for (const which of [
  "person",
  "token",
  "late save",
  "offline",
  "wrong user",
  "closed",
] as const)
  test(
    "sign-in leaves the active session unchanged after " + which,
    async () => {
      const f = fixture();
      try {
        expect(f.commands.run(ACTION, "control")).toBe("ran");
        if (which === "person")
          f.usePerson
            .getState()
            .setPerson({ userId: "sam", name: "sam", token: "new" });
        if (which === "token")
          f.usePerson.getState().setPerson({ ...f.person, token: "new" });
        if (which === "late save") f.localSave.set("saving");
        if (which === "offline") f.network.set(false);
        if (which === "closed") f.shell.set(INITIAL_SHELL_STATE);
        const active = f.usePerson.getState().person;
        await f.finish(which === "wrong user" ? "sam" : undefined);
        expect(f.usePerson.getState().person).toBe(active);
      } finally {
        f.dispose();
      }
    },
  );

test("a first web sign-in cannot restore an outgoing person", async () => {
  const f = fixture("you", null);
  try {
    expect(f.commands.run(ACTION, "control")).toBe("ran");
    const sam = { userId: "sam", name: "sam", token: "new" };
    f.usePerson.getState().setPerson(sam);
    await f.finish();
    expect(f.usePerson.getState().person).toBe(sam);
  } finally {
    f.dispose();
  }
});

test("a held personal desk never signs in through a stale token", () => {
  const f = fixture("you");
  try {
    window.localStorage.setItem(PERSONAL_SEED_KEY, "");
    expect(f.commands.state(ACTION).visible).toBe(false);
    expect(f.commands.run(ACTION, "control")).toBe("absent");
    expect(f.asked).toEqual([]);
  } finally {
    window.localStorage.removeItem(PERSONAL_SEED_KEY);
    f.dispose();
  }
});

test("the local desk can request its first sign-in before the tab has a person", async () => {
  const f = fixture("you", null);
  try {
    f.usePerson.getState().setPerson(null);
    f.shell.set(INITIAL_SHELL_STATE);
    expect(f.commands.run(ACTION, "control")).toBe("ran");
    expect(f.asked).toEqual(["you"]);
    const sam = { userId: "sam", name: "sam", token: "new" };
    f.usePerson.getState().setPerson(sam);
    await f.finish();
    expect(f.usePerson.getState().person).toBe(sam);
  } finally {
    f.dispose();
  }
});

test("a service from a named writer cannot sign them back into an empty tab", () => {
  const f = fixture();
  try {
    f.usePerson.getState().setPerson(null);
    f.commands.run(ACTION, "control");
    expect(f.asked).toEqual([]);
    expect(f.usePerson.getState().person).toBeNull();
  } finally {
    f.dispose();
  }
});
