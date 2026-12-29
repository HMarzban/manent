// Exercise two installed stable versions against one disposable profile.
// Only the synthetic expected documents cross the installer steps outside the profile.
import { strict as assert } from "node:assert";
import { cp, mkdir, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { scriptBody } from "@manent/crdt";
import type { NodeFile } from "@manent/local-node";
import { blocksIn } from "@manent/revisions";
import type { BlockJSON } from "@manent/schema";
import { contentAt } from "@manent/server-core";
import { openSqliteStorage } from "@manent/storage";
import type { DocHandle } from "@manent/sync-client";
import { REPOSITORY, updateBaseUrl } from "./desktop/build.ts";
import { installedVersion } from "./desktop/smoke.ts";
import {
  firstFrame,
  installOf,
  isRunning,
  launch,
  quit,
  stopCloud,
  waitFor,
} from "./desktop/installed-app.ts";
import {
  openClient,
  pageVersion,
  syncSamsScripts,
  typeLine,
  until,
} from "./desktop/node-client.ts";

type Draft = { id: string; project: string; blocks: BlockJSON[] };
type Sample = { original: BlockJSON[]; edited: Draft; offline: Draft };

export function checkBlocks(actual: BlockJSON[], expected: BlockJSON[]): void {
  assert.ok(expected.length > 0, "empty fixture");
  assert.deepStrictEqual(
    actual,
    expected,
    "script content, order or block identity changed",
  );
}

function snapshot(handle: DocHandle, lines: string[]): BlockJSON[] {
  const blocks = blocksIn(scriptBody(handle.doc()).materialize());
  assert.deepStrictEqual(
    blocks.map((b) => b.content?.map((part) => part.text).join("")),
    lines,
  );
  return blocks;
}

type State = "pending" | "synced" | "reopened";
async function settled(handle: DocHandle, state: State): Promise<void> {
  // A window can have no work left for its node while the node has not
  // yet transferred the draft to the server.
  const matched = await until(
    handle,
    (s) => {
      const relay = handle.upstream.get();
      if (
        !s.saved ||
        !s.nodeReady ||
        s.recovered ||
        s.side.length ||
        !relay ||
        relay.handoffRefused
      )
        return false;
      if (state === "pending")
        return !s.synced && (relay.waiting > 0 || relay.neverSynced);
      return (
        s.waiting === 0 &&
        !relay.neverSynced &&
        (state === "reopened" || s.synced)
      );
    },
    60_000,
  );
  if (!matched) {
    console.error("Unexpected sync status", handle.status.get());
    throw new Error("did not reach " + state);
  }
}

// The window can draw before a fresh installation has finished seeding.
async function connection(node: NodeFile, online: boolean): Promise<void> {
  await waitFor(
    online ? "embedded server" : "offline node",
    120_000,
    async () => {
      const response = await fetch(node.nodeUrl + "/api/local/status?probe=1", {
        headers: { "X-Manent-Launch": node.launchToken },
      });
      assert.ok(response.ok, "node status unavailable");
      return (await response.json()).online === online ? true : null;
    },
  );
  console.log("Connection confirmed", online ? "online" : "offline");
}

async function prepare(app: string, node: NodeFile): Promise<Sample> {
  const client = await openClient(node);
  try {
    const create = (id: string) =>
      client.create({
        kind: "script",
        home: "project:" + id,
        workspaceId: null,
      });
    const project = crypto.randomUUID();
    const script = await create(project);
    const untouched = "The station clock keeps ticking.";
    typeLine(script, untouched);
    typeLine(script, "Five minutes.");
    assert.ok(await syncSamsScripts(node), "initial sign-in");
    await settled(script, "synced");
    const original = snapshot(script, ["Five minutes.", untouched]);
    const first = original[0]?.attrs?.id;
    assert.ok(first);
    stopCloud(installOf(app));
    await connection(node, false);
    scriptBody(script.doc()).write((writer) => {
      assert.ok(writer.deleteText(first, 0, 4));
      assert.ok(writer.insertText(first, 0, "Two"));
    });
    typeLine(script, "باران می‌بارد.");
    const second = crypto.randomUUID();
    const draft = await create(second);
    typeLine(draft, "A note written without a connection.");
    typeLine(draft, "پیش‌نویس آفلاین");
    await settled(script, "pending");
    await settled(draft, "pending");
    assert.ok((script.upstream.get()?.waiting ?? 0) > 0);
    assert.equal(draft.upstream.get()?.neverSynced, true);
    const edited = snapshot(script, [
      "باران می‌بارد.",
      "Two minutes.",
      untouched,
    ]);
    assert.equal(edited[1]?.attrs?.id, first);
    const offline = snapshot(draft, [
      "پیش‌نویس آفلاین",
      "A note written without a connection.",
    ]);
    console.log("Saved offline", {
      editedWaiting: script.status.get().waiting,
      draftWaiting: draft.status.get().waiting,
      newDraftNeverSynced: draft.upstream.get()?.neverSynced,
    });
    return {
      original,
      edited: { id: script.docId, project, blocks: edited },
      offline: { id: draft.docId, project: second, blocks: offline },
    };
  } finally {
    await client.close();
  }
}

// Every check opens a new client with an empty memory store.
async function readBack(
  node: NodeFile,
  sample: Sample,
  state: State,
): Promise<void> {
  const client = await openClient(node);
  try {
    for (const expected of [sample.edited, sample.offline]) {
      const handle = await client.open(expected.id);
      await settled(handle, state);
      checkBlocks(
        blocksIn(scriptBody(handle.doc()).materialize()),
        expected.blocks,
      );
    }
  } finally {
    await client.close();
  }
}

const seed = async (folder: string): Promise<unknown> =>
  (await Bun.file(join(folder, "seed.json")).json()).seedId;

// Only open a copy after shutdown. Even an older store's migrations must not
// run on the installation being exercised.
async function checkServer(
  root: string,
  sample: Sample,
  online: boolean,
): Promise<void> {
  const dir = join(root, online ? "server-after" : "server-before");
  await cp(join(root, "profile", "cloud", "data"), dir, {
    recursive: true,
    errorOnExist: true,
    force: false,
  });
  const identity = await seed(dir);
  assert.ok(
    typeof identity === "string" && identity.trim().length > 0,
    "server has no identity",
  );
  if (online)
    assert.ok(
      identity === (await seed(join(root, "server-before"))),
      "server identity changed",
    );
  const storage = openSqliteStorage({ dir, now: Date.now });
  try {
    for (const draft of [sample.edited, sample.offline]) {
      const place = storage.directory.placeOf(draft.id);
      if (!online && draft === sample.offline) {
        assert.equal(place, null, "new draft already on the server");
        continue;
      }
      assert.ok(place, "missing script on server");
      assert.equal(place.kind, "script");
      assert.equal(storage.directory.roleOf(draft.id, "sam")?.role, "owner");
      assert.deepEqual(place.home, { kind: "project", id: draft.project });
      const file = storage.open(place.home);
      const row = file.log.get(draft.id);
      assert.ok(row);
      const saved = contentAt(file, draft.id, {
        generation: row.generation,
        seq: row.headSeq,
      });
      assert.ok(saved, "server log has a gap");
      checkBlocks(saved.blocks, online ? draft.blocks : sample.original);
    }
  } finally {
    storage.close();
  }
}

type Build = {
  identifier: string;
  channel: string;
  version: string;
  hash: string;
};

export function checkBuild(actual: Build, target: Build): void {
  for (const key of ["identifier", "channel", "version", "hash"] as const)
    assert.equal(actual[key], target[key], "unexpected build " + key);
}

async function publicTarget(root: string): Promise<Build | null> {
  if (!["published", "automatic"].includes(process.env.REHEARSAL ?? ""))
    return null;
  const target: Build = await Bun.file(join(root, "feed.json")).json();
  assert.equal(target.identifier, "app.manent.desktop");
  assert.equal(target.channel, "stable");
  assert.equal(target.version, process.env.CANDIDATE);
  assert.ok(target.hash);
  console.log("Stable feed", target.version, target.hash);
  return target;
}

// Observe the app's own download. Never ask it to check or supply a bundle.
async function staged(root: string, target: Build): Promise<void> {
  const channel =
    process.platform === "darwin"
      ? join(
          homedir(),
          "Library",
          "Application Support",
          target.identifier,
          target.channel,
        )
      : dirname(root);
  const file = Bun.file(
    join(channel, "self-extraction", ".electrobun-prepared-update.json"),
  );
  await waitFor("the automatic download", 300_000, async () =>
    (await file.exists()) ? true : null,
  );
  checkBuild(await file.json(), target);
  console.log("Staged automatically", target.version, target.hash);
}

async function run(phase: string, app: string, root: string, version: string) {
  const profile = join(root, "profile");
  const expected = join(root, "expected.json");
  const install = installOf(app);
  const target = await publicTarget(root);
  const automatic = process.env.REHEARSAL === "automatic";
  let swapping = automatic && phase === "after";
  assert.ok(!isRunning(install), "app still running");
  const offline = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    fetch: () => new Response("", { status: 503 }),
  });
  async function session<T>(
    connected: boolean,
    fn: (node: NodeFile) => Promise<T>,
  ): Promise<T> {
    let { spawnedAt, exited } = launch(
      app,
      profile,
      connected ? undefined : offline.url.origin,
    );
    try {
      if (swapping) {
        swapping = false;
        await waitFor("the automatic install", 300_000, () =>
          installedVersion(install.resources) === version ? true : null,
        );
        // Task Scheduler does not inherit the disposable profile on Windows.
        if (process.platform === "win32") {
          await waitFor("the Windows relaunch", 60_000, () =>
            isRunning(install) ? true : null,
          );
          await quit(install);
          await exited;
          assert.ok(!isRunning(install), "relaunch did not quit");
          ({ spawnedAt, exited } = launch(app, profile, offline.url.origin));
        }
      }
      const node = await firstFrame(profile, spawnedAt);
      if (target) {
        const info = await Bun.file(
          join(install.resources, "version.json"),
        ).json();
        assert.equal(info.baseUrl, updateBaseUrl(REPOSITORY, "stable"));
        if (!automatic || phase === "after") checkBuild(info, target);
        console.log("Installed Stable build", info.version, info.hash);
      }
      assert.equal(
        await pageVersion(node),
        version,
        "unexpected installed version",
      );
      await connection(node, connected);
      const result = await fn(node);
      console.log(
        "Checked",
        version,
        connected ? "with embedded server" : "offline",
      );
      return result;
    } finally {
      await quit(install);
      // The signal is not proof of exit. Reap the launcher before reading its store.
      const exitCode = await exited;
      console.log("Launcher exited", exitCode);
      assert.ok(!isRunning(install), "app did not quit");
    }
  }
  try {
    if (phase === "before") {
      await mkdir(profile);
      const sample = await session(true, async (node) => {
        const drafts = await prepare(app, node);
        if (target && automatic) await staged(install.root, target);
        return drafts;
      });
      await checkServer(root, sample, false);
      await writeFile(expected, JSON.stringify(sample), { flag: "wx" });
      console.log("Server holds the original only");
    } else {
      assert.equal(phase, "after");
      const sample: Sample = await Bun.file(expected).json();
      await session(false, (node) => readBack(node, sample, "pending"));
      await session(true, (node) => readBack(node, sample, "synced"));
      await checkServer(root, sample, true);
      await session(false, (node) => readBack(node, sample, "reopened"));
      console.log(
        "Upgrade verified",
        JSON.stringify({
          platform: process.platform,
          version,
          scripts: 2,
          blocks: sample.edited.blocks.length + sample.offline.blocks.length,
          offlineBeforeSync: true,
          serverMatch: true,
          offlineAfterSync: true,
        }),
      );
    }
  } finally {
    await offline.stop(true);
  }
}

if (import.meta.main) {
  const [phase, app, root, version] = process.argv.slice(2);
  if (!phase || !app || !root || !version)
    throw new Error("expected phase, app, test directory and version");
  await run(phase, app, root, version);
}
