import { expect, test } from "bun:test";
import { WRITER_PLACEMENTS, seedDocId } from "@manent/sync-protocol";
import { NEWS_DAY_ROWS } from "../src/content/medium/rundowns/news-rows.ts";
import {
  DEMO_PEOPLE,
  DEMO_SHOWCASE_CHAPTERS,
  DEMO_USER_IDS,
  DEMO_WORKSPACES,
  SEED_DOCS,
  SEED_PROJECTS,
  SHOWCASE_ACTS,
  TOUR,
  TOUR_PREPARATIONS,
  TOUR_TRACKS,
  createTeardownStack,
  docPath,
  findShowcaseChapter,
  runShowcaseChapter,
  scaleDuration,
  seedDoc,
  seedProject,
  typingStepDelays,
} from "../src/index.ts";
import type {
  SeedWorkspaceId,
  ShowcaseAction,
  ShowcaseChapter,
  ShowcaseRunnerPorts,
  ShowcaseSpeed,
} from "../src/index.ts";

const BANNED_VISIBLE_WORDS = /\b(generation|rebuild|conflict|error|failed)\b/i;
const VALID_WRITER_COUNTS = new Set([0, 1, 5, 20]);
const VALID_DEMO_PALETTES = new Set([
  "studio",
  "clothbound",
  "nightfreq",
  "seaandink",
]);

const CANONICAL_CHAPTERS = [
  {
    id: "showcase-true-pages",
    act: "craft",
    lens: "screenplay",
    userId: "sam",
    open: docPath("small/every-key-but-one/script"),
    prepare: "ekbo-screenplay",
  },
  {
    id: "showcase-organise-studio",
    act: "craft",
    lens: "library",
    userId: "dana",
    open: "/",
    prepare: null,
  },
  {
    id: "showcase-writers-room",
    act: "craft",
    lens: "writers_room",
    userId: "dana",
    open: docPath("medium/harbour-lights/205"),
    prepare: null,
  },
  {
    id: "showcase-series-board",
    act: "craft",
    lens: "board",
    userId: "dana",
    open: `/p/${seedProject("medium/harbour-lights").projectId}/board`,
    prepare: null,
  },
  {
    id: "showcase-locked-pages",
    act: "craft",
    lens: "production",
    userId: "priya",
    open: docPath("medium/the-long-night/script"),
    prepare: null,
  },
  {
    id: "showcase-history-diffs",
    act: "craft",
    lens: "history",
    userId: "dana",
    open: `/s/${seedDoc("medium/the-long-night/script").docId}/history`,
    prepare: null,
  },
  {
    id: "showcase-book-studio",
    act: "formats",
    lens: "book",
    userId: "dana",
    open: docPath("medium/the-salt-almanac/manuscript"),
    prepare: null,
  },
  {
    id: "showcase-broadcast-prompter",
    act: "formats",
    lens: "broadcast",
    userId: "ana",
    open: docPath("medium/lannick-one-news/rundowns/day"),
    prepare: "showcase-news-ready",
  },
  {
    id: "showcase-game-ink",
    act: "formats",
    lens: "game",
    userId: "sam",
    open: docPath("medium/game-samples/twelve-on-foot-1"),
    prepare: null,
  },
  {
    id: "showcase-offline-scale",
    act: "scale",
    lens: "resilience",
    userId: "dana",
    open: docPath("heavy/h33/manuscript"),
    prepare: null,
  },
  {
    id: "showcase-commands-themes",
    act: "scale",
    lens: "studio",
    userId: "dana",
    open: docPath("medium/harbour-lights/205"),
    prepare: null,
  },
] as const;

function workspaceForPath(path: string): SeedWorkspaceId | null {
  if (path === "/") return null;
  const scriptMatch = /^\/s\/([^/]+)/.exec(path);
  if (scriptMatch !== null) {
    const doc = SEED_DOCS.find((d) => d.docId === scriptMatch[1]);
    return doc === undefined ? null : seedProject(doc.projectKey).workspaceId;
  }
  const projectMatch = /^\/p\/([^/]+)/.exec(path);
  if (projectMatch !== null) {
    const project = SEED_PROJECTS.find((p) => p.projectId === projectMatch[1]);
    return project?.workspaceId ?? null;
  }
  return null;
}

