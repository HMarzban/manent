import { expect, test } from "bun:test";
import { blankMeta } from "@manent/sync-client/testing";
import { httpCloudApi } from "../src/index.ts";
import { DOC, nodeWorld } from "./relay-world.ts";

test("a pre-upgrade desk that forgot its demo source cannot assign synced edits to a new studio", async () => {
  const w = nodeWorld();
  w.records.setSeedId("known");
  w.cloud.seedId = "known";
  const token = await w.chooses("you");
  const handle = await w.open("you", DOC, true);
  w.windowTypes("you", DOC, "Original");
  await w.settle();
  expect(
    (await w.request("POST", "/api/local/sign-in-to-sync", { token })).status,
  ).toBe(200);
  await w.settle();
  expect(w.cloudText(DOC)).toEqual(["Original"]);
  expect(w.records.docState(DOC)?.state).toBe("synced");
  w.core.relay.setConnection("offline", 0);
  w.windowTypes("you", DOC, " on the old desk");
  await w.settle();
  expect(w.nodeText(DOC)).toEqual(["Original on the old desk"]);
  expect(w.cloudText(DOC)).toEqual(["Original"]);
  // The previous desktop cleared the only seed field on leaving the demo.
  w.records.setDemoDismissed(true);
  w.records.setSeedId(null);
  w.cloud.seedId = "replacement";
  await w.restartNode();
  expect(
    (
      await w.request("POST", "/api/local/demo-mode", {
        body: { dismissed: false },
      })
    ).status,
  ).toBe(204);
  await w.restartNode();
  expect(w.nodeText(DOC)).toEqual(["Original on the old desk"]);
  expect(w.cloudText(DOC)).toEqual(["Original"]);
  expect(w.records.sourceSeed()).toBeNull();
  expect(handle.status.get().synced).toBe(false);
  expect(
    (await w.request("POST", "/api/local/sign-in-to-sync", { token })).status,
  ).toBe(503);
});

test("the first sign in of a new local desk still sends its unbound script", async () => {
  const w = nodeWorld();
  await w.chooses("you");
  await w.open("you", DOC, true);
  w.windowTypes("you", DOC, "First draft");
  await w.settle();
  w.records.setSeedId(null);
  await w.restartNode();
  const token = await w.chooses("you");
  expect(
    (await w.request("POST", "/api/local/sign-in-to-sync", { token })).status,
  ).toBe(200);
  await w.settle();
  expect(w.cloudText(DOC)).toEqual(["First draft"]);
});

test("a first hand-off binds the studio before the cloud has any of the draft", async () => {
  const w = nodeWorld();
  const token = await w.chooses("you");
  await w.open("you", DOC, true);
  w.windowTypes("you", DOC, "My own words");
  await w.settle();
  w.records.setSeedId(null);
  const adopt = w.cloud.api.adopt.bind(w.cloud.api);
  const sources: (string | null)[] = [];
  w.cloud.api.adopt = async (who, request) => {
    if (request.docId === DOC) sources.push(w.records.sourceSeed());
    return adopt(who, request);
  };
  expect(
    (await w.request("POST", "/api/local/sign-in-to-sync", { token })).status,
  ).toBe(200);
  await w.settle();
  expect(sources).toEqual(["seed-1"]);
  await w.restartNode();
  w.windowTypes("you", DOC, " and more");
  await w.settle();
  expect(w.cloudText(DOC)).toEqual(["My own words and more"]);
});

for (const dismissed of [false, true])
  test(`a pending transfer without a remembered source stays on this device after a restart, hidden demo ${dismissed}`, async () => {
    const w = nodeWorld();
    w.records.setSeedId("seed-1");
    const token = await w.chooses("you");
    await w.open("you", DOC, true);
    w.windowTypes("you", DOC, "First");
    await w.settle();
    const send = w.cloud.api.adopt;
    w.cloud.api.adopt = async () => ({ ok: false, code: "busy" });
    expect(
      (await w.request("POST", "/api/local/sign-in-to-sync", { token })).status,
    ).toBe(200);
    await w.settle();
    expect(w.records.docState(DOC)?.state).toBe("handing_off");
    const stored = w.records.handoff(DOC);
    w.records.setDemoDismissed(dismissed);
    w.records.setSeedId(null);
    w.cloud.seedId = "replacement";
    let sent = 0;
    w.cloud.api.adopt = (...args) => {
      sent++;
      return send(...args);
    };
    await w.restartNode();
    await w.settle();
    if (dismissed) {
      expect(
        (
          await w.request("POST", "/api/local/demo-mode", {
            body: { dismissed: false },
          })
        ).status,
      ).toBe(204);
      await w.restartNode();
      await w.settle();
    }
    expect(sent).toBe(0);
    expect(w.cloudHas(DOC)).toBe(false);
    expect(w.records.handoff(DOC)).toEqual(stored);
    expect(w.nodeText(DOC)).toEqual(["First"]);
  });

