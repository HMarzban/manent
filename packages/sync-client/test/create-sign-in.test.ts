import { expect, test } from "bun:test";
import { ConnectError } from "../src/index.ts";
import { DOC, setup, textOf, type } from "./scripted-server.ts";

const SCRIPT = "01950000-0000-7000-8000-00000000c005";
const create = { kind: "script", home: `project:${SCRIPT}`, workspaceId: null };

for (const reopen of [false, true])
  test(
    reopen
      ? "after sign-in a fresh client sends a saved script once"
      : "a create asking for sign-in leaves other live scripts alone until reconnect",
    async () => {
      const w = await setup();
      const transport = w.network.transport("dana");
      let attempts = 0;
      const connect = () =>
        w.makeClient({
          transport: {
            ...transport,
            async createDocument(request) {
              attempts++;
              return transport.createDocument(request);
            },
          },
        });
      const client = connect();
      const other = await client.open(DOC);
      await w.online();
      expect(other.status.get().synced).toBe(true);
      // A refused HTTP request does not necessarily close an existing socket.
      w.network.refuseSessions(true);
      const h = await client.open(SCRIPT, { create });
      type(h, "Dawn.");
      await w.settle();
      expect(h.status.get()).toMatchObject({
        saved: true,
        synced: false,
        waiting: 1,
        neverSynced: true,
        side: ["sign_in"],
      });
      type(h, " At the station.");
      type(other, "Live.");
      await w.settle();
      w.server.ackAll(DOC);
      await w.settle();
      client.retryNow();
      await w.settle();
      for (let i = 0; i < 4; ++i) {
        w.fake.advance(5_000);
        await w.settle();
      }
      expect(h.status.get()).toMatchObject({
        saved: true,
        synced: false,
        waiting: 1,
        side: ["sign_in"],
      });
      expect([attempts, w.connects(), w.closes()]).toEqual([1, 1, 0]);
      expect(client.link.get()).toMatchObject({
        state: "online",
        issue: "none",
      });
      expect(other.status.get()).toMatchObject({
        saved: true,
        synced: true,
        side: [],
      });
      expect(textOf(w.server.doc(DOC))).toBe("Live.\n");
      expect(w.server.got("PUSH").filter((m) => m.docId === SCRIPT)).toEqual(
        [],
      );
      expect(w.server.got("SUBSCRIBE").map((m) => m.docId)).toEqual([DOC]);
      w.network.refuseSessions(false);
      if (reopen) await client.close();
      else {
        client.setOnline(false);
        await w.settle();
      }
      const resumed = reopen ? connect() : client;
      const script = reopen ? await resumed.open(SCRIPT) : h;
      resumed.setOnline(true);
      await w.online();
      expect(textOf(script.doc())).toBe("Dawn. At the station.");
      expect([attempts, w.server.created.map((r) => r.docId)]).toEqual([
        2,
        [SCRIPT],
      ]);
      expect(
        w.server.got("SUBSCRIBE").filter((m) => m.docId === SCRIPT),
      ).toHaveLength(1);
      w.server.ackAll(SCRIPT);
      await w.settle();
      expect(textOf(w.server.doc(SCRIPT))).toBe("Dawn. At the station.");
      expect(script.status.get()).toMatchObject({
        saved: true,
        synced: true,
        waiting: 0,
        neverSynced: false,
        side: [],
      });
      await resumed.close();
    },
  );

for (const closed of [false, true])
  test(
    closed
      ? "a late sign-in refusal cannot disturb a closed script"
      : "a late sign-in refusal cannot disturb a newer connection",
    async () => {
      const w = await setup();
      const first = Promise.withResolvers<never>();
      const transport = w.network.transport("dana");
      let attempts = 0;
      const client = w.makeClient({
        transport: {
          ...transport,
          createDocument(request) {
            if (++attempts === 1) return first.promise;
            return transport.createDocument(request);
          },
        },
      });
      const other = await client.open(DOC);
      await w.online();
      const h = await client.open(SCRIPT, { create });
      await w.settle();
      expect(attempts).toBe(1);
      if (closed) await h.close();
      else {
        client.setOnline(false);
        await w.settle();
        client.setOnline(true);
        await w.online();
        expect(h.status.get().synced).toBe(true);
      }
      first.reject(new ConnectError("sign_in"));
      await w.settle();
      expect(h.status.get().side).toEqual([]);
      expect(client.link.get()).toMatchObject({
        state: "online",
        issue: "none",
      });
      expect(other.status.get().synced).toBe(true);
      expect(attempts).toBe(closed ? 1 : 2);
      await client.close();
    },
  );
