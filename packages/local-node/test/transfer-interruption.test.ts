import { expect, test } from "bun:test";
import { loadDoc, scriptSettings } from "@manent/crdt";
import { nodeDocOf } from "../src/relay/follow.ts";
import { DOC, nodeWorld } from "./relay-world.ts";

const PAPER = "script.paper";
const FIRST = "A car passes.";
const LATER = " Then a second.";
async function afterStart() {
  const w = nodeWorld();
  const token = await w.chooses("you");
  const h = await w.open("you", DOC, true);
  w.windowTypes("you", DOC, FIRST);
  w.windowSets("you", DOC, PAPER, "a4");
  await w.settle();
  const cut = Promise.withResolvers<void>();
  const start = w.records.startHandoff;
  w.records.startHandoff = (row, transfer) => {
    start(row, transfer);
    if (row.docId === DOC) {
      cut.resolve();
      throw new Error("stopped after the durable transfer began");
    }
  };
  const signIn = async () =>
    expect(
      (await w.request("POST", "/api/local/sign-in-to-sync", { token })).status,
    ).toBe(200);
  await signIn();
  await w.drive(cut.promise);
  expect(w.records.docState(DOC)).toEqual({
    state: "handing_off",
    userId: "you",
    generation: 0,
  });
  const saved = w.records.handoff(DOC)!;
  expect(w.adoptions).toEqual([]);
  const snapshot = loadDoc(saved.snapshot);
  expect(scriptSettings(snapshot).entries()[PAPER]).toBe("a4");
  snapshot.destroy();
  w.cloud.api.down(true);
  w.cloudNet.partition(true);
  await w.restartNode();
  const paper = () => {
    const d = nodeDocOf(w.nodeStorage, DOC)!;
    try {
      return scriptSettings(d).entries()[PAPER];
    } finally {
      d.destroy();
    }
  };
  const online = async () => {
    w.cloud.api.down(false);
    w.cloudNet.partition(false);
    await signIn();
    await w.settle();
  };
  const close = async () => {
    await w.drive(w.core.close());
    await w.cloud.service.shutdown();
  };
  return { w, h, online, paper, saved, close, token };
}

for (const restart of [false, true])
  test(
    "a pending setting and subsequent typing survive first sync " +
      (restart ? "after two offline restarts" : "without a restart"),
    async () => {
      const { w, h, online, paper, saved, close } = await afterStart();
      try {
        w.windowSets("you", DOC, PAPER, "letter");
        w.windowTypes("you", DOC, LATER);
        await w.settle();
        expect(w.nodeText(DOC)).toEqual([FIRST + LATER]);
        expect(h.status.get()).toMatchObject({ saved: true, synced: false });
        if (restart) {
          await w.restartNode();
          await w.restartNode();
        }
        expect(w.records.handoff(DOC)).toEqual(saved);
        const adoptions: string[] = [];
        const adopt = w.cloud.api.adopt;
        w.cloud.api.adopt = (who, body) => {
          if (body.docId === DOC) {
            adoptions.push(body.key);
            expect(body.state).toBe(saved.snapshot.toBase64());
          }
          return adopt(who, body);
        };
        await online();
        const other = await w.browserHandle("you", DOC);
        await w.settle();
        expect(adoptions).toEqual([saved.key]);
        const values = () => [
          h.settings.get()[PAPER],
          paper(),
          w.cloudSettings(DOC)[PAPER],
          other.settings.get()[PAPER],
        ];
        expect(values()).toEqual(["letter", "letter", "letter", "letter"]);
        await w.restartNode();
        expect(values()).toEqual(["letter", "letter", "letter", "letter"]);
        expect(w.nodeText(DOC)).toEqual([FIRST + LATER]);
        expect(w.cloudText(DOC)).toEqual([FIRST + LATER]);
        expect(w.cloud.refusals).toEqual([]);
        expect(
          w.cloud.sets.filter((s) => s.docId === DOC).map((s) => s.key),
        ).toEqual([PAPER]);
        expect(h.status.get()).toMatchObject({
          saved: true,
          synced: true,
          waiting: 0,
        });
      } finally {
        await close();
      }
    },
  );

test("a lost window receipt keeps exactly one request through another offline start", async () => {
  const { w, h, online, close } = await afterStart();
  try {
    w.windowLosesAcks("you", true);
    w.windowSets("you", DOC, PAPER, "letter");
    await w.settle();
    const waiting = w.records.heldSettings(DOC);
    expect(waiting).toMatchObject([
      { docId: DOC, userId: "you", key: PAPER, value: '"letter"' },
    ]);
    w.windowLosesAcks("you", false);
    w.windowReconnects("you");
    await w.settle();
    await w.restartNode();
    expect(w.records.heldSettings(DOC)).toEqual(waiting);
    expect(h.upstream.get()).toMatchObject({ waiting: 1, synced: false });
    await online();
    expect(w.cloudSettings(DOC)[PAPER]).toBe("letter");
    expect(w.cloud.sets.filter((s) => s.docId === DOC)).toHaveLength(1);
    expect(w.records.heldSettings(DOC)).toEqual([]);
  } finally {
    await close();
  }
});

