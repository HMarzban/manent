import { withDom } from "@manent/testkit/dom";
import { expect, spyOn, test } from "bun:test";
import { watchRefusedFiles } from "../src/desktop/file-messages.ts";
import { readDesktopHost } from "../src/desktop/host.ts";
import { importHandlers } from "../src/handlers/import.ts";
import { publishSelection } from "../src/handlers/shown-workspace.ts";
import { readyFileOpener } from "../src/import/open-files.ts";
import { createPersonStore } from "../src/state/person.store.ts";
import { fakeHost, recordingQueue } from "./desktop.fixtures.ts";
import {
  testEnvironment,
  testServices,
  fakeApi,
  createNavigation,
} from "./services.fixtures.ts";
import { turn } from "./sync.fixtures.ts";

withDom();
const files = [{ name: "draft.fountain", bytes: "YQ==" }];
const refused = [{ name: "unreadable.other", reason: "type" as const }];
const reply = { v: 1, t: "files_opened", files, refused: [] } as const;
async function windowForTest(capable = true) {
  const host = fakeHost(capable ? { supportsPickerId: true } : {});
  const env = testEnvironment();
  const usePerson = createPersonStore(null);
  const services = testServices({ userId: "sam", environment: env });
  env.personServices.set(services);
  publishSelection(services, "medium", "medium");
  const actions = importHandlers({
    ...env,
    services,
    usePerson,
    api: fakeApi(),
    router: createNavigation({ routeId: "/", href: "/", search: {} })
      .navigation,
    shellState: env.shellState.get,
    desktop: host,
    nodeCloud: null,
  });
  const stop = watchRefusedFiles({
    host,
    queue: recordingQueue(),
    shown: env.personServices,
  });
  const reader = await readyFileOpener();
  if (!reader) throw Error("no reader");
  const open = spyOn(reader, "open").mockResolvedValue(undefined);
  function choose() {
    actions["file.open"]();
    const request = host.sent.at(-1);
    if (request?.t !== "open_files") throw Error("no picker");
    return request.pickerId;
  }
  return {
    host,
    services,
    choose,
    open,
    shown: env.personServices,
    close() {
      stop();
      open.mockRestore();
      services.dispose();
    },
  };
}
async function settle() {
  await import("../src/desktop/opened-files.ts");
  await turn();
}
test("the shell must explicitly offer picker identities", async () => {
  const values = {
    v: 1,
    platform: "mac",
    version: "0.0.1",
    channel: "stable",
    dataDir: "/tmp",
  };
  expect(
    readDesktopHost({ ...values, supportsPickerId: true }, "")
      ?.supportsPickerId,
  ).toBe(true);
  const x = await windowForTest(false);
  try {
    expect(x.choose()).toBeUndefined();
    expect(x.host.sent.at(-1)).toEqual({ v: 1, t: "open_files" });
    x.host.emit({ ...reply, files, refused: [] });
    await settle();
    expect(x.open).toHaveBeenCalledTimes(1);
  } finally {
    x.close();
  }
});
test("interleaved OS opens and overlapping picker replies stay independent and single use", async () => {
  const a = await windowForTest(),
    b = await windowForTest();
  try {
    const first = a.choose(),
      second = a.choose();
    expect(first).toMatch(/^[a-f0-9]{32}$/);
    expect(second).toMatch(/^[a-f0-9]{32}$/);
    expect(first).not.toBe(second);
    const deliver = { ...reply, pickerId: second, files, refused: [] };
    b.host.emit(deliver);
    a.host.emit({
      ...reply,
      files: [{ name: "os.ink", bytes: "Yg==" }],
      refused: [],
    });
    a.host.emit(deliver);
    a.host.emit(deliver);
    a.host.emit({ ...reply, pickerId: first, files: [], refused: [] });
    a.host.emit({ ...deliver, pickerId: first });
    await settle();
    expect(b.open).toHaveBeenCalledTimes(0);
    expect(a.open.mock.calls.map(([items]) => items[0]?.name)).toEqual([
      "os.ink",
      "draft.fountain",
    ]);
  } finally {
    b.close();
    a.close();
  }
});
for (const change of ["room", "person", "return"] as const)
  test(
    "a picker reply after a change of " +
      change +
      " shows neither contents nor filenames",
    async () => {
      const x = await windowForTest();
      const sam = x.services;
      const dana = testServices({ userId: "dana" });
      try {
        const pickerId = x.choose();
        if (change === "room") publishSelection(sam, "other", "other");
        else x.shown.set(dana);
        if (change === "return") x.shown.set(sam);
        x.host.emit({ ...reply, pickerId, files, refused });
        await settle();
        expect([
          x.open.mock.calls.length,
          sam.messages.current(),
          dana.messages.current(),
        ]).toEqual([0, null, null]);
      } finally {
        dana.dispose();
        x.close();
      }
    },
  );
