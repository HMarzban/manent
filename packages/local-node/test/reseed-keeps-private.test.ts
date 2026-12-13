import { join } from "node:path";
import { scriptBody } from "@manent/crdt";
import { blocksOf, blockText } from "@manent/schema";
import { createTempTrees } from "@manent/testkit";
import { expect, test } from "bun:test";
import { DOC, DOC2, HOME, PROJECT, nodeWorld } from "./relay-world.ts";
test("a new demo seed cannot clear a local script when someone else signs in", async () => {
  const w = nodeWorld();
  w.records.setSeedId("first");
  w.cloud.seedId = "first";
  await w.chooses("you");
  const handle = await w.open("you", DOC, true);
  w.windowTypes("you", DOC, "A local draft");
  await w.settle();
  expect(handle.status.get()).toMatchObject({ saved: true, waiting: 0 });
  expect(w.nodeText(DOC)).toEqual(["A local draft"]);
  expect(w.cloudHas(DOC)).toBe(false);
  w.cloud.seedId = "second";
  await w.openSynced("sam", DOC2);
  await w.settle();
  expect(w.nodeText(DOC)).toEqual(["A local draft"]);
  expect(w.cloudHas(DOC)).toBe(false);
  await w.restartNode();
  expect(w.nodeText(DOC)).toEqual(["A local draft"]);
});

test("a changed demo cannot adopt an offline draft when the node resumes a pending hand-off", async () => {
  const w = nodeWorld();
  w.records.setSeedId("first");
  w.cloud.seedId = "first";
  const token = await w.chooses("you");
  const local = await w.open("you", DOC, true);
  w.windowTypes("you", DOC, "First");
  await w.settle();
  const deliver = w.cloud.api.adopt;
  w.cloud.api.adopt = async () => ({ ok: false, code: "busy" });
  const asked = await w.request("POST", "/api/local/sign-in-to-sync", {
    token,
  });
  expect(asked.status).toBe(200);
  await w.settle();
  const pending = w.records.handoff(DOC);
  expect(pending?.refused).toBeNull();
  w.windowTypes("you", DOC, " later");
  await w.settle();
  expect(w.nodeText(DOC)).toEqual(["First later"]);
  w.cloud.api.adopt = deliver;
  w.cloud.seedId = "second";
  await w.restartNode();
  expect(w.cloudHas(DOC)).toBe(false);
  expect(w.records.handoff(DOC)).toEqual(pending);
  expect(w.records.seedId()).toBe("first");
  expect(local.status.get().synced).toBe(false);
  expect(w.nodeText(DOC)).toEqual(["First later"]);
});

test("a changed demo cannot turn a refused hand-off into someone else's draft", async () => {
  const w = nodeWorld();
  w.records.setSeedId("first");
  w.cloud.seedId = "first";
  const token = await w.chooses("you");
  const local = await w.open("you", DOC, true);
  w.windowTypes("you", DOC, "Private");
  await w.settle();
  const id = local.doc().clientId;
  expect(
    w.cloud.service.access.create("you", {
      docId: DOC,
      kind: "script",
      home: HOME,
    }).ok,
  ).toBe(true);
  w.cloudStorage
    .open({ kind: "project", id: PROJECT })
    .log.registerClients(DOC, "sam", [id]);
  await w.request("POST", "/api/local/sign-in-to-sync", { token });
  await w.settle();
  expect(w.records.handoff(DOC)?.refused).toBe("exists_elsewhere");
  expect(
    w.cloud.service.access.create("you", {
      docId: DOC2,
      kind: "script",
      home: HOME,
    }).ok,
  ).toBe(true);
  w.cloud.seedId = "second";
  await w.openSynced("sam", DOC2);
  await w.settle();
  expect(w.nodeText(DOC)).toEqual(["Private"]);
  expect(w.records.handoff(DOC)?.refused).toBe("exists_elsewhere");
  expect(w.records.seedId()).toBe("first");
  await w.restartNode();
  expect(w.nodeText(DOC)).toEqual(["Private"]);
});