test("closing the whole app still leaves a request for the first upstream journal", async () => {
  const { w, saved, close, online } = await afterStart();
  try {
    w.windowSets("you", DOC, PAPER, "letter");
    await w.settle();
    await w.closeWindow("you");
    await w.restartNode();
    expect(w.records.handoff(DOC)).toEqual(saved);
    expect(w.records.heldSettings(DOC)).toHaveLength(1);
    await online();
    expect(w.cloudSettings(DOC)[PAPER]).toBe("letter");
    expect(w.cloudText(DOC)).toEqual([FIRST]);
    const fresh = await w.open("you", DOC);
    expect(fresh.settings.get()[PAPER]).toBe("letter");
    expect(w.records.heldSettings(DOC)).toEqual([]);
    expect(w.cloud.sets.filter((s) => s.docId === DOC)).toHaveLength(1);
  } finally {
    await close();
  }
});

test("an unwritable request and a later line cannot be acknowledged past the missing setting", async () => {
  const { w, h, online, close } = await afterStart();
  try {
    const hold = w.records.holdSetting;
    let faults = 0;
    w.records.holdSetting = () => {
      faults++;
      throw new Error("no space");
    };
    w.windowSets("you", DOC, PAPER, "letter");
    w.windowTypes("you", DOC, LATER);
    await w.settle();
    expect(faults).toBeGreaterThan(0);
    expect(w.records.heldSettings(DOC)).toEqual([]);
    expect(h.status.get()).toMatchObject({ saved: false, synced: false });
    w.records.holdSetting = hold;
    w.clock.advance(5_000);
    await w.settle();
    expect(w.records.heldSettings(DOC)).toHaveLength(1);
    await online();
    expect(w.cloudSettings(DOC)[PAPER]).toBe("letter");
    expect(w.cloudText(DOC)).toEqual([FIRST + LATER]);
  } finally {
    await close();
  }
});

test("a second request during the journal write must keep its place after the first", async () => {
  const { w, online, close } = await afterStart();
  const entered = Promise.withResolvers<void>();
  const release = Promise.withResolvers<void>();
  try {
    w.windowSets("you", DOC, PAPER, "letter");
    await w.settle();
    const store = w.upstreamStores.store("you");
    const append = store.append.bind(store);
    store.append = async (id, entry) => {
      if (id === DOC && entry.kind === "set" && entry.localSeq === 1) {
        entered.resolve();
        await release.promise;
      }
      return append(id, entry);
    };
    const switching = online();
    await w.drive(entered.promise);
    expect(w.records.docState(DOC)?.state).toBe("handing_off");
    w.windowSets("you", DOC, PAPER, "a4");
    await w.settle();
    expect(w.records.heldSettings(DOC).map((s) => s.value)).toEqual([
      '"letter"',
      '"a4"',
    ]);
    release.resolve();
    await switching;
    await w.settle();
    expect(
      w.cloud.sets
        .filter((s) => s.docId === DOC)
        .map((s) => new TextDecoder().decode(s.value)),
    ).toEqual(['"letter"', '"a4"']);
    expect(w.records.heldSettings(DOC)).toEqual([]);
    expect(w.cloudSettings(DOC)[PAPER]).toBe("a4");
  } finally {
    release.resolve();
    await close();
  }
});

test("resuming after the journal write uses one transfer, one setting and the original key", async () => {
  const { w, online, close, saved } = await afterStart();
  try {
    w.windowSets("you", DOC, PAPER, "letter");
    await w.settle();
    w.records.finishHandoff = () => {
      throw new Error("interrupted after journal write");
    };
    await online();
    const file = w.cloudStorage.open(
      w.cloudStorage.directory.placeOf(DOC)!.home,
    );
    expect(file.adoptions.get(DOC)?.key).toBe(saved.key);
    expect(w.records.handoff(DOC)).toEqual(saved);
    expect(w.records.heldSettings(DOC)).toHaveLength(1);
    const journal = await w.upstreamStores.store("you").load(DOC);
    expect(journal?.entries).toEqual([
      { kind: "set", localSeq: 1, acked: false, key: PAPER, value: '"letter"' },
    ]);
    await w.restartNode();
    expect(w.cloudSettings(DOC)[PAPER]).toBe("letter");
    expect(w.cloud.sets.filter((s) => s.docId === DOC)).toHaveLength(1);
    expect(file.adoptions.get(DOC)?.key).toBe(saved.key);
    expect(w.records.handoff(DOC)).toBeNull();
    expect(w.records.heldSettings(DOC)).toEqual([]);
  } finally {
    await close();
  }
});

