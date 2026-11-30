// What the demo bar's controls do on the live server: writers, the Tour's preparations and Reorganise.
import {
  DEMO_SEED,
  DEMO_SHOWCASE_CHAPTERS,
  GENERATED_MEMBERS,
  PROFILES,
  SEED_DOCS,
  TOUR,
  docPath,
  seedDoc,
  seedProject,
} from "@manent/demo";
import type { SeedTime, WritingProfile } from "@manent/demo";
import type {
  DemoControls,
  WritersRequest,
  WritersResponse,
} from "@manent/sync-protocol";
import { indexDocId } from "@manent/sync-protocol";
import type { LiveTarget } from "../seed/driver.ts";
import { readServerScript } from "../seed/page-meter.ts";
import { markEdited } from "./last-edited.ts";
import { createPreparations } from "./prepare.ts";
import { caretScene, freeScenes, startWriter } from "./writers.ts";
import type { Scene, Writer } from "./writers.ts";

/** A group of writers stops by itself this long after it starts. */
const WRITERS_RUN_MS = 600_000;
/**
 * The blocks of their own lines a group's writers keep in the script between them, shared out evenly: under two
 * pages of text, so that a script grows by little while they type; they take every line back when they stop.
 */
const GROUP_KEEP_BLOCKS = 40;
/** How often a group's latest edit is written as the script's Last edited. */
const EDITS_EVERY_MS = 20_000;

/** Lanternfield Studios' members typing now, slowly: the document and who types in it, one scene each. */
const PRESENCE_GROUPS: readonly (readonly [string, readonly string[]])[] = [
  ["heavy/h24/406", ["Yusuf Demirel", "Niamh Corrigan"]],
  ["heavy/h25/305", ["Fenella Pryce", "Callum Rafferty", "Leilani Kahale"]],
  ["heavy/h30/segments/10", ["Hugo Marchetti", "Zainab Kamara", "Noor Haddad"]],
  ["heavy/h31/stories/16", ["Nadia Petrenko", "Joaquín Ibarra"]],
];

const PRESENCE_PROFILE = Object.freeze({ ...PROFILES.demo, keysPerSecond: 1 });

const WRITER_POOL = GENERATED_MEMBERS.filter((m) => m.writerPool);

/** The blocks each of a group of `writers` keeps. */
const shareOf = (writers: number): number =>
  Math.max(1, Math.floor(GROUP_KEEP_BLOCKS / writers));

const NONE: WritersResponse = Object.freeze({
  asked: 0,
  count: 0,
  names: [],
  endsAt: null,
  placement: null,
});

interface Running {
  docId: string;
  writers: readonly Writer[];
}

/**
 * An Add writers group: its writers, what the server answered when it started, `cancel` for the timers that stop it
 * and write its edits, and `markLast` writing its latest edit.
 */
interface Group extends Running {
  answer: WritersResponse;
  cancel(): void;
  markLast(): Promise<void>;
}

/** What the services keep while the server runs. */
interface Live {
  live: LiveTarget;
  random: () => number;
  /** Add writers' groups, by document. */
  groups: Map<string, Group>;
  presence: Running[];
}

function memberNamed(name: string): string {
  const member = GENERATED_MEMBERS.find((m) => m.name === name);
  if (member === undefined) throw new RangeError(`no member named ${name}`);
  return member.userId;
}

const HEAVY_BOOK_DOC_ID = seedDoc("heavy/h33/manuscript").docId;

const isHeavyAdopted = ({ live }: Live): boolean =>
  live.storage.directory.placeOf(indexDocId("workspace", "heavy")) !== null &&
  live.storage.directory.placeOf(HEAVY_BOOK_DOC_ID) !== null;

const runningOn = (state: Live, docId: string): Writer[] =>
  [...state.presence, ...state.groups.values()]
    .filter((r) => r.docId === docId)
    .flatMap((r) => r.writers);

/** The scenes of the document no running writer holds, in the order writers are given them. */
function scenesFor(
  state: Live,
  docId: string,
  afterBlockId: string | null,
): Scene[] {
  const held = new Set(
    runningOn(state, docId).flatMap((w) => w.scene?.firstBlockId ?? []),
  );
  const { flat } = readServerScript(state.live.storage, docId);
  return freeScenes(flat, afterBlockId, held);
}

/** The scene each of `count` more writers types in: a free scene each, or the caret's scene for all, held or not. */
function seatScenes(
  state: Live,
  { docId, afterBlockId, placement }: WritersRequest,
  count: number,
): (Scene | null)[] {
  if (placement === "own_scenes")
    return scenesFor(state, docId, afterBlockId).slice(0, count);
  const { flat } = readServerScript(state.live.storage, docId);
  const caret = caretScene(flat, afterBlockId);
  const present = new Set(flat.map((b) => b.attrs.id));
  // a running writer's scene as it was seated: the block that ends it now may be a line that writer takes back
  const held = runningOn(state, docId)
    .flatMap((w) => w.scene ?? [])
    .find(
      (s) =>
        s.firstBlockId === caret?.firstBlockId && present.has(s.lastBlockId),
    );
  const scene = held ?? caret;
  return Array.from({ length: count }, () => scene);
}

