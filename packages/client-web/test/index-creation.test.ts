import { expect, spyOn, test } from "bun:test";
import { HANDSHAKE_TIMEOUT_MS } from "@manent/sync-client";
import { indexDocId, workspaceHome } from "@manent/sync-protocol";
import { webTransport } from "../src/index.ts";

const index = {
  docId: indexDocId("workspace", "demo-ws-fr"),
  kind: "index" as const,
  home: workspaceHome("demo-ws-fr"),
  workspaceId: null,
};

test("an unanswered index creation becomes retryable at the handshake deadline", async () => {
  const response = Promise.withResolvers<never>();
  const aborted: boolean[] = [];
  const transport = webTransport({
    baseUrl: "",
    session: () => "session",
    fetch: (_url, init) => {
      const { signal }: RequestInit = init;
      signal?.addEventListener("abort", () => {
        aborted.push(signal.aborted);
        response.reject(signal.reason);
      });
      return response.promise;
    },
  });
  const timer = spyOn(globalThis, "setTimeout");
  const clear = spyOn(globalThis, "clearTimeout");
  try {
    const pending = transport.createDocument(index);
    expect(aborted).toEqual([]);
    expect(timer.mock.calls.map(([, ms]) => ms)).toEqual([
      HANDSHAKE_TIMEOUT_MS,
    ]);
    const expire = timer.mock.calls[0]![0];
    if (typeof expire !== "function") throw new TypeError("missing deadline");
    expire();
    await expect(pending).rejects.toMatchObject({ code: "unreachable" });
    expect(aborted).toEqual([true]);
    expect(clear).toHaveBeenCalledWith(timer.mock.results[0]!.value);
  } finally {
    timer.mockRestore();
    clear.mockRestore();
  }
});

test("an index answer keeps each refusal distinct and cancels its deadline", async () => {
  const timer = spyOn(globalThis, "setTimeout");
  const clear = spyOn(globalThis, "clearTimeout");
  try {
    const create = (status: number) =>
      webTransport({
        baseUrl: "",
        session: () => "session",
        fetch: async () => ({ status, json: async () => ({}) }),
      }).createDocument(index);
    expect(await create(200)).toEqual({ ok: true });
    expect(await create(403)).toEqual({ ok: false, code: "forbidden" });
    expect(await create(410)).toEqual({ ok: false, code: "deleted" });
    await expect(create(401)).rejects.toMatchObject({ code: "sign_in" });
    await expect(create(429)).rejects.toMatchObject({ code: "unreachable" });
    expect(timer.mock.calls).toHaveLength(5);
    expect(timer.mock.results.map(({ value }) => value)).toEqual(
      clear.mock.calls.map(([id]) => id),
    );
  } finally {
    timer.mockRestore();
    clear.mockRestore();
  }
});
