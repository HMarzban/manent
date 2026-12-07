import { expect, test } from "bun:test";
import { createMemoryStorage } from "@manent/storage/testing";
import { indexDocId, workspaceHome } from "@manent/sync-protocol";
import type {
  LocaleSeedResponse,
  MeResponse,
  SignInResponse,
} from "@manent/sync-protocol";
import { createNodeLocaleSeed } from "../src/node/locale-seed.ts";
import type { LocaleWorkspaceDescriptor } from "../src/node/ports.ts";
import { createMemoryRecords } from "../src/testing/index.ts";
import { nodeWorld } from "./relay-world.ts";

const DESCRIPTORS: readonly LocaleWorkspaceDescriptor[] = [
  {
    locale: "ar",
    id: "demo-ws-ar",
    name: "استوديو الخليج",
    memberUserIds: ["dana", "sam", "priya", "leo", "ana"],
  },
  {
    locale: "fa",
    id: "demo-ws-fa",
    name: "استودیو نگارش",
    memberUserIds: ["dana", "sam", "priya", "leo", "ana"],
  },
];

test("createNodeLocaleSeed forwards POST /api/demo/locale-seed after waitToken, deduplicates in-flight calls and clears on reset", async () => {
  const storage = createMemoryStorage({ now: () => 0 });
  const records = createMemoryRecords();
  const forwarded: { token: string; url: string; body: unknown }[] = [];
  let releaseForward!: () => void;
  const gate = new Promise<void>((resolve) => {
    releaseForward = resolve;
  });

  const localeSeed = createNodeLocaleSeed({
    descriptors: DESCRIPTORS,
    storage,
    records,
    cloud: {
      async forward(token, request) {
        forwarded.push({
          token,
          url: request.url,
          body: await request.json(),
        });
        await gate;
        return Response.json({
          ok: true,
          ready: true,
          workspaceId: "demo-ws-ar",
        });
      },
    },
    waitToken: async (userId) => (userId === "you" ? null : `cloud-${userId}`),
    waitReseed: async () => {},
  });

  expect(localeSeed.workspaceOf("dana", "ar")).toBeNull();
  expect(localeSeed.seededWorkspaceIds("dana")).toEqual([]);
  expect(await localeSeed.ensure("ar", "you")).toBeNull();
  expect(await localeSeed.ensure("en", "dana")).toBeNull();

  const p1 = localeSeed.ensure("ar", "dana");
  const p2 = localeSeed.ensure("ar", "sam");
  releaseForward();
  const [r1, r2] = await Promise.all([p1, p2]);

  expect(forwarded).toEqual([
    {
      token: "cloud-dana",
      url: "http://cloud/api/demo/locale-seed",
      body: { locale: "ar" },
    },
  ]);
  expect(r1).toEqual({
    id: "demo-ws-ar",
    name: "استوديو الخليج",
    seeding: null,
  });
  expect(r2).toEqual(r1);
  expect(localeSeed.workspaceOf("dana", "ar")).toEqual(r1);
  expect(localeSeed.workspaceOf("dana", "fa")).toBeNull();
  expect(localeSeed.seededWorkspaceIds("dana")).toEqual(["demo-ws-ar"]);

  localeSeed.clear();
  expect(localeSeed.workspaceOf("dana", "ar")).toBeNull();
  expect(localeSeed.seededWorkspaceIds("dana")).toEqual([]);
});