test("an explicitly synced You script survives a changed demo and cannot silently reconnect", async () => {
  const w = nodeWorld();
  w.records.setSeedId("first");
  w.cloud.seedId = "first";
  const token = await w.chooses("you");
  const local = await w.open("you", DOC, true);
  w.windowTypes("you", DOC, "Private");
  await w.settle();
  expect(
    (await w.request("POST", "/api/local/sign-in-to-sync", { token })).status,
  ).toBe(200);
  await w.settle();
  expect(w.cloudText(DOC)).toEqual(["Private"]);
  expect(local.status.get().synced).toBe(true);
  expect(
    w.cloud.service.access.create("you", {
      docId: DOC2,
      kind: "script",
      home: HOME,
    }).ok,
  ).toBe(true);
  w.cloud.seedId = "second";
  await w.openSynced("sam", DOC2);
  await w.settle();
  expect(w.nodeText(DOC)).toEqual(["Private"]);
  expect(local.status.get().synced).toBe(false);
  w.core.relay.setConnection("online", 0);
  w.windowTypes("you", DOC, " on this device");
  await w.settle();
  await w.restartNode();
  expect(w.nodeText(DOC)).toEqual(["Private on this device"]);
  expect(w.cloudText(DOC)).toEqual(["Private"]);
  expect(local.status.get().synced).toBe(false);
});

test("a different seed is refused before explicit sign-in, leaves local export available and grants no new role", async () => {
  const w = nodeWorld();
  w.records.setSeedId("first");
  w.cloud.seedId = "first";
  const token = await w.chooses("you");
  const h = await w.open("you", DOC, true);
  w.windowTypes("you", DOC, "Only on this desk");
  await w.settle();
  w.cloud.seedId = "second";
  const answer = await w.request("POST", "/api/local/sign-in-to-sync", {
    token,
  });
  expect([answer.status, await answer.json()]).toEqual([
    503,
    { error: "unreachable" },
  ]);
  expect(w.records.person("you")?.cloudToken).toBeNull();
  expect(w.records.docState(DOC)).toBeNull();
  expect(w.cloudHas(DOC)).toBe(false);
  const otherToken = await w.chooses("sam");
  const denied = await w.request("POST", "/api/docs/describe", {
    token: otherToken,
    body: { docId: DOC },
  });
  expect(denied.status).toBe(403);
  const other = await w.open("sam", DOC);
  expect(scriptBody(other.doc()).materialize().content ?? []).toEqual([]);
  expect(w.nodeStorage.directory.roleOf(DOC, "sam")).toBeNull();
  expect(
    await (await w.request("GET", "/api/local/status?probe=1")).json(),
  ).toMatchObject({ online: false });
  await w.chooses("you");
  expect(h.status.get().synced).toBe(false);
  const text = blocksOf(scriptBody(h.doc()).materialize())
    .map(blockText)
    .join("\n");
  expect(text).toBe("Only on this desk");
  const trees = createTempTrees("manent-protected-desk-");
  try {
    const folder = await trees.tree({});
    const subfolder = "Saved";
    const name = "Local.zip";
    const exported = await w.request("POST", "/api/local/export-file", {
      token,
      body: {
        folder,
        subfolder,
        name,
        bytes: new TextEncoder().encode(text).toBase64(),
      },
    });
    expect(exported.status).toBe(204);
    expect(await Bun.file(join(folder, subfolder, name)).text()).toBe(text);
  } finally {
    await trees.removeAll();
  }
});