function createFakePorts(options: {
  epochRef: { current: number };
  speedRef?: { current: ShowcaseSpeed };
  reducedMotion?: boolean;
  guards?: Set<string>;
  log: string[];
  onStep?: (op: string) => void;
}): ShowcaseRunnerPorts {
  const { epochRef, log, onStep } = options;
  const speedRef = options.speedRef ?? { current: 1 };
  const guards = options.guards ?? new Set<string>();
  return {
    isCurrentEpoch: (epoch) => epoch === epochRef.current,
    getSpeed: () => speedRef.current,
    isReducedMotion: () => options.reducedMotion ?? false,
    async sleep(ms, signal) {
      log.push(`sleep:${ms}`);
      onStep?.("sleep");
      await Promise.resolve();
      if (signal.aborted) return;
    },
    onCaption(captionKey, actionIndex) {
      log.push(`caption:${captionKey}@${actionIndex}`);
    },
    hasGuard: (id) => guards.has(id),
    markGuard: (id) => {
      guards.add(id);
      log.push(`markGuard:${id}`);
    },
    onAction(index, action) {
      log.push(`done:${index}:${action.op}`);
    },
    async moveTo(target, durationMs) {
      log.push(`moveTo:${target.kind}:${durationMs}`);
      onStep?.("moveTo");
      return true;
    },
    async click(target, settleMs) {
      log.push(`click:${target.kind}:${settleMs}`);
      onStep?.("click");
      return true;
    },
    async toggle(target, want) {
      log.push(`toggle:${target.kind}:${want}`);
      onStep?.("toggle");
      return true;
    },
    async type(action) {
      log.push(`type:${action.target.kind}:${action.cadence}:${action.text}`);
      onStep?.("type");
      return true;
    },
    async pressKey(key) {
      log.push(`pressKey:${key}`);
      onStep?.("pressKey");
      return true;
    },
    async select(target) {
      log.push(`select:${target.substring}`);
      onStep?.("select");
      return true;
    },
    async runCommand(id) {
      log.push(`runCommand:${id}`);
      onStep?.("runCommand");
      return true;
    },
    async navigate(path, opts) {
      log.push(`navigate:${path}:beside=${opts.teardownBeside}`);
      onStep?.("navigate");
      return true;
    },
    async writers(count, placement) {
      log.push(`writers:${count}:${placement}`);
      onStep?.("writers");
      return true;
    },
    async moveProjectToFolder(params) {
      log.push(
        `moveProjectToFolder:${params.workspaceId}:${params.projectKey}:${params.folderId ?? "root"}`,
      );
      onStep?.("moveProjectToFolder");
      return true;
    },
    async setConfig(patch) {
      log.push(`setConfig:${JSON.stringify(patch)}`);
      onStep?.("setConfig");
      return true;
    },
    async waitUntil(target, timeoutMs) {
      log.push(`waitUntil:${target.kind}:${timeoutMs}`);
      onStep?.("waitUntil");
      return true;
    },
  };
}

