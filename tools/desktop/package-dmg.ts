// Repackages Electrobun's raw macOS .dmg into a branded Drag-to-Applications disk image
// with custom Finder window geometry, Retina backdrop, Applications drop target and volume icon.
import { existsSync } from "node:fs";
import {
  copyFile,
  mkdir,
  mkdtemp,
  readdir,
  realpath,
  rm,
  symlink,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join, posix } from "node:path";
import { DMG_LAYOUT } from "./dmg-background.ts";
import {
  addReadmeToTarGz,
  addReadmeToZip,
  installerReadme,
} from "./installer-readme.ts";

export type InstallerSystem = "darwin" | "win32" | "linux";
export type InstallerChannel = "stable" | "canary";

/** The copies a release publishes, named by version, channel, system and architecture. */
export const INSTALLER_NAMES: Readonly<
  Record<
    InstallerSystem,
    (version: string, channel: InstallerChannel, arch: string) => string
  >
> = Object.freeze({
  darwin: (version, channel, arch) =>
    `Manent-${version}-${channel}-macos-${arch}.dmg`,
  win32: (version, channel, arch) =>
    `Manent-${version}-${channel}-windows-${arch}-setup.zip`,
  linux: (version, channel, arch) =>
    `Manent-${version}-${channel}-linux-${arch}.tar.gz`,
});

/** Electrobun's own name for the installer it writes into artifacts/. */
export function electrobunInstaller(
  platform: InstallerSystem,
  channel: InstallerChannel,
  arch: string,
): string {
  const canary = channel === "canary";
  switch (platform) {
    case "darwin":
      return canary
        ? `canary-macos-${arch}-Manent-canary.dmg`
        : `macos-${arch}-Manent.dmg`;
    case "win32":
      return canary
        ? `canary-win-${arch}-Manent-Setup-canary.zip`
        : `win-${arch}-Manent-Setup.zip`;
    case "linux":
      return canary
        ? `canary-linux-${arch}-Manent-canary-Setup.tar.gz`
        : `linux-${arch}-Manent-Setup.tar.gz`;
  }
}

export interface FinderLayoutOptions {
  /** Mounted Finder disk name (e.g. "Manent" or "Manent Canary"). */
  readonly diskName: string;
  /** Absolute mount path (e.g. "/Volumes/Manent"). */
  readonly mountPoint: string;
  /** App bundle filename inside the DMG root (e.g. "Manent.app"). */
  readonly appName: string;
}

export interface StyleMacDmgOptions {
  readonly sourceDmg: string;
  readonly outputDmg: string;
  readonly volumeName: string;
  readonly backgroundPath: string;
  readonly iconsetDir: string;
}

const escapeAppleScript = (value: string): string =>
  value.replaceAll("\\", "\\\\").replaceAll('"', '\\"');

/** Builds the AppleScript that writes Finder's .DS_Store icon-view layout onto the mounted DMG. */
export function finderLayoutScript(options: FinderLayoutOptions): string {
  const disk = escapeAppleScript(options.diskName);
  const app = escapeAppleScript(options.appName);
  const bgPosix = escapeAppleScript(
    posix.join(
      options.mountPoint,
      DMG_LAYOUT.backgroundDir,
      DMG_LAYOUT.backgroundFile,
    ),
  );
  const right = DMG_LAYOUT.windowLeft + DMG_LAYOUT.width;
  const bottom =
    DMG_LAYOUT.windowTop + DMG_LAYOUT.height + DMG_LAYOUT.titlebarHeight;

  return [
    'tell application "Finder"',
    "  repeat 10 times",
    `    if exists disk "${disk}" then exit repeat`,
    "    delay 0.5",
    "  end repeat",
    `  tell disk "${disk}"`,
    "    open",
    "    delay 0.5",
    "    set current view of container window to icon view",
    "    set toolbar visible of container window to false",
    "    set statusbar visible of container window to false",
    "    delay 0.5",
    `    set the bounds of container window to {${DMG_LAYOUT.windowLeft}, ${DMG_LAYOUT.windowTop}, ${right}, ${bottom}}`,
    "    set viewOptions to the icon view options of container window",
    "    set arrangement of viewOptions to not arranged",
    `    set icon size of viewOptions to ${DMG_LAYOUT.iconSize}`,
    `    set text size of viewOptions to ${DMG_LAYOUT.textSize}`,
    `    set background picture of viewOptions to (POSIX file "${bgPosix}")`,
    `    set extension hidden of item "${app}" to true`,
    `    set position of item "${app}" of container window to {${DMG_LAYOUT.appPosition.x}, ${DMG_LAYOUT.appPosition.y}}`,
    `    set position of item "Applications" of container window to {${DMG_LAYOUT.applicationsPosition.x}, ${DMG_LAYOUT.applicationsPosition.y}}`,
    `    set the bounds of container window to {${DMG_LAYOUT.windowLeft}, ${DMG_LAYOUT.windowTop}, ${right}, ${bottom}}`,
    "    update without registering applications",
    "    delay 2",
    "    close",
    "  end tell",
    "end tell",
  ].join("\n");
}

