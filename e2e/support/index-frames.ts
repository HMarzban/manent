import { createFrameDecoder } from "@manent/sync-protocol";
import type { Sender } from "@manent/sync-protocol";
import type { Page, WebSocket } from "@playwright/test";

/** Observe the wire independently of the page. Keep no URLs, identifiers or payloads. */
export function watchIndexFrames(page: Page, docId: string) {
  const start = performance.now();
  const events: { ms: number; socket: number; event: string }[] = [];
  let count = 0;
  const detach: (() => void)[] = [];
  const watch = (ws: WebSocket) => {
    const socket = ++count;
    const record = (event: string) => {
      if (events.length === 24) events.shift();
      events.push({ ms: Math.round(performance.now() - start), socket, event });
    };
    const read = (from: Sender) => {
      const decoder = createFrameDecoder({ from });
      return ({ payload }: { payload: string | Uint8Array }) => {
        if (typeof payload === "string") return;
        try {
          const result = decoder.push(payload);
          if (result.kind === "skipped" && result.doc?.docId === docId)
            record(`${from} skipped ${result.frameType}`);
          if (result.kind !== "message") return;
          const m = result.message;
          if ("docId" in m && m.docId !== docId) return;
          if (m.type === "ERROR" && m.doc && m.doc.docId !== docId) return;
          const detail =
            m.type === "SYNC"
              ? ` ${m.step}`
              : m.type === "ERROR"
                ? ` ${m.code}`
                : "";
          record(`${from} ${m.type}${detail}`);
        } catch {
          record("unreadable");
        }
      };
    };
    const sent = read("client");
    const received = read("server");
    const closed = () => record("close");
    const issue = () => record("socketerror");
    ws.on("framesent", sent);
    ws.on("framereceived", received);
    ws.on("close", closed);
    ws.on("socketerror", issue);
    detach.push(() => {
      ws.off("framesent", sent);
      ws.off("framereceived", received);
      ws.off("close", closed);
      ws.off("socketerror", issue);
    });
  };
  page.on("websocket", watch);
  return {
    events,
    stop() {
      page.off("websocket", watch);
      for (const stop of detach.splice(0)) stop();
    },
  };
}