test("DEMO_SHOWCASE_CHAPTERS matches the canonical 11-chapter spine and stays JSON-serialisable", () => {
  expect(SHOWCASE_ACTS).toEqual(["craft", "formats", "scale"]);
  expect(DEMO_SHOWCASE_CHAPTERS.length).toBe(11);
  expect(TOUR.scenarios.length).toBe(93);
  expect(TOUR_TRACKS.length).toBe(7);

  const prepIds = new Set(TOUR_PREPARATIONS.map((p) => p.id));
  const paletteIds = VALID_DEMO_PALETTES;
  const workspacesById = new Map(DEMO_WORKSPACES.map((w) => [w.id, w]));

  for (const [i, expected] of CANONICAL_CHAPTERS.entries()) {
    const chapter = DEMO_SHOWCASE_CHAPTERS[i]!;
    expect(chapter.index).toBe(i);
    expect(chapter.id).toBe(expected.id);
    expect(chapter.act).toBe(expected.act);
    expect(chapter.lens).toBe(expected.lens);
    expect(chapter.titleKey).toBe(expected.id);
    expect(chapter.initialCaptionKey).toBe(`${expected.id}:intro`);
    expect(chapter.entry).toEqual({
      userId: expected.userId,
      open: expected.open,
      prepare: expected.prepare,
    });
    expect(findShowcaseChapter(expected.id)).toBe(chapter);
    expect(DEMO_USER_IDS).toContain(chapter.entry.userId);
    expect(DEMO_PEOPLE.some((p) => p.userId === chapter.entry.userId)).toBe(
      true,
    );
    if (chapter.entry.prepare !== null) {
      expect(prepIds.has(chapter.entry.prepare)).toBe(true);
    }

    const wsId = workspaceForPath(chapter.entry.open);
    if (wsId !== null) {
      expect(workspacesById.get(wsId)!.memberUserIds).toContain(
        chapter.entry.userId,
      );
    }
    if (chapter.fallbackEntry !== undefined) {
      expect(DEMO_USER_IDS).toContain(chapter.fallbackEntry.userId);
      const fbWs = workspaceForPath(chapter.fallbackEntry.open);
      expect(fbWs).not.toBeNull();
      expect(workspacesById.get(fbWs!)!.memberUserIds).toContain(
        chapter.fallbackEntry.userId,
      );
    }

    expect(chapter.actions.length).toBeGreaterThanOrEqual(4);
    for (const action of chapter.actions) {
      if (action.op === "writers") {
        expect(VALID_WRITER_COUNTS.has(action.count)).toBe(true);
        expect(WRITER_PLACEMENTS).toContain(action.placement);
      }
      if (action.op === "setConfig" && action.patch.palette !== undefined) {
        expect(paletteIds.has(action.patch.palette)).toBe(true);
      }
      if (action.op === "type") {
        expect(action.text).not.toMatch(BANNED_VISIBLE_WORDS);
        if (action.fallbackText !== undefined) {
          expect(action.fallbackText).not.toMatch(BANNED_VISIBLE_WORDS);
        }
        if (action.typo !== undefined) {
          expect(action.typo.at).toBeGreaterThanOrEqual(0);
          expect(action.typo.at + action.typo.wrong.length).toBeLessThanOrEqual(
            action.text.length,
          );
        }
      }
      if (action.op === "moveProjectToFolder") {
        expect(seedProject(action.projectKey).workspaceId).toBe(
          action.workspaceId,
        );
      }
      if (action.op === "checkpoint") {
        expect(action.captionKey).not.toMatch(BANNED_VISIBLE_WORDS);
      }
    }
  }

  // Chapter 02 move/undo invariants and Chapter 10 fallback entry
  const ch02 = findShowcaseChapter("showcase-organise-studio")!;
  const moves = ch02.actions.filter((a) => a.op === "moveProjectToFolder");
  expect(moves.length).toBe(2);
  expect(moves[0]!.folderId).toBe(seedDocId("folder:medium/scripted/features"));
  expect(moves[1]!.folderId).toBeNull();

  const ch10 = findShowcaseChapter("showcase-offline-scale")!;
  expect(ch10.fallbackEntry).toEqual({
    userId: "sam",
    open: docPath("small/jumpox/manuscript"),
    prepare: null,
  });

  // Chapter 01 targets Scene 14 LILY explicitly and aligns typo cleanly with "stop"
  const ch01 = findShowcaseChapter("showcase-true-pages")!;
  const typoAction = ch01.actions.find(
    (a): a is Extract<ShowcaseAction, { op: "type" }> =>
      a.op === "type" && a.typo !== undefined,
  );
  expect(typoAction).toBeDefined();
  expect(typoAction!.target).toEqual({
    kind: "editorBlock",
    match: { blockType: "character", includes: "LILY", sceneNumber: 14 },
    edge: "end",
  });
  expect(
    typoAction!.text.slice(
      typoAction!.typo!.at,
      typoAction!.typo!.at + typoAction!.typo!.wrong.length,
    ),
  ).toBe("stop");

  // Chapter 05 inserts and targets MRS. ADEYEMI (CONT'D) so it never hits the existing line-217 cue
  const ch05 = findShowcaseChapter("showcase-locked-pages")!;
  const ch05CharInsert = ch05.actions.find(
    (a): a is Extract<ShowcaseAction, { op: "type" }> =>
      a.op === "type" && a.newBlock === "character",
  );
  const ch05DialogueInsert = ch05.actions.find(
    (a): a is Extract<ShowcaseAction, { op: "type" }> =>
      a.op === "type" && a.newBlock === "dialogue",
  );
  expect(ch05CharInsert?.text).toBe("MRS. ADEYEMI (CONT'D)");
  expect(ch05DialogueInsert?.target).toEqual({
    kind: "editorBlock",
    match: { blockType: "character", includes: "MRS. ADEYEMI (CONT'D)" },
    edge: "end",
  });

  // Chapter 08 uses news rundown column "story" (never "segment") and rowMatch substrings present in NEWS_DAY_ROWS
  const ch08 = findShowcaseChapter("showcase-broadcast-prompter")!;
  const newsStories = NEWS_DAY_ROWS.flatMap((row) =>
    row.kind === "header" ? [] : [row.story],
  );
  const ch08RundownTargets = ch08.actions.flatMap((action) =>
    "target" in action && action.target?.kind === "rundownCell"
      ? [action.target]
      : [],
  );
  expect(ch08RundownTargets.length).toBeGreaterThanOrEqual(4);
  expect(ch08RundownTargets.some((t) => t.col === "segment")).toBe(false);
  expect(ch08RundownTargets.some((t) => t.col === "story")).toBe(true);
  for (const target of ch08RundownTargets) {
    expect(newsStories.some((story) => story.includes(target.rowMatch))).toBe(
      true,
    );
  }

  expect(findShowcaseChapter("unknown-chapter")).toBeNull();
  expect(JSON.parse(JSON.stringify(DEMO_SHOWCASE_CHAPTERS))).toEqual(
    DEMO_SHOWCASE_CHAPTERS,
  );
});