async function runCmd(
  cmd: string[],
  timeoutMs = 120_000,
  input?: string,
): Promise<{ stdout: string; stderr: string; code: number }> {
  const proc = Bun.spawn(cmd, {
    stdin: input === undefined ? "ignore" : new TextEncoder().encode(input),
    stdout: "pipe",
    stderr: "pipe",
  });
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    try {
      proc.kill();
    } catch {
      // process already exited
    }
  }, timeoutMs);
  const [stdout, stderr, code] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  clearTimeout(timer);
  if (timedOut)
    throw new Error(`${cmd[0]} timed out after ${timeoutMs} ms: ${stderr}`);
  return { stdout, stderr, code };
}

async function runChecked(
  cmd: string[],
  timeoutMs = 120_000,
  input?: string,
): Promise<string> {
  const res = await runCmd(cmd, timeoutMs, input);
  if (res.code !== 0)
    throw new Error(
      `${cmd.join(" ")} exited with ${res.code}: ${res.stderr.trim()}`,
    );
  return res.stdout;
}

/** Extracts the /Volumes/... mount point from `hdiutil attach` tab-separated stdout. */
export function parseMountPoint(hdiutilOutput: string): string {
  for (const line of hdiutilOutput.split(/\r?\n/)) {
    const match = /\t(\/Volumes\/.+)$/.exec(line);
    if (match?.[1]) return match[1].trim();
  }
  throw new Error(
    `Could not find mount point in hdiutil output:\n${hdiutilOutput}`,
  );
}

/** A mount path may disappear before its disk detaches, or be reused by another image. */
export async function detachWithRetry(
  image: string,
  attachment: string,
  run = runChecked,
  pause = () => Bun.sleep(1000),
): Promise<void> {
  const disk = /^(\/dev\/disk\d+)\s/m.exec(attachment)?.[1];
  if (!disk) throw new Error(`No whole disk attached for ${image}`);
  const attached = async (): Promise<boolean> => {
    const plist = await run(["hdiutil", "info", "-plist"], 30_000);
    const extract = ["plutil", "-extract", "images", "json", "-o", "-", "-"];
    const images: unknown = JSON.parse(await run(extract, 30_000, plist));
    if (
      !Array.isArray(images) ||
      images.some((i) => typeof i?.["image-path"] !== "string")
    )
      throw new Error("Invalid disk image inventory");
    const found = images.filter((i) => i["image-path"] === image);
    if (found.length === 0) return false;
    if (
      found.length !== 1 ||
      found[0]["system-entities"]?.[0]?.["dev-entry"] !== disk
    )
      throw new Error(`Cannot identify the disk for ${image}`);
    return true;
  };
  if (!(await attached())) return;
  for (let attempt = 0; ; attempt += 1) {
    const force = attempt === 6;
    try {
      await run(
        ["hdiutil", "detach", disk, ...(force ? ["-force"] : [])],
        30_000,
      );
      return;
    } catch (cause) {
      if (!force) await pause();
      if (!(await attached())) return;
      if (force) throw cause;
    }
  }
}

function cleanupFor(image: string, attachment: string) {
  let task: Promise<void> | undefined;
  return () => (task ??= detachWithRetry(image, attachment));
}

async function folderSizeKb(dir: string): Promise<number> {
  const out = await runChecked(["du", "-sk", dir]);
  const kb = Number.parseInt(out.trim().split(/\s+/)[0] ?? "", 10);
  if (!Number.isFinite(kb) || kb <= 0)
    throw new Error(`Unexpected du output for ${dir}: ${out}`);
  return kb;
}

