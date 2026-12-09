import { expect, test } from "bun:test";
import type {
  LocaleSeedResponse,
  MeResponse,
  SignInResponse,
  WorkspaceRef,
} from "@manent/sync-protocol";
import {
  createServer,
  createSignedSessionStore,
  createTicketStore,
} from "../src/index.ts";
import type { DemoLocaleSeed, SearchService } from "../src/index.ts";
import { createFakeDirectory, createFakeSignIn } from "../src/testing/index.ts";

const VERSIONS = {
  current: { protocol: 1, schema: 5, engine: 1, table: 1 },
  min: { protocol: 1, schema: 1, engine: 0, table: 1 },
};

function makeServer(options: {
  localeSeed?: DemoLocaleSeed | null;
  onLocaleSeedError?: (error: unknown) => void;
  onSearch?: (knownWorkspaces: readonly string[]) => void;
}) {
  const secret = new Uint8Array(32).fill(7);
  const sessions = createSignedSessionStore({ secret, now: () => 1_000 });
  const directory = createFakeDirectory([
    {
      user: { userId: "dana", name: "Dana Reyes" },
      workspaces: [
        { id: "medium", name: "Writers' room", seeding: null },
        { id: "heavy", name: "Lanternfield Studios", seeding: null },
      ],
    },
    {
      user: { userId: "you", name: "You" },
      workspaces: [{ id: "you", name: "Your desk", seeding: null }],
    },
  ]);
  const search: SearchService = {
    hooks: {},
    search(_userId, params) {
      options.onSearch?.(params.knownWorkspaces ?? []);
      return {
        ok: true,
        value: { results: [] },
      };
    },
    scheduleCatchUp() {},
    catchUpNow() {},
    stop() {},
  };
  return createServer({
    http: {
      allowedHosts: ["localhost:4747"],
      openUrl: "http://localhost:4747",
      webDir: null,
    },
    auth: {
      signIn: createFakeSignIn([
        { userId: "dana", name: "Dana Reyes" },
        { userId: "you", name: "You" },
      ]),
      directory,
      sessions,
    },
    demo: {
      seedId: () => "seed-1",
      control: null,
      controls: null,
      localeSeed: options.localeSeed ?? null,
      onLocaleSeedError: options.onLocaleSeedError,
    },
    socket: {
      tickets: createTicketStore({ now: () => 1_000 }),
      versions: VERSIONS,
      allowedOrigins: ["http://localhost:4747"],
    },
    sync: {
      storage: {} as never,
      checkpointer: { request() {}, stop() {} } as never,
      clock: { now: () => 1_000, schedule: () => () => {} },
      defer: (fn) => fn(),
      ids: () => "id-1",
      registry: {} as never,
    },
    search,
  });
}