/**
 * The writers of the document's group that `request` leaves typing, in their order and at most its count: those of a
 * group seated the same way, in the same scene when they share the caret's.
 */
function keptWriters(state: Live, request: WritersRequest): Writer[] {
  const { docId, afterBlockId, placement, count } = request;
  const group = state.groups.get(docId);
  if (group === undefined || group.answer.placement !== placement) return [];
  if (placement === "caret_scene") {
    const { flat } = readServerScript(state.live.storage, docId);
    const scene = caretScene(flat, afterBlockId)?.firstBlockId;
    if (group.writers.some((w) => w.scene?.firstBlockId !== scene)) return [];
  }
  return group.writers.slice(0, count);
}

/**
 * Each seat's person typing in its scene; the n-th draws from DEMO_SEED, n and the moment they
 * start. When one cannot open, the ones that did are stopped before the failure is passed on.
 */
async function seat(
  state: Live,
  docId: string,
  seats: readonly { userId: string; scene: Scene | null }[],
  profile: WritingProfile,
  keepBlocks: () => number,
): Promise<Writer[]> {
  const startedAt = state.live.clock.now();
  const opened = await Promise.allSettled(
    seats.map(({ userId, scene }, i) =>
      startWriter(state.live, {
        docId,
        userId,
        scene,
        profile,
        seed: DEMO_SEED + i + startedAt,
        random: state.random,
        keepBlocks,
      }),
    ),
  );
  const writers = opened.flatMap((r) =>
    r.status === "fulfilled" ? [r.value] : [],
  );
  const failed = opened.find(
    (r): r is PromiseRejectedResult => r.status === "rejected",
  );
  if (failed === undefined) return writers;
  await Promise.allSettled(writers.map((w) => w.stop()));
  throw failed.reason;
}

/** Stops the document's group and its timer, but for the writers in `kept`, which stay in it typing. */
async function stopGroup(
  state: Live,
  docId: string,
  kept: readonly Writer[],
): Promise<void> {
  const group = state.groups.get(docId);
  if (group === undefined) return;
  group.cancel();
  if (kept.length === 0) state.groups.delete(docId);
  else state.groups.set(docId, { ...group, writers: kept });
  const leaving = group.writers.filter((w) => !kept.includes(w));
  // a writer has typed its last when stop() returns: only the server taking it back is waited for
  await Promise.all([...leaving.map((w) => w.stop()), group.markLast()]);
}

/**
 * Writes the latest edit of `writers` as the script's Last edited every EDITS_EVERY_MS, once it is later than the one
 * written; returns the timer's cancel and the write itself.
 */
function editMarks(
  state: Live,
  docId: string,
  writers: readonly Writer[],
): { cancel: () => void; markLast: () => Promise<void> } {
  let markedAt = -Infinity;
  const markLast = async (): Promise<void> => {
    const latest = writers
      .flatMap((w) => {
        const at = w.editedAt();
        return at === null ? [] : [{ userId: w.userId, at }];
      })
      .toSorted((a, b) => b.at - a.at)[0];
    if (latest === undefined || latest.at <= markedAt) return;
    await markEdited(state.live, docId, latest);
    markedAt = latest.at;
  };
  const { clock } = state.live;
  let cancel = clock.schedule(function tick() {
    markLast().catch(() => {
      // the next tick writes it again: an edit only ever moves Last edited later
    });
    cancel = clock.schedule(tick, EDITS_EVERY_MS);
  }, EDITS_EVERY_MS);
  return { cancel: () => cancel(), markLast };
}

/**
 * Makes the document's group `count` writers seated by its placement: the writers already typing that way go on, so
 * that their carets never leave, and the first free members of the pool join them.
 */