/** Repackages a raw Electrobun macOS DMG into a branded Drag-to-Applications UDZO DMG. */
export async function styleMacDmg(options: StyleMacDmgOptions): Promise<void> {
  if (!existsSync(options.backgroundPath))
    throw new RangeError(`Missing DMG background at ${options.backgroundPath}`);

  const scratch = await mkdtemp(join(await realpath(tmpdir()), "manent-dmg-"));
  const source = join(scratch, "source.dmg");
  const srcMount = join(scratch, "src-mount");
  const stage = join(scratch, "stage");
  const rwDmg = join(scratch, "rw.dmg");
  let detach: (() => Promise<void>) | undefined;

  try {
    // Attach only our own copy. hdiutil otherwise reuses an existing attachment.
    await copyFile(options.sourceDmg, source);
    await mkdir(srcMount, { recursive: true });
    await mkdir(join(stage, DMG_LAYOUT.backgroundDir), { recursive: true });

    const srcAttached = await runChecked([
      "hdiutil",
      "attach",
      "-nobrowse",
      "-readonly",
      "-noverify",
      "-mountpoint",
      srcMount,
      source,
    ]);
    detach = cleanupFor(source, srcAttached);

    const entries = await readdir(srcMount);
    const appName = entries.find((name) => name.endsWith(".app"));
    if (appName === undefined)
      throw new Error(`No .app bundle found inside ${options.sourceDmg}`);

    await runChecked(["ditto", join(srcMount, appName), join(stage, appName)]);
    await detach();

    await symlink("/Applications", join(stage, "Applications"));
    await copyFile(
      options.backgroundPath,
      join(stage, DMG_LAYOUT.backgroundDir, DMG_LAYOUT.backgroundFile),
    );
    await runChecked([
      "iconutil",
      "-c",
      "icns",
      options.iconsetDir,
      "-o",
      join(stage, ".VolumeIcon.icns"),
    ]);

    const sizeKb = (await folderSizeKb(stage)) + 32 * 1024;
    await runChecked([
      "hdiutil",
      "create",
      "-fs",
      "HFS+",
      "-fsargs",
      "-c c=64,a=16,e=16",
      "-size",
      `${sizeKb}k`,
      "-volname",
      options.volumeName,
      "-srcfolder",
      stage,
      "-format",
      "UDRW",
      "-ov",
      rwDmg,
    ]);

    const attachOut = await runChecked([
      "hdiutil",
      "attach",
      "-readwrite",
      "-noverify",
      "-noautoopen",
      rwDmg,
    ]);
    detach = cleanupFor(rwDmg, attachOut);
    const rwMount = parseMountPoint(attachOut);
    const diskName = basename(rwMount);

    await runChecked(["SetFile", "-a", "C", rwMount]);
    await runChecked([
      "SetFile",
      "-a",
      "V",
      join(rwMount, DMG_LAYOUT.backgroundDir),
    ]);

    const script = finderLayoutScript({
      diskName,
      mountPoint: rwMount,
      appName,
    });
    const osa = await runCmd(["osascript", "-e", script], 45_000);
    if (osa.code !== 0) {
      console.warn(
        `Finder DMG layout skipped (osascript exit ${osa.code}): ${osa.stderr.trim()}`,
      );
    }

    await runCmd(["sync"], 15_000);
    await Bun.sleep(1000);
    await detach();

    await rm(options.outputDmg, { force: true });
    await runChecked([
      "hdiutil",
      "convert",
      rwDmg,
      "-format",
      "UDZO",
      "-imagekey",
      "zlib-level=9",
      "-ov",
      "-o",
      options.outputDmg,
    ]);
  } finally {
    await detach?.();
    await rm(scratch, { recursive: true, force: true });
  }
}

/** Repackages a built macOS Electrobun DMG using the tracked Retina background and iconset, or bundles README.txt into Windows/Linux archives. */
export async function finalizeInstaller(
  root: string,
  system: "darwin" | "win32" | "linux",
  sourceInstaller: string,
  outputInstaller: string,
  channel: "stable" | "canary",
): Promise<void> {
  if (system === "win32") {
    await addReadmeToZip(
      sourceInstaller,
      outputInstaller,
      installerReadme("win32", channel),
    );
    return;
  }
  if (system === "linux") {
    await addReadmeToTarGz(
      sourceInstaller,
      outputInstaller,
      installerReadme("linux", channel),
    );
    return;
  }
  await styleMacDmg({
    sourceDmg: sourceInstaller,
    outputDmg: outputInstaller,
    volumeName: channel === "canary" ? "Manent Canary" : "Manent",
    backgroundPath: join(root, "apps/desktop/assets/dmg-background.tiff"),
    iconsetDir: join(root, "apps/desktop/icon.iconset"),
  });
}