test("POST /api/sign-in with locale, GET /api/me?locale=, POST /api/demo/locale-seed and /api/search integrate cleanly", async () => {
  const seeded = new Set<string>();
  const ensureCalls: { locale: string; userId: string }[] = [];
  const searchWorkspaces: (readonly string[])[] = [];
  const arRef: WorkspaceRef = {
    id: "demo-ws-ar",
    name: "استوديو الخليج",
    seeding: null,
  };

  const localeSeed: DemoLocaleSeed = {
    async ensure(locale, userId) {
      ensureCalls.push({ locale, userId });
      if (locale === "ar" && userId === "dana") {
        seeded.add("ar");
        return arRef;
      }
      return null;
    },
    workspaceOf(userId, locale) {
      return userId === "dana" && locale === "ar" && seeded.has("ar")
        ? arRef
        : null;
    },
    seededWorkspaceIds(userId) {
      return userId === "dana" && seeded.has("ar") ? ["demo-ws-ar"] : [];
    },
  };

  const server = makeServer({
    localeSeed,
    onSearch: (ws) => searchWorkspaces.push(ws),
  });
  const req = (
    method: string,
    path: string,
    opts?: { token?: string; body?: unknown; ip?: string },
  ) =>
    server.fetch(
      new Request(`http://localhost:4747${path}`, {
        method,
        headers: {
          ...(opts?.token ? { Authorization: `Bearer ${opts.token}` } : {}),
          ...(opts?.body !== undefined
            ? { "Content-Type": "application/json" }
            : {}),
        },
        body: opts?.body === undefined ? null : JSON.stringify(opts.body),
      }),
      { remoteAddress: opts?.ip ?? "127.0.0.1", upgrade: () => false },
    );

  // Unauthenticated /api/demo/locale-seed returns 401
  const unauth = await req("POST", "/api/demo/locale-seed", {
    body: { locale: "ar" },
  });
  expect(unauth?.status).toBe(401);

  // Sign-in with locale lazily seeds before issuing token
  const signInRes = await req("POST", "/api/sign-in", {
    body: { userId: "dana", locale: "ar" },
  });
  expect(signInRes?.status).toBe(200);
  const { token } = (await signInRes!.json()) as SignInResponse;
  expect(ensureCalls).toEqual([{ locale: "ar", userId: "dana" }]);

  // GET /api/me without locale or ?locale=en returns strictly English workspaces (0 pollution!)
  const meDefault = (await (await req("GET", "/api/me", {
    token,
  }))!.json()) as MeResponse;
  expect(meDefault.workspaces.map((w) => w.id)).toEqual(["medium", "heavy"]);
  const meEn = (await (await req("GET", "/api/me?locale=en", {
    token,
  }))!.json()) as MeResponse;
  expect(meEn.workspaces.map((w) => w.id)).toEqual(["medium", "heavy"]);

  // GET /api/me?locale=ar prepends demo-ws-ar
  const meAr = (await (await req("GET", "/api/me?locale=ar", {
    token,
  }))!.json()) as MeResponse;
  expect(meAr.workspaces.map((w) => w.id)).toEqual([
    "demo-ws-ar",
    "medium",
    "heavy",
  ]);

  // POST /api/demo/locale-seed works on LAN IP too and rejects invalid payload
  const lanRes = await req("POST", "/api/demo/locale-seed", {
    token,
    ip: "192.168.1.42",
    body: { locale: "ar" },
  });
  expect(lanRes?.status).toBe(200);
  expect((await lanRes!.json()) as LocaleSeedResponse).toEqual({
    ok: true,
    ready: true,
    workspaceId: "demo-ws-ar",
    workspace: arRef,
  });

  const badRes = await req("POST", "/api/demo/locale-seed", {
    token,
    body: { locale: "" },
  });
  expect(badRes?.status).toBe(400);

  // Search includes seededWorkspaceIds
  const searchRes = await req("GET", "/api/search?q=khor", { token });
  expect(searchRes?.status).toBe(200);
  expect(searchWorkspaces).toEqual([["medium", "heavy", "demo-ws-ar"]]);
});

test("POST /api/demo/locale-seed returns 404 when localeSeed is absent", async () => {
  const server = makeServer({ localeSeed: null });
  const res = await server.fetch(
    new Request("http://localhost:4747/api/demo/locale-seed", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ locale: "ar" }),
    }),
    { remoteAddress: "127.0.0.1", upgrade: () => false },
  );
  expect(res?.status).toBe(404);
});

test("POST /api/sign-in degrades cleanly to 200 OK when localeSeed.ensure() rejects", async () => {
  const seedFailure = new Error("staging_disk_full");
  const logged: unknown[] = [];
  const failingSeed: DemoLocaleSeed = {
    async ensure() {
      throw seedFailure;
    },
    workspaceOf: () => null,
    seededWorkspaceIds: () => [],
  };

  const server = makeServer({
    localeSeed: failingSeed,
    onLocaleSeedError: (err) => logged.push(err),
  });
  const signInRes = await server.fetch(
    new Request("http://localhost:4747/api/sign-in", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: "dana", locale: "ar" }),
    }),
    { remoteAddress: "127.0.0.1", upgrade: () => false },
  );
  expect(signInRes?.status).toBe(200);
  const body = (await signInRes!.json()) as SignInResponse;
  expect(body.user).toEqual({ userId: "dana", name: "Dana Reyes" });
  expect(typeof body.token).toBe("string");
  expect(body.token.length).toBeGreaterThan(0);
  expect(logged).toEqual([seedFailure]);

  // Token issued after degraded locale seed still authenticates /api/me cleanly
  const meRes = await server.fetch(
    new Request("http://localhost:4747/api/me?locale=ar", {
      method: "GET",
      headers: { Authorization: `Bearer ${body.token}` },
    }),
    { remoteAddress: "127.0.0.1", upgrade: () => false },
  );
  expect(meRes?.status).toBe(200);
  expect(
    ((await meRes!.json()) as MeResponse).workspaces.map((w) => w.id),
  ).toEqual(["medium", "heavy"]);
});