test("a registered person's offline script remains locally authoritative before startup can resume a stale session", async () => {
  const w = nodeWorld();
  w.records.setSeedId("first");
  w.cloud.seedId = "first";
  await w.chooses("sam");
  expect(w.records.person("sam")?.cloudToken).toEqual(expect.any(String));
  w.core.relay.setConnection("offline", 0);
  const sam = await w.open("sam", DOC, true);
  w.windowTypes("sam", DOC, "Written offline");
  await w.settle();
  expect(w.nodeText(DOC)).toEqual(["Written offline"]);
  expect(w.records.docState(DOC)).toBeNull();
  w.cloud.seedId = "second";
  await w.restartNode();
  expect(w.records.docState(DOC)).toBeNull();
  expect(w.records.handoff(DOC)).toBeNull();
  expect(w.records.person("sam")?.cloudToken).toBeNull();
  expect(w.nodeText(DOC)).toEqual(["Written offline"]);
  expect(w.cloudHas(DOC)).toBe(false);
  expect(sam.status.get().synced).toBe(false);
});

test("a restart against the original demo lets the owner explicitly sync again", async () => {
  const w = nodeWorld();
  w.records.setSeedId("first");
  w.cloud.seedId = "first";
  const token = await w.chooses("you");
  await w.open("you", DOC, true);
  w.windowTypes("you", DOC, "Original desk");
  await w.settle();
  w.cloud.seedId = "second";
  expect(
    (await w.request("POST", "/api/local/sign-in-to-sync", { token })).status,
  ).toBe(503);
  expect(w.cloudHas(DOC)).toBe(false);
  w.cloud.seedId = "first";
  await w.restartNode();
  expect(
    (await w.request("POST", "/api/local/sign-in-to-sync", { token })).status,
  ).toBe(200);
  await w.settle();
  expect(w.cloudText(DOC)).toEqual(["Original desk"]);
});

test("a delayed acceptance from the old demo cannot finish a pending hand-off in a protected desk", async () => {
  const w = nodeWorld();
  w.records.setSeedId("first");
  w.cloud.seedId = "first";
  const token = await w.chooses("you");
  const local = await w.open("you", DOC, true);
  w.windowTypes("you", DOC, "Only here");
  await w.settle();
  const original = w.cloud.api.adopt;
  const sent = Promise.withResolvers<void>();
  const release = Promise.withResolvers<void>();
  w.cloud.api.adopt = async (...args) => {
    const result = await original(...args);
    sent.resolve();
    await release.promise;
    return result;
  };
  await w.request("POST", "/api/local/sign-in-to-sync", { token });
  await w.drive(sent.promise);
  const pending = w.records.handoff(DOC);
  expect(pending?.refused).toBeNull();
  w.cloud.seedId = "second";
  await w.chooses("sam");
  expect(w.records.person("you")?.cloudToken).toBeNull();
  release.resolve();
  await w.settle();
  expect(w.records.handoff(DOC)).toEqual(pending);
  expect(w.records.docState(DOC)?.state).toBe("handing_off");
  expect(local.status.get().synced).toBe(false);
});

for (const who of ["you", "sam"])
  test(
    "Clean workspace and restart preserve the original desk for " + who,
    async () => {
      const w = nodeWorld();
      w.records.setSeedId("first");
      w.cloud.seedId = "first";
      const token = await w.chooses(who);
      if (who === "sam") w.core.relay.setConnection("offline", 0);
      await w.open(who, DOC, true);
      w.windowTypes(who, DOC, "Personal writing");
      await w.settle();
      expect(w.cloudHas(DOC)).toBe(false);
      expect(
        (
          await w.request("POST", "/api/local/demo-mode", {
            body: { dismissed: true },
          })
        ).status,
      ).toBe(204);
      expect(w.records.seedId()).toBeNull();
      w.cloud.seedId = "second";
      await w.restartNode();
      expect(w.records.seedId()).toBeNull();
      expect(
        (
          await w.request("POST", "/api/local/demo-mode", {
            body: { dismissed: false },
          })
        ).status,
      ).toBe(204);
      if (who === "you") {
        const signed = await w.request("POST", "/api/local/sign-in-to-sync", {
          token,
        });
        expect(signed.status).toBe(503);
      }
      await w.restartNode();
      expect(w.nodeText(DOC)).toEqual(["Personal writing"]);
      expect(w.cloudHas(DOC)).toBe(false);
      expect(w.records.seedId()).toBe("first");
    },
  );
