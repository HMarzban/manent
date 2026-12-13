import type { DesktopNode } from "@manent/local-node";
import type { Listener } from "@manent/server-core";
import type { CloudProcess } from "../cloud.ts";
import { Electrobun, Utils } from "./sdk.ts";
import { hold } from "./window.ts";

/** What is closed at quit, in this order. */
interface Held {
  stopUpdates(): void;
  closePresentWindows(): void;
  flush(): void;
  node: DesktopNode;
  listener: Listener;
  /** Started beside the node, so the window never waits for it. */
  cloud: Promise<CloudProcess | null>;
}

/** Vetoes the first quit, closes what runs, then quits for good. Returns the deduplicated shutdown helper. */
export function quitCleanly(held: Held): () => Promise<void> {
  let closed = false;
  let shutdown: Promise<void> | null = null;
  const closeAll = (): Promise<void> =>
    (shutdown ??= (async () => {
      held.stopUpdates();
      held.closePresentWindows();
      held.flush();
      await held.node.close();
      await held.listener.stop();
      await (await held.cloud)?.stop();
      closed = true;
    })());
  Electrobun.events.on("before-quit", (event: unknown) => {
    if (closed) return;
    hold(event);
    if (shutdown !== null) return;
    void closeAll().then(() => Utils.quit());
  });
  return closeAll;
}