test("a setting refused by the cloud after transfer cannot return after a restart", async () => {
  const { w, online, close, paper } = await afterStart();
  try {
    w.windowSets("you", DOC, PAPER, "a5");
    await w.settle();
    await w.restartNode();
    await online();
    expect(
      w.cloud.sets
        .filter((s) => s.docId === DOC)
        .map((s) => new TextDecoder().decode(s.value)),
    ).toEqual(['"a5"']);
    expect(w.cloudSettings(DOC)[PAPER]).toBe("a4");
    expect(w.records.heldSettings(DOC)).toEqual([]);
    await w.restartNode();
    expect(paper()).toBe("a4");
    expect(w.cloud.sets.filter((s) => s.docId === DOC)).toHaveLength(1);
  } finally {
    await close();
  }
});

test("a reopened window can set a local paper size even if its sequence starts over", async () => {
  const w = nodeWorld();
  try {
    await w.chooses("you");
    await w.open("you", DOC, true);
    w.windowTypes("you", DOC, FIRST);
    await w.settle();
    w.windowSets("you", DOC, PAPER, "letter");
    await w.settle();
    await w.closeWindow("you");
    const fresh = await w.open("you", DOC);
    expect(fresh.settings.get()[PAPER]).toBe("letter");
    w.windowSets("you", DOC, PAPER, "a4");
    await w.settle();
    expect(fresh.settings.get()[PAPER]).toBe("a4");
    const saved = nodeDocOf(w.nodeStorage, DOC)!;
    try {
      expect(scriptSettings(saved).entries()[PAPER]).toBe("a4");
    } finally {
      saved.destroy();
    }
  } finally {
    await w.drive(w.core.close());
    await w.cloud.service.shutdown();
  }
});

test("resending a lost acknowledgement after hand-off cannot undo a later cloud setting", async () => {
  const { w, online, paper, close } = await afterStart();
  try {
    w.windowLosesAcks("you", true);
    w.windowSets("you", DOC, PAPER, "letter");
    await w.settle();
    await online();
    expect(w.cloudSettings(DOC)[PAPER]).toBe("letter");
    const other = await w.browserHandle("you", DOC);
    other.setSetting(PAPER, "a4");
    await w.settle();
    expect(w.cloudSettings(DOC)[PAPER]).toBe("a4");
    w.windowLosesAcks("you", false);
    await w.restartNode();
    expect(
      w.cloud.sets
        .filter((s) => s.docId === DOC)
        .map((s) => new TextDecoder().decode(s.value)),
    ).toEqual(['"letter"', '"a4"']);
    expect(paper()).toBe("a4");
    expect(w.cloudSettings(DOC)[PAPER]).toBe("a4");
  } finally {
    await close();
  }
});

test("a new journal may reuse an old window's sequence while transfer is pending", async () => {
  const { w, online, close } = await afterStart();
  try {
    w.windowSets("you", DOC, PAPER, "letter");
    await w.settle();
    await w.closeWindow("you");
    await w.restartNode();
    await w.open("you", DOC);
    for (const paper of ["letter", "a4", "letter"]) {
      w.windowSets("you", DOC, PAPER, paper);
      await w.settle();
    }
    const pending = w.records.heldSettings(DOC);
    expect(pending.map((s) => s.value)).toEqual([
      '"letter"',
      '"letter"',
      '"a4"',
      '"letter"',
    ]);
    expect(pending[0]!.clientSeq).toBe(pending.at(-1)!.clientSeq);
    expect(pending[0]!.deviceId).not.toBe(pending.at(-1)!.deviceId);
    await online();
    expect(w.cloudSettings(DOC)[PAPER]).toBe("letter");
    expect(w.cloud.sets.filter((s) => s.docId === DOC)).toHaveLength(4);
  } finally {
    await close();
  }
});

