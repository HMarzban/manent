import { expect, test } from "bun:test";
import { EventEmitter } from "node:events";
import { encodeMessage, indexDocId } from "@manent/sync-protocol";
import type { Page } from "@playwright/test";
import { watchIndexFrames } from "../support/index-frames.ts";

test("the studio trace keeps only handshake metadata for its index and stops after opening", () => {
  const page = new EventEmitter();
  const socket = new EventEmitter();
  const docId = indexDocId("workspace", "demo-ws-fa");
  const trace = watchIndexFrames(page as unknown as Page, docId);
  page.emit("websocket", socket);
  const step = {
    type: "SYNC",
    generation: 1,
    step: "step2",
    data: new TextEncoder().encode("private"),
  } as const;
  for (const id of [indexDocId("user", "dana"), docId])
    socket.emit("framereceived", {
      payload: encodeMessage({ ...step, docId: id }),
    });
  const skipped = encodeMessage({ ...step, docId });
  skipped[1] = 128;
  socket.emit("framereceived", { payload: skipped });
  socket.emit("framesent", {
    payload: encodeMessage({ type: "PING", nonce: 8 }),
  });
  socket.emit("framereceived", {
    payload: encodeMessage({
      type: "ERROR",
      doc: { docId, generation: 1 },
      code: 4403,
      message: "private",
      clientSeq: null,
      retryAfterMs: null,
      permanent: true,
    }),
  });
  socket.emit("framereceived", { payload: new Uint8Array() });
  socket.emit("close");
  trace.stop();
  page.emit("websocket", socket);
  expect(trace.events.map(({ ms: _ms, ...event }) => event)).toEqual([
    { socket: 1, event: "server SYNC step2" },
    { socket: 1, event: "server skipped 20" },
    { socket: 1, event: "client PING" },
    { socket: 1, event: "server ERROR 4403" },
    { socket: 1, event: "unreadable" },
    { socket: 1, event: "close" },
  ]);
  expect(page.listenerCount("websocket")).toBe(0);
  expect(socket.eventNames()).toEqual([]);
});
