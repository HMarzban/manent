import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  CHANNELS,
  INSTALLER_NAMES,
  REPOSITORY,
  buildPlan,
  electrobunInstaller,
  updateBaseUrl,
} from "../desktop/build.ts";
import { sizeVerdict } from "../desktop/check-size.ts";
import {
  DMG_LAYOUT,
  buildDmgBackgroundSvg,
} from "../desktop/dmg-background.ts";
import { finderLayoutScript, parseMountPoint } from "../desktop/package-dmg.ts";

test("electrobunInstaller matches hutch v0.29.0 artifact filenames across platforms and channels", () => {
  expect(CHANNELS).toEqual(["stable", "canary"]);
  expect({
    darwinStableArm64: electrobunInstaller("darwin", "stable", "arm64"),
    darwinCanaryArm64: electrobunInstaller("darwin", "canary", "arm64"),
    darwinStableX64: electrobunInstaller("darwin", "stable", "x64"),
    win32StableX64: electrobunInstaller("win32", "stable", "x64"),
    win32CanaryX64: electrobunInstaller("win32", "canary", "x64"),
    linuxStableX64: electrobunInstaller("linux", "stable", "x64"),
    linuxCanaryX64: electrobunInstaller("linux", "canary", "x64"),
  }).toEqual({
    darwinStableArm64: "macos-arm64-Manent.dmg",
    darwinCanaryArm64: "canary-macos-arm64-Manent-canary.dmg",
    darwinStableX64: "macos-x64-Manent.dmg",
    win32StableX64: "win-x64-Manent-Setup.zip",
    win32CanaryX64: "canary-win-x64-Manent-Setup-canary.zip",
    linuxStableX64: "linux-x64-Manent-Setup.tar.gz",
    linuxCanaryX64: "canary-linux-x64-Manent-canary-Setup.tar.gz",
  });
});

test("INSTALLER_NAMES formats published release names for stable and canary across all three platforms", () => {
  expect({
    darwinStable: INSTALLER_NAMES.darwin("0.1.0", "stable", "arm64"),
    darwinCanary: INSTALLER_NAMES.darwin("0.1.0", "canary", "arm64"),
    win32Stable: INSTALLER_NAMES.win32("0.1.0", "stable", "x64"),
    win32Canary: INSTALLER_NAMES.win32("0.1.0", "canary", "x64"),
    linuxStable: INSTALLER_NAMES.linux("0.1.0", "stable", "x64"),
    linuxCanary: INSTALLER_NAMES.linux("0.1.0", "canary", "x64"),
  }).toEqual({
    darwinStable: "Manent-0.1.0-stable-macos-arm64.dmg",
    darwinCanary: "Manent-0.1.0-canary-macos-arm64.dmg",
    win32Stable: "Manent-0.1.0-stable-windows-x64-setup.zip",
    win32Canary: "Manent-0.1.0-canary-windows-x64-setup.zip",
    linuxStable: "Manent-0.1.0-stable-linux-x64.tar.gz",
    linuxCanary: "Manent-0.1.0-canary-linux-x64.tar.gz",
  });
});

test("buildPlan resolves defaults, channel feeds, flags and rejects invalid inputs", () => {
  const root = "/workspace/manent";
  expect(updateBaseUrl(REPOSITORY, "stable")).toBe(
    "https://github.com/HMarzban/manent/releases/download/channel-stable/",
  );
  expect(updateBaseUrl(REPOSITORY, "canary")).toBe(
    "https://github.com/HMarzban/manent/releases/download/channel-canary/",
  );

  expect(
    buildPlan(["--channel", "stable", "--version", "0.1.0"], root),
  ).toEqual({
    stage: join(root, "apps/desktop/build/stage"),
    web: join(root, "apps/desktop/build/stage", "web"),
    cloudEntry: join(root, "apps/desktop/build/stage", "cloud", "main.js"),
    seed: join(root, "apps/desktop/build/stage", "seed"),
    channel: "stable",
    version: "0.1.0",
    dev: false,
    open: false,
    updateUrl:
      "https://github.com/HMarzban/manent/releases/download/channel-stable/",
  });

  expect(
    buildPlan(
      [
        "--dev",
        "--open",
        "--channel",
        "canary",
        "--version",
        "0.1.1",
        "--update-url",
        "http://127.0.0.1:47471/",
      ],
      root,
    ),
  ).toEqual({
    stage: join(root, "apps/desktop/build/stage"),
    web: join(root, "apps/desktop/build/stage", "web"),
    cloudEntry: join(root, "apps/desktop/build/stage", "cloud", "main.js"),
    seed: join(root, "apps/desktop/build/stage", "seed"),
    channel: "canary",
    version: "0.1.1",
    dev: true,
    open: true,
    updateUrl: "http://127.0.0.1:47471/",
  });

  expect(() => buildPlan(["--channel", "beta"], root)).toThrow(RangeError);
  expect(() => buildPlan(["--version", "0.1.0-beta"], root)).toThrow(
    RangeError,
  );
  expect(() => buildPlan(["--unknown"], root)).toThrow(RangeError);
});

test("sizeVerdict classifies installer sizes at the 250 MB budget and 400 MB hard limit", () => {
  expect(sizeVerdict(0)).toBe("within");
  expect(sizeVerdict(174_871_152)).toBe("within");
  expect(sizeVerdict(250_000_000)).toBe("within");
  expect(sizeVerdict(250_000_001)).toBe("over_budget");
  expect(sizeVerdict(400_000_000)).toBe("over_budget");
  expect(sizeVerdict(400_000_001)).toBe("hard_fail");
});

test("macOS DMG background SVG and Retina TIFF asset keep studio geometry and avoid banned words", () => {
  const svg = buildDmgBackgroundSvg();
  expect(svg).toContain(
    `width="${DMG_LAYOUT.width}" height="${DMG_LAYOUT.height}"`,
  );
  expect(svg).toContain("Drag Manent into Applications to install");
  expect(svg).toContain(
    "Then eject this disk image and open Manent from Applications",
  );
  expect(svg).toContain("#FF8C38");
  expect(svg).toContain("#F4F1EA");
  expect(svg).not.toMatch(/\b(generation|rebuild|conflict|error|failed)\b/i);

  const tiff = readFileSync(
    join(import.meta.dir, "../../apps/desktop/assets/dmg-background.tiff"),
  );
  const magic = tiff.subarray(0, 4).toString("hex");
  expect(magic === "49492a00" || magic === "4d4d002a").toBe(true);
});

test("finderLayoutScript and parseMountPoint produce deterministic macOS DMG Finder coordinates", () => {
  const script = finderLayoutScript({
    diskName: "Manent",
    mountPoint: "/Volumes/Manent",
    appName: "Manent.app",
  });
  expect(script).toContain('tell disk "Manent"');
  expect(script).toContain(
    "set the bounds of container window to {180, 140, 840, 588}",
  );
  expect(script).toContain("set icon size of viewOptions to 104");
  expect(script).toContain(
    'set background picture of viewOptions to (POSIX file "/Volumes/Manent/.background/background.tiff")',
  );
  expect(script).toContain(
    'set position of item "Manent.app" of container window to {186, 188}',
  );
  expect(script).toContain(
    'set position of item "Applications" of container window to {474, 188}',
  );

  expect(
    parseMountPoint(
      "/dev/disk9          \tGUID_partition_scheme          \t\n/dev/disk9s1        \tApple_HFS                      \t/Volumes/Manent Canary\n",
    ),
  ).toBe("/Volumes/Manent Canary");
  expect(() => parseMountPoint("nothing mounted")).toThrow();
});