test("runShowcaseChapter executes primitives linearly, scales speed, and resolves fallback fields", async () => {
  const chapter: ShowcaseChapter = {
    id: "showcase-test",
    index: 0,
    act: "scale",
    lens: "resilience",
    titleKey: "showcase-test",
    initialCaptionKey: "showcase-test:intro",
    entry: { userId: "dana", open: "/", prepare: null },
    actions: [
      { op: "moveTo", target: { kind: "tour", id: "page" }, durationMs: 600 },
      {
        op: "setConfig",
        patch: { scrollToPage: 1400, fallbackScrollToPage: 210 },
      },
      { op: "checkpoint", captionKey: "test.mid" },
      {
        op: "type",
        target: { kind: "demoTarget", id: "library-search" },
        text: "Primary text",
        fallbackText: "Fallback text",
        cadence: "fast",
      },
      { op: "wait", ms: 900 },
      {
        op: "wait",
        until: { kind: "tour", id: "demo:timings" },
        timeoutMs: 3000,
      },
      {
        op: "moveProjectToFolder",
        workspaceId: "medium",
        projectKey: "medium/the-lamp-room",
        folderId: seedDocId("folder:medium/scripted/features"),
        fromTarget: { kind: "demoTarget", id: "library-project-lamp-room" },
        toTarget: { kind: "demoTarget", id: "library-folder-features" },
      },
    ],
  };

  const log: string[] = [];
  const epochRef = { current: 1 };
  const speedRef: { current: ShowcaseSpeed } = { current: 1.5 };
  const ports = createFakePorts({ epochRef, speedRef, log });
  const controller = new AbortController();

  const handle = runShowcaseChapter(chapter, ports, {
    epoch: 1,
    signal: controller.signal,
    useFallback: true,
  });
  const result = await handle.done;

  expect(result).toEqual({
    status: "completed",
    lastActionIndex: 6,
    lastCaptionKey: "test.mid",
  });
  expect(log).toEqual([
    "caption:showcase-test:intro@-1",
    "moveTo:tour:400",
    "done:0:moveTo",
    'setConfig:{"scrollToPage":210}',
    "done:1:setConfig",
    "caption:test.mid@2",
    "done:2:checkpoint",
    "type:demoTarget:fast:Fallback text",
    "done:3:type",
    "sleep:600",
    "done:4:wait",
    "waitUntil:tour:3000",
    "done:5:wait",
    `moveProjectToFolder:medium:medium/the-lamp-room:${seedDocId("folder:medium/scripted/features")}`,
    "done:6:moveProjectToFolder",
  ]);
});

test("runShowcaseChapter honours rapid 10x epoch cancellation and AbortSignal without leaking actions", async () => {
  const chapter = findShowcaseChapter("showcase-organise-studio")!;
  const epochRef = { current: 0 };
  const completed: number[] = [];

  const runs = Array.from({ length: 10 }, (_, idx) => {
    const epoch = idx + 1;
    epochRef.current = epoch;
    const controller = new AbortController();
    const log: string[] = [];
    const ports = createFakePorts({
      epochRef,
      log,
      onStep: () => {
        if (epoch < 10) {
          epochRef.current = 10;
          controller.abort("switch");
        }
      },
    });
    return {
      epoch,
      log,
      handle: runShowcaseChapter(chapter, ports, {
        epoch,
        signal: controller.signal,
      }),
    };
  });

  const results = await Promise.all(
    runs.map(async (r) => {
      const res = await r.handle.done;
      if (res.status === "completed") completed.push(r.epoch);
      return { epoch: r.epoch, status: res.status };
    }),
  );

  expect(completed).toEqual([10]);
  expect(results.slice(0, 9).every((r) => r.status === "aborted")).toBe(true);
  expect(results[9]).toEqual({ epoch: 10, status: "completed" });
});

