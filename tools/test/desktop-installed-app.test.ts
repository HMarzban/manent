import {
  mkdirSync,
  mkdtempSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { expect, test } from "bun:test";
import {
  desktopMemorySample,
  installOf,
  launchedFrame,
  isEmbeddedCloudProcess,
  linuxRuntimePss,
  parseLinuxPssBytes,
  parseMacFootprintBytes,
  sumDesktopRss,
} from "../desktop/installed-app.ts";
import {
  coldStartVerdict,
  idleMemoryVerdict,
  installedVersion,
} from "../desktop/smoke.ts";
import type { Verdict } from "../desktop/smoke.ts";

test("desktop smoke retains the cold start and idle memory limits at both boundaries", () => {
  const expected: Verdict[] = [
    "within",
    "over_budget",
    "over_budget",
    "hard_fail",
  ];
  expect([2_000, 2_001, 4_000, 4_001].map(coldStartVerdict)).toEqual(expected);
  expect(
    [400_000_000, 400_000_001, 700_000_000, 700_000_001].map(idleMemoryVerdict),
  ).toEqual(expected);
});

test("the offline restart cannot reuse the previous window's first frame", () => {
  const frame = {
    startedAt: 90,
    firstFrameAt: 110,
    nodeUrl: "http://127.0.0.1",
    pid: 7,
    launchToken: "test",
  };
  expect(launchedFrame(null, 100)).toBeNull();
  expect(launchedFrame(frame, 100)).toBeNull();
  expect(
    launchedFrame({ ...frame, startedAt: 100, firstFrameAt: null }, 100),
  ).toBeNull();
  expect(launchedFrame({ ...frame, startedAt: 100 }, 100)).toEqual({
    ...frame,
    startedAt: 100,
  });
});

test("installOf resolves symlinked install roots to their canonical path and falls back to resolve when absent", () => {
  const base = mkdtempSync(join(tmpdir(), "manent-installed-app-"));
  try {
    const realParent = join(base, "real");
    const linkParent = join(base, "link");
    const bundle =
      process.platform === "darwin"
        ? join(realParent, "Manent-canary.app")
        : join(realParent, "Manent-canary");
    const binDir =
      process.platform === "darwin"
        ? join(bundle, "Contents", "MacOS")
        : join(bundle, "bin");
    mkdirSync(binDir, { recursive: true });
    symlinkSync(realParent, linkParent);

    const linkedExecutable =
      process.platform === "darwin"
        ? join(linkParent, "Manent-canary.app", "Contents", "MacOS", "launcher")
        : join(linkParent, "Manent-canary", "bin", "launcher");
    const install = installOf(linkedExecutable);
    const expectedRoot = realpathSync(bundle);

    expect(install.root).toBe(expectedRoot);
    expect(install.resources).toBe(
      process.platform === "darwin"
        ? join(expectedRoot, "Contents", "Resources")
        : join(expectedRoot, "Resources"),
    );

    const missingExecutable =
      process.platform === "darwin"
        ? join(
            base,
            "missing",
            "Manent-canary.app",
            "Contents",
            "MacOS",
            "launcher",
          )
        : join(base, "missing", "Manent-canary", "bin", "launcher");
    const missing = installOf(missingExecutable);
    expect(missing.root).toBe(
      process.platform === "darwin"
        ? resolve(base, "missing", "Manent-canary.app")
        : resolve(base, "missing", "Manent-canary"),
    );
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

test("sumDesktopRss excludes the embedded demo cloud server and its background seed worker", () => {
  const root = "/private/tmp/Manent-canary.app";
  const processes = [
    {
      pid: 1,
      rssBytes: 2_000_000,
      command: `${root}/Contents/MacOS/launcher`,
    },
    {
      pid: 2,
      rssBytes: 310_000_000,
      command: `${root}/Contents/MacOS/bun ${root}/Contents/Resources/main.js`,
    },
    {
      pid: 3,
      rssBytes: 180_000_000,
      command: `${root}/Contents/Frameworks/bun Helper.app/Contents/MacOS/bun Helper --type=renderer`,
    },
    {
      pid: 4,
      rssBytes: 160_000_000,
      command: `${root}/Contents/MacOS/bun --no-orphans ${root}/Contents/Resources/app/cloud/main.js`,
    },
    {
      pid: 5,
      rssBytes: 1_280_000_000,
      command: `${root}/Contents/MacOS/bun ${root}/Contents/Resources/app/cloud/main.js seed --phase background --data-dir /tmp/cloud`,
    },
  ];

  expect(isEmbeddedCloudProcess(processes[1]!.command)).toBe(false);
  expect(isEmbeddedCloudProcess(processes[3]!.command)).toBe(true);
  expect(isEmbeddedCloudProcess(processes[4]!.command)).toBe(true);
  expect(sumDesktopRss(processes)).toBe(492_000_000);
  expect(sumDesktopRss([processes[3]!, processes[4]!])).toBeNull();
});

test("Linux runtime attribution counts only Bun and Chromium mappings in the desktop sample", () => {
  const rows = [
    { pid: 1, command: "/app/bin/bun /app/Resources/main.js", rssBytes: 1 },
    { pid: 2, command: "/app/helper --type=renderer", rssBytes: 2 },
    { pid: 3, command: "/app/bin/bun /app/cloud/main.js", rssBytes: 3 },
  ];
  const maps = [
    "1000-2000 r-xp 00000000 00:01 1 /private path/bin/libcef.so",
    "Rss: 4400 kB",
    "Pss: 100 kB",
    "Pss_Dirty: 90 kB",
    "2000-3000 rw-p 00000000 00:00 0",
    "Pss: 800 kB",
    "3000-4000 r--p 00000000 00:01 2 /app/bin/bun",
    "Pss: 25 kB",
  ].join("\n");
  const renderer =
    "5000-6000 r-xp 00000000 00:01 1 /app/cef/libcef.so\nPss: 120 kB";
  expect(linuxRuntimePss(rows, (pid) => (pid === 1 ? maps : renderer))).toEqual(
    {
      cefBytes: 220 * 1024,
      bunBytes: 25 * 1024,
    },
  );
  expect(linuxRuntimePss(rows, () => null)).toBeNull();
});

test("parseLinuxPssBytes extracts proportional set size in bytes from smaps_rollup", () => {
  const sample = [
    "55e0c0000000-7fff00000000 ---p 00000000 00:00 0                          [rollup]",
    "Rss:              245760 kB",
    "Pss:               98304 kB",
    "Shared_Clean:     147456 kB",
  ].join("\n");
  expect(parseLinuxPssBytes(sample)).toBe(98_304 * 1024);
  expect(parseLinuxPssBytes("Rss: 1234 kB\n")).toBeNull();
});

test("the same idle sample reports process roles and fallback methods without commands, paths or pids", () => {
  const root = "/tmp/private-profile/Manent.app";
  const rows = [
    {
      pid: 7,
      rssBytes: 100,
      command:
        root + "/Contents/MacOS/bun " + root + "/Contents/Resources/main.js",
    },
    {
      pid: 8,
      rssBytes: 200,
      command: root + "/helper --type=renderer --token=private",
    },
    { pid: 9, rssBytes: 300, command: root + "/helper --type=renderer" },
    { pid: 10, rssBytes: 400, command: root + "/helper --type=gpu-process" },
    {
      pid: 11,
      rssBytes: 500,
      command: root + "/helper --type=private-profile",
    },
    {
      pid: 12,
      rssBytes: 600,
      command: root + "/bun " + root + "/Contents/Resources/app/cloud/main.js",
    },
  ];
  const measured: number[] = [];
  const sample = desktopMemorySample(rows, "darwin", (pid) => {
    measured.push(pid);
    return pid === 10 ? null : pid * 10;
  });
  expect(measured).toEqual([7, 8, 9, 10, 11]);
  expect(sample).toEqual({
    idleRssBytes: 750,
    idleMemoryBreakdown: [
      { role: "main", method: "mac_footprint", processes: 1, bytes: 70 },
      { role: "renderer", method: "mac_footprint", processes: 2, bytes: 170 },
      { role: "gpu", method: "rss_fallback", processes: 1, bytes: 400 },
      { role: "other", method: "mac_footprint", processes: 1, bytes: 110 },
    ],
  });
  expect(desktopMemorySample([], "darwin", () => 0)).toEqual({
    idleRssBytes: null,
    idleMemoryBreakdown: [],
  });
});

test("Windows working sets and Linux PSS keep the same total over only desktop processes", () => {
  const root = "C:\\Program Files\\Manent\\";
  const windows = [
    { pid: 11, rssBytes: 10, command: '"' + root + 'bin\\launcher.exe"' },
    {
      pid: 12,
      rssBytes: 20,
      command: '"' + root + 'bin\\bun.exe" "' + root + 'Resources\\main.js"',
    },
    {
      pid: 13,
      rssBytes: 30,
      command: '"' + root + 'bin\\helper.exe" "--type=utility"',
    },
    {
      pid: 14,
      rssBytes: 40,
      command:
        root + "bin\\bun.exe " + root + "Resources\\app\\cloud\\main.js seed",
    },
  ];
  expect(
    desktopMemorySample(windows, "win32", () => {
      throw new Error("Windows already reported the working set");
    }),
  ).toEqual({
    idleRssBytes: 60,
    idleMemoryBreakdown: [
      {
        role: "launcher",
        method: "windows_working_set",
        processes: 1,
        bytes: 10,
      },
      { role: "main", method: "windows_working_set", processes: 1, bytes: 20 },
      {
        role: "utility",
        method: "windows_working_set",
        processes: 1,
        bytes: 30,
      },
    ],
  });
  const linux = [
    { pid: 1, rssBytes: 45, command: "/tmp/Manent/helper --type=zygote" },
    { pid: 2, rssBytes: 35, command: "/tmp/Manent/helper --type=zygote" },
    {
      pid: 3,
      rssBytes: 100,
      command: "/tmp/Manent/bun /tmp/Manent/Resources/app/cloud/main.js",
    },
  ];
  expect(
    desktopMemorySample(linux, "linux", (pid) => (pid === 1 ? 12 : null)),
  ).toEqual({
    idleRssBytes: 47,
    idleMemoryBreakdown: [
      { role: "zygote", method: "linux_pss", processes: 1, bytes: 12 },
      { role: "zygote", method: "rss_fallback", processes: 1, bytes: 35 },
    ],
  });
});

test("parseMacFootprintBytes extracts physical footprint in bytes from footprint output", () => {
  expect(
    parseMacFootprintBytes(
      "bun [1234]: 64-bit    Footprint: 48234496 B (16384 bytes per page)\n",
    ),
  ).toBe(48_234_496);
  expect(
    parseMacFootprintBytes(
      "bun Helper [1235]: 64-bit    Footprint: 2064 KB (16384 bytes per page)\n",
    ),
  ).toBe(2064 * 1024);
  expect(
    parseMacFootprintBytes(
      "Manent [1236]: 64-bit    Footprint: 142.5 MB (16384 bytes per page)\n",
    ),
  ).toBe(Math.round(142.5 * 1024 * 1024));
  expect(parseMacFootprintBytes("no footprint line here\n")).toBeNull();
});

test("installedVersion reads the version field from Resources/version.json and returns null when absent", () => {
  const base = mkdtempSync(join(tmpdir(), "manent-version-"));
  try {
    expect(installedVersion(base)).toBeNull();
    writeFileSync(
      join(base, "version.json"),
      JSON.stringify({ version: "0.0.2", channel: "canary" }),
    );
    expect(installedVersion(base)).toBe("0.0.2");
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});
