import { expect, test } from "bun:test";
import type { DocEvent, DocHandle } from "@manent/sync-client";
import type { VersionItem } from "@manent/sync-protocol";
import { createValue } from "@manent/ui";
import { createVersionLists } from "../src/history/version-list.ts";
import { SYNCED_STATUS } from "./sync.fixtures.ts";

const imported: VersionItem = {
  id: "from-device",
  kind: "named",
  name: "Dawn",
  createdByUserId: "ana",
  createdAt: 1_000,
  onDevice: false,
  position: null,
  engineVersion: null,
  summary: null,
};

for (const scenario of ["empty", "closed", "local", "unavailable"] as const) {
  const closed = scenario === "closed";
  test(
    closed
      ? "a late version list cannot reopen a closed History pane"
      : `a version notice supersedes a delayed ${scenario} reply and refreshes History once`,
    async () => {
      const started = Promise.withResolvers<void>();
      const pending = Promise.withResolvers<void>();
      const listeners = new Set<(event: DocEvent) => void>();
      const handle = {
        status: createValue({
          ...SYNCED_STATUS,
          neverSynced: scenario === "local",
        }),
        on(listener: (event: DocEvent) => void) {
          listeners.add(listener);
          return () => listeners.delete(listener);
        },
        deviceVersions: async () => [],
        lastServerSeq: () => 1,
        close: async () => {},
      } as unknown as DocHandle;
      let reads = 0;
      const lists = createVersionLists({
        http: {
          async get() {
            const first = ++reads === 1;
            if (first) {
              started.resolve();
              await pending.promise;
              if (scenario === "local")
                return new Response(null, { status: 404 });
              if (scenario === "unavailable")
                return new Response(null, { status: 503 });
            }
            return Response.json({
              versions: first ? [] : [imported],
              next: null,
              head: { generation: 1, seq: first ? 0 : 1 },
              othersCanOpen: false,
            });
          },
          post: async () => new Response(),
        },
        open: async () => handle,
        userId: "ana",
        now: () => 2_000,
        opened: () => false,
      });
      const shown: string[] = [];
      const stop = lists.rows("script").subscribe((value) => {
        if (value.state.kind !== "loading") shown.push(value.state.kind);
      });
      try {
        await started.promise;
        for (const notify of listeners) {
          const event = {
            type: "control",
            kind: "version_created",
            data: new Uint8Array(),
          } as const;
          notify(event);
          notify(event);
        }
        expect(reads).toBe(1);
        if (closed) stop();
        pending.resolve();
        await new Promise((resolve) => setImmediate(resolve));
        expect([reads, lists.cached("script")]).toEqual(
          closed ? [1, []] : [2, [imported]],
        );
        expect(shown).toEqual(closed ? [] : ["ready"]);
      } finally {
        pending.resolve();
        stop();
      }
    },
  );
}

test("ordinary sync updates let an open page finish while a new version preserves older pages", async () => {
  const first = { ...imported, id: "first" };
  const earlier = { ...imported, id: "earlier" };
  const nextPage = Promise.withResolvers<void>();
  const status = createValue({ ...SYNCED_STATUS });
  let notify!: (event: DocEvent) => void;
  const seen: (string | undefined)[] = [];
  const handle = {
    on(listener: (event: DocEvent) => void) {
      notify = listener;
      return () => {};
    },
    status,
    lastServerSeq: () => 1,
    deviceVersions: async () => [],
    close: async () => {},
  } as unknown as DocHandle;
  const lists = createVersionLists({
    http: {
      async get(_, query) {
        const cursor = query.cursor;
        seen.push(cursor);
        if (cursor) await nextPage.promise;
        return Response.json({
          versions: cursor
            ? [earlier]
            : seen.length === 1
              ? [first]
              : [imported, first],
          next: cursor ? null : "older",
          head: { generation: 1, seq: 1 },
          othersCanOpen: false,
        });
      },
      post: async () => new Response(),
    },
    open: async () => handle,
    userId: "ana",
    now: () => 2000,
    opened: () => false,
  });
  const stop = lists.rows("script").subscribe(() => {});
  try {
    await new Promise((resolve) => setImmediate(resolve));
    lists.more("script");
    status.set({ ...SYNCED_STATUS, waiting: 1 });
    notify({
      type: "control",
      kind: "version_created",
      data: new Uint8Array(),
    });
    await new Promise((resolve) => setImmediate(resolve));
    nextPage.resolve();
    await new Promise((resolve) => setImmediate(resolve));
    expect(seen).toEqual([undefined, "older", undefined]);
    expect(lists.cached("script")).toEqual([imported, first, earlier]);
  } finally {
    nextPage.resolve();
    stop();
  }
});