test("createTeardownStack runs hooks strictly in LIFO order, idempotently, even if one throws", async () => {
  const order: string[] = [];
  const stack = createTeardownStack();
  stack.register(() => {
    order.push("first");
  });
  stack.register(() => {
    order.push("second-throws");
    throw new RangeError("teardown step problem");
  });
  stack.register(async () => {
    await Promise.resolve();
    order.push("third");
  });

  await stack.runAll();
  await stack.runAll();

  expect(order).toEqual(["third", "second-throws", "first"]);
});

test("idempotentGuard skips guarded block on replay and never marks on mid-block abort", async () => {
  const chapter: ShowcaseChapter = {
    id: "showcase-guard-test",
    index: 0,
    act: "craft",
    lens: "writers_room",
    titleKey: "showcase-guard-test",
    initialCaptionKey: "showcase-guard-test:intro",
    entry: { userId: "dana", open: "/", prepare: null },
    actions: [
      {
        op: "click",
        target: { kind: "demoTarget", id: "comment-reply-input" },
        idempotentGuard: "ch03-reply",
      },
      {
        op: "type",
        target: { kind: "demoTarget", id: "comment-reply-input" },
        text: "Keep him in the wheelhouse.",
        cadence: "fast",
        idempotentGuard: "ch03-reply",
      },
      {
        op: "click",
        target: { kind: "demoTarget", id: "comment-submit" },
        idempotentGuard: "ch03-reply",
      },
      { op: "click", target: { kind: "demoTarget", id: "comment-resolve" } },
    ],
  };

  const guards = new Set<string>();

  // First run aborts mid-block right after click(comment-reply-input) -> guard must NOT be marked
  const abortLog: string[] = [];
  const abortController = new AbortController();
  const abortRun = runShowcaseChapter(
    chapter,
    createFakePorts({
      epochRef: { current: 1 },
      guards,
      log: abortLog,
      onStep: (op) => {
        if (op === "click") abortController.abort("takeover");
      },
    }),
    { epoch: 1, signal: abortController.signal },
  );
  expect((await abortRun.done).status).toBe("aborted");
  expect(guards.has("ch03-reply")).toBe(false);

  // Full run executes guarded actions and marks guard once after final contiguous guarded step
  const firstLog: string[] = [];
  const firstRun = runShowcaseChapter(
    chapter,
    createFakePorts({ epochRef: { current: 2 }, guards, log: firstLog }),
    { epoch: 2, signal: new AbortController().signal },
  );
  expect((await firstRun.done).status).toBe("completed");
  expect(guards.has("ch03-reply")).toBe(true);
  expect(firstLog).toContain(
    "type:demoTarget:fast:Keep him in the wheelhouse.",
  );
  expect(firstLog).toContain("markGuard:ch03-reply");

  // Replay skips all guarded actions and still resolves the reopened thread
  const replayLog: string[] = [];
  const replayRun = runShowcaseChapter(
    chapter,
    createFakePorts({ epochRef: { current: 3 }, guards, log: replayLog }),
    { epoch: 3, signal: new AbortController().signal },
  );
  expect((await replayRun.done).status).toBe("completed");
  expect(replayLog.some((line) => line.startsWith("type:"))).toBe(false);
  expect(replayLog).toContain("click:demoTarget:0");
  expect(replayLog.filter((line) => line.startsWith("click:")).length).toBe(1);
});

test("scaleDuration and typingStepDelays are deterministic and honour reduced motion and typos", () => {
  expect(scaleDuration(600, 1, false)).toBe(600);
  expect(scaleDuration(600, 1.5, false)).toBe(400);
  expect(scaleDuration(600, 0.75, false)).toBe(800);
  expect(scaleDuration(600, 1, true)).toBe(0);

  const stepsA = typingStepDelays(
    "Wait, stop.",
    "showcase-true-pages",
    "human",
    1,
    {
      at: 6,
      wrong: "stpo",
    },
  );
  const stepsB = typingStepDelays(
    "Wait, stop.",
    "showcase-true-pages",
    "human",
    1,
    {
      at: 6,
      wrong: "stpo",
    },
  );
  expect(stepsA).toEqual(stepsB);
  const backspaces = stepsA.filter((s) => s.kind === "backspace");
  expect(backspaces.length).toBe(4);
  // Reconstructing the final typed string from steps produces the exact target text
  let built = "";
  for (const step of stepsA) {
    if (step.kind === "char") built += step.char;
    else built = built.slice(0, -1);
  }
  expect(built).toBe("Wait, stop.");
});
