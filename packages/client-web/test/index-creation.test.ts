import { expect, spyOn, test } from "bun:test";
import { HANDSHAKE_TIMEOUT_MS } from "@manent/sync-client";
import { indexDocId, projectHome, workspaceHome } from "@manent/sync-protocol";
import { webTransport } from "../src/index.ts";

const index = {
  docId: indexDocId("workspace", "demo-ws-fr"),
  kind: "index" as const,
  home: workspaceHome("demo-ws-fr"),
  workspaceId: null,
};

const script = {
  docId: "01a1e81d-c6f2-7301-a0f6-5c345eb6c7cd",
  kind: "script" as const,
  home: projectHome("7c1e2a90-4b5d-4f3e-8a21-93d0c6b5e4f2"),
  workspaceId: null,
};

for (const request of [index, script])
  test(`an unanswered ${request.kind} creation becomes retryable at the handshake deadline`, async () => {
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
      const pending = transport.createDocument(request);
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

test("a slow script creation keeps one request until its reply and cancels the deadline", async () => {
  const response = Promise.withResolvers<{
    status: number;
    json(): Promise<unknown>;
  }>();
  const signals: (AbortSignal | undefined)[] = [];
  const transport = webTransport({
    baseUrl: "",
    session: () => "session",
    fetch: (_url, { signal }) => {
      signals.push(signal);
      return response.promise;
    },
  });
  const timer = spyOn(globalThis, "setTimeout");
  const clear = spyOn(globalThis, "clearTimeout");
  try {
    const pending = transport.createDocument({
      ...script,
      workspaceId: "medium",
    });
    await Promise.resolve();
    expect(signals.map((signal) => signal?.aborted)).toEqual([false]);
    expect(clear).not.toHaveBeenCalled();
    response.resolve({ status: 200, json: async () => ({}) });
    expect(await pending).toEqual({ ok: true });
    expect(signals.map((signal) => signal?.aborted)).toEqual([false]);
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