test("a receipt lost before sign-in cannot roll back a newer setting afterwards", async () => {
  const w = nodeWorld();
  try {
    const token = await w.chooses("you");
    const h = await w.open("you", DOC, true);
    w.windowTypes("you", DOC, FIRST);
    await w.settle();
    w.windowLosesAcks("you", true);
    w.windowSets("you", DOC, PAPER, "letter");
    await w.settle();
    expect(h.status.get().saved).toBe(false);
    expect(
      (await w.request("POST", "/api/local/sign-in-to-sync", { token })).status,
    ).toBe(200);
    await w.settle();
    expect(w.cloudSettings(DOC)[PAPER]).toBe("letter");
    const other = await w.browserHandle("you", DOC);
    other.setSetting(PAPER, "a4");
    await w.settle();
    expect(w.cloudSettings(DOC)[PAPER]).toBe("a4");
    w.windowLosesAcks("you", false);
    await w.restartNode();
    expect(w.cloud.sets.filter((s) => s.docId === DOC)).toHaveLength(1);
    expect(w.cloudSettings(DOC)[PAPER]).toBe("a4");
  } finally {
    await w.drive(w.core.close());
    await w.cloud.service.shutdown();
  }
});

for (const restart of [false, true])
  test(
    "a refusal names the exact held request even for a repeated key, restart " +
      restart,
    async () => {
      const { w, token, online, close } = await afterStart();
      try {
        w.windowSets("you", DOC, PAPER, "letter");
        await w.settle();
        w.windowSets("you", DOC, PAPER, "a5");
        await w.settle();
        const requests = w.records.heldSettings(DOC);
        expect(requests.map((s) => s.value)).toEqual(['"letter"', '"a5"']);
        if (restart) {
          w.cloud.api.down(false);
          expect(
            (await w.request("POST", "/api/local/sign-in-to-sync", { token }))
              .status,
          ).toBe(200);
          await w.settle();
          expect(w.records.docState(DOC)?.state).toBe("synced");
          expect(w.cloud.sets.filter((s) => s.docId === DOC)).toEqual([]);
          await w.restartNode();
        }
        await online();
        expect(w.cloudSettings(DOC)[PAPER]).toBe("letter");
        expect(w.windowSettingRefusals("you", DOC)).toEqual([
          {
            clientSeq: requests[1]!.clientSeq,
            message: "bad_value",
            journalId: "0193b1f4-2c1e-7a00-8000-000000000001",
          },
        ]);
      } finally {
        await close();
      }
    },
  );

test("an interrupted hand-off cannot overwrite a different pending journal position", async () => {
  const { w, saved, online, close } = await afterStart();
  try {
    w.windowSets("you", DOC, PAPER, "letter");
    await w.settle();
    const end = w.records.finishHandoff;
    w.records.finishHandoff = () => {
      throw new Error("interrupted after copying the request");
    };
    await online();
    w.records.finishHandoff = end;
    expect(w.records.handoff(DOC)).toEqual(saved);
    const journal = w.upstreamStores.store("you");
    const earlier = {
      kind: "set" as const,
      localSeq: 1,
      key: "script.paper",
      value: '"a4"',
      acked: false,
    };
    await journal.append(DOC, earlier);
    await w.restartNode();
    expect((await journal.load(DOC))?.entries).toEqual([earlier]);
    expect(w.records.heldSettings(DOC).map((s) => s.value)).toEqual([
      '"letter"',
    ]);
    expect(w.records.handoff(DOC)).toEqual(saved);
    expect(w.records.docState(DOC)?.state).toBe("handing_off");
    expect(w.cloud.sets.filter((s) => s.docId === DOC)).toEqual([]);
  } finally {
    await close();
  }
});

test("a late refusal from the previous window cannot reject a new setting with the same sequence", async () => {
  const { w, online, close } = await afterStart();
  try {
    w.windowSets("you", DOC, PAPER, "a5");
    await w.settle();
    const old = w.records.heldSettings(DOC)[0]!;
    await w.closeWindow("you");
    await w.restartNode();
    const fresh = await w.open("you", DOC);
    const errors: string[] = [];
    fresh.on((event) => {
      if (event.type === "setting_refused") errors.push(event.message);
    });
    for (const value of ["letter", "a4"]) {
      w.windowSets("you", DOC, PAPER, value);
      await w.settle();
    }
    w.windowLosesAcks("you", true);
    w.windowSets("you", DOC, PAPER, "letter");
    await w.settle();
    const last = w.records.heldSettings(DOC).at(-1)!;
    expect(last.clientSeq).toBe(old.clientSeq);
    expect(last.deviceId).not.toBe(old.deviceId);
    expect(fresh.status.get().saved).toBe(false);
    await online();
    expect(w.cloudSettings(DOC)[PAPER]).toBe("letter");
    expect(errors).toEqual([]);
    w.windowLosesAcks("you", false);
    w.windowReconnects("you");
    await w.settle();
    expect(fresh.status.get()).toMatchObject({
      saved: true,
      synced: true,
      waiting: 0,
    });
    expect(fresh.settings.get()[PAPER]).toBe("letter");
    expect(w.cloud.sets.filter((s) => s.docId === DOC)).toHaveLength(4);
  } finally {
    await close();
  }
});