test("createNodeLocaleSeed keeps locally mirrored studios visible offline and hides everything when demo is dismissed", async () => {
  const storage = createMemoryStorage({ now: () => 0 });
  const records = createMemoryRecords();
  const wsIndex = indexDocId("workspace", "demo-ws-fa");
  storage.directory.place(
    wsIndex,
    { kind: "project", id: wsIndex },
    "index",
    "dana",
  );
  expect(workspaceHome("demo-ws-fa")).toBe(`project:${wsIndex}`);

  const localeSeed = createNodeLocaleSeed({
    descriptors: DESCRIPTORS,
    storage,
    records,
    cloud: {
      async forward() {
        throw new Error("offline");
      },
    },
    waitToken: async () => null,
    waitReseed: async () => {},
  });

  expect(localeSeed.workspaceOf("dana", "fa")).toEqual({
    id: "demo-ws-fa",
    name: "استودیو نگارش",
    seeding: null,
  });
  expect(await localeSeed.ensure("fa", "dana")).toEqual({
    id: "demo-ws-fa",
    name: "استودیو نگارش",
    seeding: null,
  });
  expect(localeSeed.seededWorkspaceIds("dana")).toEqual(["demo-ws-fa"]);
  expect(await localeSeed.ensure("ar", "dana")).toBeNull();

  records.setDemoDismissed(true);
  expect(localeSeed.workspaceOf("dana", "fa")).toBeNull();
  expect(localeSeed.seededWorkspaceIds("dana")).toEqual([]);
  expect(await localeSeed.ensure("fa", "dana")).toBeNull();
});

test("createNodeCore forwards POST /api/demo/locale-seed, scopes /api/me?locale=, clears on reseed and hides on demo dismissal", async () => {
  const cloudSeedCalls: string[] = [];
  const w = nodeWorld({
    localeWorkspaces: DESCRIPTORS,
    onForward(_token, request) {
      if (new URL(request.url).pathname !== "/api/demo/locale-seed")
        return null;
      return request.json().then((body: unknown) => {
        const locale =
          typeof body === "object" &&
          body !== null &&
          "locale" in body &&
          typeof body.locale === "string"
            ? body.locale
            : "";
        cloudSeedCalls.push(locale);
        return Response.json({
          ok: true,
          ready: true,
          workspaceId: `demo-ws-${locale}`,
        });
      });
    },
  });
  w.records.setSeedId("seed-1");
  w.cloud.seedId = "seed-1";

  // Sign-in as Dana with locale="ar" forwards locale seed after cloudSessions settles
  const signInRes = await w.request("POST", "/api/sign-in", {
    body: { userId: "dana", locale: "ar" },
  });
  expect(signInRes.status).toBe(200);
  const { token } = (await signInRes.json()) as SignInResponse;
  await w.settle();
  expect(cloudSeedCalls).toEqual(["ar"]);

  // GET /api/me without locale has 0 locale workspaces; ?locale=ar returns demo-ws-ar
  const meEn = (await (
    await w.request("GET", "/api/me", { token })
  ).json()) as MeResponse;
  expect(meEn.workspaces).toEqual([]);

  const meAr = (await (
    await w.request("GET", "/api/me?locale=ar", { token })
  ).json()) as MeResponse;
  expect(meAr.workspaces).toEqual([
    { id: "demo-ws-ar", name: "استوديو الخليج", seeding: null },
  ]);

  // Direct POST /api/demo/locale-seed activates fa cleanly
  const seedFa = await w.request("POST", "/api/demo/locale-seed", {
    token,
    body: { locale: "fa" },
  });
  expect(seedFa.status).toBe(200);
  expect((await seedFa.json()) as LocaleSeedResponse).toEqual({
    ok: true,
    ready: true,
    workspaceId: "demo-ws-fa",
    workspace: { id: "demo-ws-fa", name: "استودیو نگارش", seeding: null },
  });

  // Cloud demo reseed wipes node & clears activated locale workspaces
  w.cloud.seedId = "seed-2";
  await w.openSynced("dana", "01a1e81d-c6f2-7301-a0f6-5c345eb6c7cd");
  await w.settle();
  const afterReseed = (await (
    await w.request("GET", "/api/me?locale=ar", { token })
  ).json()) as MeResponse;
  expect(afterReseed.workspaces).toEqual([]);

  // Dismissing demo mode returns 404 on /api/demo/locale-seed
  await w.request("POST", "/api/local/demo-mode", {
    body: { dismissed: true },
  });
  const dismissed = await w.request("POST", "/api/demo/locale-seed", {
    token,
    body: { locale: "ar" },
  });
  expect(dismissed.status).toBe(404);
});
