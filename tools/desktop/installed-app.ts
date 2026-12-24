// The installed desktop app as the smoke drives it from outside: where it lives, its processes judged by
// executable path (the launcher can outlive the app), launching it, quitting it and measuring it.
import { readFileSync, realpathSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { readNodeFile } from "@manent/local-node";
import type { NodeFile } from "@manent/local-node";

const QUIT_WAIT_MS = 15_000;

export interface Install {
  root: string;
  resources: string;
}

function canonicalPath(path: string): string {
  try {
    return realpathSync(path);
  } catch {
    return resolve(path);
  }
}

/** macOS: the `.app` bundle; elsewhere the folder above the executable's own. */
export function installOf(app: string): Install {
  if (process.platform !== "darwin") {
    const root = canonicalPath(dirname(dirname(app)));
    return { root, resources: join(root, "Resources") };
  }
  const root = canonicalPath(
    app.slice(0, app.lastIndexOf(".app") + ".app".length),
  );
  return { root, resources: join(root, "Contents", "Resources") };
}

export interface AppProcess {
  pid: number;
  rssBytes: number;
  command: string;
}

/** True for the embedded demo cloud server and its background seed worker, which stand in for a remote server in demo builds. */
export function isEmbeddedCloudProcess(command: string): boolean {
  return command.replaceAll("\\", "/").includes("app/cloud/main.js");
}

/** Resident memory summed over the desktop app's own processes, leaving out the embedded demo cloud; null when none match. */
export function sumDesktopRss(
  processes: readonly AppProcess[],
  measure: (process: AppProcess) => number = (row) => row.rssBytes,
): number | null {
  const desktop = processes.filter(
    ({ command }) => !isEmbeddedCloudProcess(command),
  );
  return desktop.length === 0
    ? null
    : desktop.reduce((sum, row) => sum + measure(row), 0);
}

interface MemoryGroup {
  role:
    "main" | "launcher" | "renderer" | "gpu" | "utility" | "zygote" | "other";
  method:
    "mac_footprint" | "linux_pss" | "windows_working_set" | "rss_fallback";
  processes: number;
  bytes: number;
}

interface RuntimePss {
  cefBytes: number;
  bunBytes: number;
}

/** A separate Linux diagnostic after the budget sample. Never report mapping paths. */
export function linuxRuntimePss(
  processes: readonly AppProcess[],
  readMaps: (pid: number) => string | null,
): RuntimePss | null {
  const totals = { cefBytes: 0, bunBytes: 0 };
  for (const { pid, command } of processes) {
    if (isEmbeddedCloudProcess(command)) continue;
    const maps = readMaps(pid);
    if (!maps) return null;
    let runtime: keyof RuntimePss | null = null;
    for (const line of maps.split("\n")) {
      if (/^[0-9a-f]+-[0-9a-f]+ /.test(line)) {
        runtime = line.endsWith("/libcef.so")
          ? "cefBytes"
          : line.endsWith("/bun")
            ? "bunBytes"
            : null;
      } else if (runtime && line.startsWith("Pss:")) {
        const bytes = parseLinuxPssBytes(line);
        if (bytes === null) return null;
        totals[runtime] += bytes;
      }
    }
  }
  return totals;
}

export interface IdleMemorySample {
  linuxRuntimePss?: RuntimePss | null;
  idleRssBytes: number | null;
  idleMemoryBreakdown: MemoryGroup[];
}

/** Only fixed role names enter the report. A command can contain paths and tokens. */
function processRole(command: string): MemoryGroup["role"] {
  const path = command.replaceAll("\\", "/").replaceAll('"', "");
  const type = /(?:^|\s)--type=(\S+)/.exec(path)?.[1];
  if (type === "renderer" || type === "utility" || type === "zygote")
    return type;
  if (type === "gpu-process") return "gpu";
  if (type !== undefined) return "other";
  if (/\/Resources\/main\.js(?:\s|$)/.test(path)) return "main";
  if (/\/launcher(?:\.exe)?(?:\s|$)/i.test(path)) return "launcher";
  return "other";
}

/** One listing and one measurement per included process supply both the total and its breakdown. */
export function desktopMemorySample(
  processes: readonly AppProcess[],
  platform: NodeJS.Platform,
  readNative: (pid: number) => number | null,
): IdleMemorySample {
  const groups = new Map<string, MemoryGroup>();
  const idleRssBytes = sumDesktopRss(
    processes,
    ({ pid, command, rssBytes }) => {
      const native =
        platform === "linux" || platform === "darwin" ? readNative(pid) : null;
      const method =
        platform === "win32"
          ? "windows_working_set"
          : native === null
            ? "rss_fallback"
            : platform === "linux"
              ? "linux_pss"
              : "mac_footprint";
      const role = processRole(command);
      const key = `${role}:${method}`;
      const group = groups.get(key) ?? { role, method, processes: 0, bytes: 0 };
      const bytes = native ?? rssBytes;
      group.processes += 1;
      group.bytes += bytes;
      groups.set(key, group);
      return bytes;
    },
  );
  return { idleRssBytes, idleMemoryBreakdown: [...groups.values()] };
}

const LISTING = new RegExp("^\\s*(\\d+)\\s+(\\d+)\\s+(.+)$");
const LINUX_PSS = /^Pss:\s+(\d+)\s+kB$/m;
const MAC_FOOTPRINT = /Footprint:\s+(\d+(?:\.\d+)?)\s*(B|KB|MB|GB)\b/i;
const WINDOWS_LISTING = (root: string): string =>
  `Get-CimInstance Win32_Process | Where-Object { $_.ExecutablePath -and $_.ExecutablePath.StartsWith('${root.replaceAll("'", "''")}') } | ForEach-Object { "$($_.ProcessId) $($_.WorkingSetSize) $($_.CommandLine)" }`;

/** Extracts proportional set size in bytes from Linux `/proc/<pid>/smaps_rollup` so shared CEF mappings are not double-counted across helper processes. */
export function parseLinuxPssBytes(smaps: string): number | null {
  const match = LINUX_PSS.exec(smaps);
  return match === null ? null : Number(match[1]) * 1024;
}

const MAC_UNITS: Record<string, number> = {
  B: 1,
  KB: 1024,
  MB: 1024 * 1024,
  GB: 1024 * 1024 * 1024,
};

/** Extracts physical footprint in bytes from macOS `footprint` output so shared CEF framework pages are not double-counted across helper processes. */
export function parseMacFootprintBytes(output: string): number | null {
  const match = MAC_FOOTPRINT.exec(output);
  if (match === null) return null;
  const scale = MAC_UNITS[match[2]!.toUpperCase()];
  return scale === undefined ? null : Math.round(Number(match[1]) * scale);
}

function linuxPss(pid: number): number | null {
  try {
    return parseLinuxPssBytes(
      readFileSync(`/proc/${pid}/smaps_rollup`, "utf8"),
    );
  } catch {
    return null;
  }
}

function macFootprint(pid: number): number | null {
  try {
    const out = Bun.spawnSync(["footprint", "-p", String(pid), "-f", "bytes"]);
    return out.exitCode === 0
      ? parseMacFootprintBytes(out.stdout.toString())
      : null;
  } catch {
    return null;
  }
}

/** List processes for control and measurement. Only the idle sample needs a native memory probe. */
function appProcesses(root: string): AppProcess[] {
  const windows = process.platform === "win32";
  const listed = windows
    ? Bun.spawnSync([
        "powershell",
        "-NoProfile",
        "-Command",
        WINDOWS_LISTING(root),
      ])
    : Bun.spawnSync(["ps", "-axo", "pid=,rss=,args="]);
  return listed.stdout
    .toString()
    .split(/\r?\n/)
    .flatMap((line) => {
      const [, pid, rss, command] = LISTING.exec(line) ?? [];
      if (pid === undefined || rss === undefined || command === undefined)
        return [];
      if (!windows && !command.startsWith(root)) return [];
      // ps gives kibibytes and Windows reports bytes.
      const rssBytes = Number(rss) * (windows ? 1 : 1024);
      return [{ pid: Number(pid), rssBytes, command }];
    });
}

/** Resolves to the first value `read` gives that is not null, polling every 100 ms; throws once `ms` has passed. */
export async function waitFor<T>(
  what: string,
  ms: number,
  read: () => T | null | Promise<T | null>,
): Promise<T> {
  for (const end = Date.now() + ms; Date.now() < end; await Bun.sleep(100)) {
    const value = await read();
    if (value !== null) return value;
  }
  throw new Error(`${what}: not within ${ms} ms`);
}

/** A forcibly stopped instance can leave node.json behind until the next startup. */
export function launchedFrame(
  node: NodeFile | null,
  spawnedAt: number,
): (NodeFile & { firstFrameAt: number }) | null {
  if (!node || node.startedAt < spawnedAt || node.firstFrameAt === null)
    return null;
  return { ...node, firstFrameAt: node.firstFrameAt };
}

export function firstFrame(
  dataDir: string,
  spawnedAt: number,
): Promise<NodeFile & { firstFrameAt: number }> {
  return waitFor("the first frame", 60_000, () =>
    launchedFrame(readNodeFile(dataDir), spawnedAt),
  );
}

const isTime = (n: unknown): n is number =>
  typeof n === "number" && Number.isSafeInteger(n) && n >= 0;

/** Anonymous durations for this app process only. Missing or inconsistent marks have no bearing on the verdict. */
export function startupTimings(
  dir: string,
  id: string,
  spawnedAt: number,
  node: Pick<NodeFile, "pid" | "startedAt"> & { firstFrameAt: number },
) {
  try {
    const marker: unknown = JSON.parse(
      readFileSync(join(dir, `.startup-${id}-${node.pid}.json`), "utf8"),
    );
    if (marker === null || typeof marker !== "object") return null;
    const {
      entry,
      checking,
      checked,
      opening,
      opened,
      received,
      shown,
    }: Record<string, unknown> = { ...marker };
    const { startedAt, firstFrameAt } = node;
    if (
      !isTime(entry) ||
      !isTime(checking) ||
      !isTime(checked) ||
      !isTime(opening) ||
      !isTime(opened) ||
      !isTime(received) ||
      !isTime(shown) ||
      entry < spawnedAt ||
      checking < entry ||
      checked < checking ||
      startedAt < checked ||
      opening < startedAt ||
      opened < opening ||
      received < opened ||
      received > firstFrameAt ||
      shown < opened ||
      shown > firstFrameAt
    )
      return null;
    return {
      launcherMs: entry - spawnedAt,
      shellSetupMs: checking - entry,
      updateAtLaunchMs: checked - checking,
      nodeSetupMs: startedAt - checked,
      windowSetupMs: opening - startedAt,
      openWindowMs: opened - opening,
      pageWaitMs: received - opened,
      frameHandlingMs: firstFrameAt - received,
      // Overlaps the page wait when the fallback showed the window first.
      shownBeforeFrameMs: Math.max(0, received - shown),
    };
  } catch {
    return null;
  }
}

/** Starts the app's executable on `dataDir`; its spawn time and its exit code. */
export function launch(
  app: string,
  dataDir: string,
  cloudUrl?: string,
  smokeStartupId?: string,
): { spawnedAt: number; exited: Promise<number> } {
  const spawnedAt = Date.now();
  const child = Bun.spawn([canonicalPath(app)], {
    env: {
      ...process.env,
      MANENT_DATA_DIR: dataDir,
      MANENT_SMOKE_STARTUP: smokeStartupId,
      ...(cloudUrl ? { MANENT_CLOUD_URL: cloudUrl } : {}),
    },
    stdio: ["ignore", "inherit", "inherit"],
  });
  return { spawnedAt, exited: child.exited };
}

function killQuietly(pid: number, signal?: NodeJS.Signals): void {
  try {
    if (signal === undefined) process.kill(pid);
    else process.kill(pid, signal);
  } catch {
    // process already exited
  }
}

/** A clean quit where the system has one (SIGINT to the app's own process); elsewhere every process is ended. */
export async function quit(install: Install): Promise<void> {
  const running = appProcesses(install.root);
  const main = running.find(({ command }) =>
    command.endsWith(join("Resources", "main.js")),
  );
  if (process.platform !== "win32" && main !== undefined)
    killQuietly(main.pid, "SIGINT");
  else for (const { pid } of running) killQuietly(pid);
  try {
    await waitFor("the app quits", QUIT_WAIT_MS, () =>
      appProcesses(install.root).length === 0 ? true : null,
    );
  } catch {
    // a process that did not quit in time is ended, so the next launch starts alone
    for (const { pid } of appProcesses(install.root))
      killQuietly(pid, "SIGKILL");
  }
}

/** True when at least one process under `install.root` is currently running. */
export function isRunning(install: Install): boolean {
  return appProcesses(install.root).length > 0;
}

/** RSS is the fallback when macOS footprint or Linux proportional set size is unavailable. */
export function idleMemorySample(install: Install): IdleMemorySample {
  const processes = appProcesses(install.root);
  const sample = desktopMemorySample(
    processes,
    process.platform,
    process.platform === "linux" ? linuxPss : macFootprint,
  );
  if (process.platform === "linux")
    sample.linuxRuntimePss = linuxRuntimePss(processes, (pid) => {
      try {
        return readFileSync(`/proc/${pid}/smaps`, "utf8");
      } catch {
        return null;
      }
    });
  return sample;
}

/** Ends the app's embedded cloud, so the node is offline while the app runs. */
export function stopCloud(install: Install): void {
  for (const { pid, command } of appProcesses(install.root))
    if (isEmbeddedCloudProcess(command)) killQuietly(pid, "SIGKILL");
}