test("a new desktop can sync with a server that has no demo data yet", async () => {
  const w = nodeWorld();
  w.cloud.seedId = null;
  const token = await w.chooses("you");
  await w.open("you", DOC, true);
  w.windowTypes("you", DOC, "Blank studio");
  await w.settle();
  expect(
    (await w.request("POST", "/api/local/sign-in-to-sync", { token })).status,
  ).toBe(200);
  await w.settle();
  expect(w.cloudText(DOC)).toEqual(["Blank studio"]);
});

function unseeded(status: 200 | 404, baseUrl = "http://server.example:1234") {
  return httpCloudApi({
    baseUrl,
    fetch: Object.assign(
      async () =>
        status === 404
          ? new Response(null, { status })
          : Response.json({ seedId: null, demo: true }),
      { preconnect: () => {} },
    ),
  }).demo;
}

for (const status of [200, 404] as const) {
  test(`an old desk with no source cannot resume on an unseeded server (${status})`, async () => {
    const w = nodeWorld();
    w.records.setSeedId("seed-1");
    const token = await w.chooses("you");
    await w.open("you", DOC, true);
    w.windowTypes("you", DOC, "First");
    await w.settle();
    const send = w.cloud.api.adopt;
    w.cloud.api.adopt = async () => ({ ok: false, code: "busy" });
    expect(
      (await w.request("POST", "/api/local/sign-in-to-sync", { token })).status,
    ).toBe(200);
    await w.settle();
    const kept = w.records.handoff(DOC);
    expect(kept?.refused).toBeNull();
    w.records.setSeedId(null);
    w.cloud.api.demo = unseeded(status);
    w.cloud.api.adopt = send;
    await w.restartNode();
    await w.settle();
    expect(w.cloudHas(DOC)).toBe(false);
    expect(w.records.handoff(DOC)).toEqual(kept);
    expect(w.nodeText(DOC)).toEqual(["First"]);
  });

  test(`a new unseeded desk can reopen at its origin without revealing it to the window (${status})`, async () => {
    const w = nodeWorld();
    w.cloud.api.demo = unseeded(status);
    const token = await w.chooses("you");
    const handle = await w.open("you", DOC, true);
    w.windowTypes("you", DOC, "A line");
    await w.settle();
    expect(
      (await w.request("POST", "/api/local/sign-in-to-sync", { token })).status,
    ).toBe(200);
    await w.settle();
    expect(w.cloudText(DOC)).toEqual(["A line"]);
    expect(w.records.seedId()).toBeNull();
    await w.restartNode();
    w.windowTypes("you", DOC, " and more");
    await w.settle();
    expect(w.cloudText(DOC)).toEqual(["A line and more"]);
    expect(handle.status.get().synced).toBe(true);
    expect(
      (await (await w.request("GET", "/api/demo")).json()).seedId,
    ).toBeNull();
    w.core.relay.setConnection("offline", 0);
    w.windowTypes("you", DOC, " private");
    await w.settle();
    w.cloud.api.demo = unseeded(status, "http://server.example:9876");
    await w.restartNode();
    await w.settle();
    expect(w.records.seedId()).toBeNull();
    expect(w.cloudText(DOC)).toEqual(["A line and more"]);
    expect(w.nodeText(DOC)).toEqual(["A line and more private"]);
    expect(handle.status.get().synced).toBe(false);
  });
}

for (const pending of [true, false])
  test(`the upstream journal alone proves an earlier association, pending setting ${pending}`, async () => {
    const w = nodeWorld();
    const token = await w.chooses("you");
    const store = w.upstreamStores.store("you");
    await store.create({
      ...blankMeta(DOC),
      neverSynced: false,
      lastServerSeq: 2,
      create: null,
    });
    if (pending)
      await store.append(DOC, {
        kind: "set",
        key: "script.paper",
        value: "a4",
        localSeq: 1,
        acked: false,
      });
    const prior = await store.load(DOC);
    w.records.setSeedId(null);
    w.cloud.seedId = "new";
    await w.restartNode();
    const answer = await w.request("POST", "/api/local/sign-in-to-sync", {
      token,
    });
    await w.settle();
    expect(w.records.docsOf("you")).toEqual([]);
    expect(w.records.sourceSeed()).toBeNull();
    expect(answer.status).toBe(503);
    expect(await store.load(DOC)).toEqual(prior);
  });