async function addWriters(
  state: Live,
  request: WritersRequest,
  stopLater: () => void,
): Promise<WritersResponse> {
  const { docId, count, placement } = request;
  const kept = keptWriters(state, request);
  const keptNames = state.groups.get(docId)?.answer.names ?? [];
  const endGroup = async (error: unknown): Promise<never> => {
    await stopGroup(state, docId, []);
    throw error;
  };
  await stopGroup(state, docId, kept).catch(endGroup);
  if (count === 0) return NONE;
  const busy = new Set(runningOn(state, docId).map((w) => w.userId));
  const scenes = seatScenes(state, request, count - kept.length);
  const seats = WRITER_POOL.filter((m) => !busy.has(m.userId))
    .slice(0, scenes.length)
    .map(({ userId, name }, i) => ({ userId, name, scene: scenes[i]! }));
  // asked as they type: the writers who go on keep fewer lines once others join them, and more once some leave
  const keepBlocks = (): number =>
    shareOf(state.groups.get(docId)?.writers.length ?? seats.length);
  const added = await seat(
    state,
    docId,
    seats,
    PROFILES.demo,
    keepBlocks,
  ).catch(endGroup);
  const writers = [...kept, ...added];
  const stopping = state.live.clock.schedule(stopLater, WRITERS_RUN_MS);
  const edits = editMarks(state, docId, writers);
  const cancel = (): void => {
    stopping();
    edits.cancel();
  };
  const answer = {
    asked: count,
    count: writers.length,
    names: [...keptNames.slice(0, kept.length), ...seats.map((s) => s.name)],
    endsAt: state.live.clock.now() + WRITERS_RUN_MS,
    placement,
  };
  state.groups.set(docId, {
    docId,
    writers,
    answer,
    cancel,
    markLast: edits.markLast,
  });
  return answer;
}

/** Lanternfield Studios' co-editing groups, on each of their documents that is placed. */
async function startPresenceGroups(
  state: Live,
  isClosed: () => boolean,
): Promise<void> {
  for (const [key, names] of PRESENCE_GROUPS) {
    if (isClosed()) return;
    const { docId } = seedDoc(key);
    if (state.live.storage.directory.placeOf(docId) === null) continue;
    const scenes = scenesFor(state, docId, null);
    const seats = names.map((name, i) => ({
      userId: memberNamed(name),
      scene: scenes[i] ?? null,
    }));
    const writers = await seat(state, docId, seats, PRESENCE_PROFILE, () =>
      shareOf(seats.length),
    );
    state.presence.push({ docId, writers });
  }
}

/** Whether the scenario opens a document of Lanternfield Studios before it is adopted. */
function isSeeding(state: Live, open: string): boolean {
  const doc = SEED_DOCS.find((d) => docPath(d.key) === open);
  if (doc === undefined) return false;
  const heavy = seedProject(doc.projectKey).workspaceId === "heavy";
  return (
    heavy &&
    (!isHeavyAdopted(state) ||
      state.live.storage.directory.placeOf(doc.docId) === null)
  );
}

/**
 * The demo bar's controls over the live server. `startPresence` starts Lanternfield Studios'
 * co-editing groups once it is adopted (before that it does nothing); `close` stops every group.
 */
export function createDemoServices(options: {
  live: LiveTarget;
  time: () => SeedTime;
  random: () => number;
}): DemoControls & { startPresence(): Promise<void>; close(): Promise<void> } {
  const { live, random } = options;
  const state: Live = { live, random, groups: new Map(), presence: [] };
  const prepare = createPreparations({ live, random });
  let presenceStarted = false;
  let closed = false;
  // one change of writers at a time, so two quick choices never start two groups on one script
  let queue: Promise<unknown> = Promise.resolve();
  const serial = <T>(fn: () => Promise<T>): Promise<T> => {
    const run = queue.then(fn);
    // the caller hears the failure through `run`; the queue only waits for it
    queue = run.catch(() => {});
    return run;
  };
  return {
    writers: (_userId, request) =>
      serial(async () => {
        if (closed) return NONE;
        return addWriters(state, request, () => {
          // a group whose writers cannot all stop has nothing more to stop
          serial(() => stopGroup(state, request.docId, [])).catch(() => {});
        });
      }),
    runningWriters: async (_userId, docId) =>
      state.groups.get(docId)?.answer ?? NONE,
    async prepare(_userId, { scenarioId }) {
      const scenario = TOUR.scenarios.find((s) => s.id === scenarioId);
      if (scenario !== undefined) {
        if (isSeeding(state, scenario.setup.open))
          return { ok: false, reason: "seeding" };
        return prepare(scenario.setup.prepare, options.time());
      }
      const chapter = DEMO_SHOWCASE_CHAPTERS.find((c) => c.id === scenarioId);
      if (chapter === undefined) return { ok: false, reason: "unknown" };
      if (isSeeding(state, chapter.entry.open))
        return { ok: false, reason: "seeding" };
      return prepare(chapter.entry.prepare, options.time());
    },
    async rebuild(_userId, docId) {
      live.sync.requestRebuild(docId);
    },
    startPresence: () =>
      serial(async () => {
        if (closed || presenceStarted || !isHeavyAdopted(state)) return;
        presenceStarted = true;
        try {
          await startPresenceGroups(state, () => closed);
        } catch (error) {
          presenceStarted = false;
          throw error;
        }
      }),
    close() {
      closed = true;
      return serial(async () => {
        const groups = [...state.groups.keys()].map((docId) =>
          stopGroup(state, docId, []),
        );
        const writers = state.presence.splice(0).flatMap((r) => r.writers);
        await Promise.all([...groups, ...writers.map((w) => w.stop())]);
      });
    },
  };
}
