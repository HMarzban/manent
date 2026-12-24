import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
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
import {
  addReadmeToTarGz,
  addReadmeToZip,
  installerReadme,
} from "../desktop/installer-readme.ts";
import {
  detachWithRetry,
  finderLayoutScript,
  parseMountPoint,
} from "../desktop/package-dmg.ts";

test("the desktop shell loads PDFKit only on demand", async () => {
  const build = await Bun.build({
    entrypoints: [
      join(import.meta.dir, "../../apps/desktop/src/shell/main.ts"),
    ],
    target: "bun",
    external: ["electrobun/main", "pdfkit"],
    metafile: true,
  });
  expect(build.success).toBe(true);
  const imports = Object.values(build.metafile!.inputs).flatMap((input) =>
    input.imports.filter((entry) => entry.path === "pdfkit"),
  );
  expect(new Set(imports.map((entry) => entry.kind))).toEqual(
    new Set(["dynamic-import"]),
  );
});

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

test("macOS DMG background SVG and Retina TIFF asset keep studio geometry, clear Path Bar and avoid banned words", () => {
  const svg = buildDmgBackgroundSvg();
  expect(svg).toContain(
    `width="${DMG_LAYOUT.width}" height="${DMG_LAYOUT.height}"`,
  );
  // Outer hairline ends at y = 380.5 (height = 364), leaving ~39.5 pt below so macOS Finder's ~24 pt Path Bar never clips the bottom corners.
  expect(svg).toContain('width="627" height="364" rx="16"');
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
    'set position of item "Manent.app" of container window to {186, 174}',
  );
  expect(script).toContain(
    'set position of item "Applications" of container window to {474, 174}',
  );

  expect(
    parseMountPoint(
      "/dev/disk9          \tGUID_partition_scheme          \t\n/dev/disk9s1        \tApple_HFS                      \t/Volumes/Manent Canary\n",
    ),
  ).toBe("/Volumes/Manent Canary");
  expect(() => parseMountPoint("nothing mounted")).toThrow();
});

const image = "/private/tmp/manent-dmg-test/rw.dmg";
const disk = "/dev/disk9";
const attached = (path = image, device = disk) => ({
  "image-path": path,
  "system-entities": [
    { "dev-entry": device },
    { "dev-entry": device + "s1", "mount-point": "/Volumes/Manent Canary" },
  ],
});

/** A fake hdiutil inventory for each attempt. No command here reaches a disk. */
function detachProbe(inventory: (attempt: number) => unknown, succeed = false) {
  const attempts: string[][] = [];
  const run = async (cmd: string[], _timeout?: number, input?: string) => {
    if (cmd.join(" ") === "hdiutil info -plist") return "inventory";
    if (
      cmd.join(" ") === "plutil -extract images json -o - -" &&
      input === "inventory"
    )
      return JSON.stringify(inventory(attempts.length));
    if (cmd[0] !== "hdiutil" || cmd[1] !== "detach")
      throw new Error("unexpected command");
    attempts.push(cmd.slice(2));
    if (!succeed) throw new Error("detach failed - No such file or directory");
    return "";
  };
  return {
    attempts,
    detach: () =>
      detachWithRetry(
        image,
        "/dev/disk9  \tGUID_partition_scheme\t\n/dev/disk9s1 \tApple_HFS\t/Volumes/Manent Canary\n",
        run,
        async () => {},
      ),
  };
}

test("DMG cleanup ignores an already detached image, even when another disk has the old mount name", async () => {
  const absent = detachProbe(() => [attached("/other.dmg")]);
  await absent.detach();
  expect(absent.attempts).toEqual([]);
  const gone = detachProbe((n) =>
    n === 0 ? [attached()] : [attached("/other.dmg")],
  );
  await gone.detach();
  expect(gone.attempts).toEqual([[disk]]);
});

test("DMG cleanup uses the attached image's whole disk even when its mount point is gone", async () => {
  const probe = detachProbe(
    () => [
      attached("/other.dmg", "/dev/disk1"),
      { "image-path": image, "system-entities": [{ "dev-entry": disk }] },
    ],
    true,
  );
  await probe.detach();
  expect(probe.attempts).toEqual([[disk]]);
});

test("DMG cleanup surfaces an unsuccessful force detach while the image remains attached", async () => {
  const probe = detachProbe(() => [attached()]);
  await expect(probe.detach()).rejects.toThrow(
    "detach failed - No such file or directory",
  );
  expect(probe.attempts).toEqual([
    ...Array.from({ length: 6 }, () => [disk]),
    [disk, "-force"],
  ]);
});

test("DMG cleanup refuses ambiguous disks and never forces a replacement", async () => {
  for (const inventory of [
    null,
    [{}],
    [attached(), attached(image, "/dev/disk8")],
    [attached(image, "/dev/disk8")],
  ]) {
    const probe = detachProbe(() => inventory);
    await expect(probe.detach()).rejects.toThrow();
    expect(probe.attempts).toEqual([]);
  }
  const changed = detachProbe((n) => [
    attached(image, n === 6 ? "/dev/disk2" : disk),
  ]);
  await expect(changed.detach()).rejects.toThrow();
  expect(changed.attempts).toEqual(Array.from({ length: 6 }, () => [disk]));
});

test("Windows and Linux installer README guides stay clear, platform-accurate and free of banned words", () => {
  const win = installerReadme(
    "win32",
    "stable",
    "Manent-0.1.2-stable-windows-x64-setup.zip",
  );
  const linux = installerReadme("linux", "stable");
  const winCanary = installerReadme(
    "win32",
    "canary",
    "Manent-0.1.2-canary-windows-x64-setup.zip",
  );

  expect(win).toContain("\r\n");
  expect(win).toContain("Windows protected your PC");
  expect(win).toContain("More info");
  expect(win).toContain("Run anyway");
  expect(win).toContain("SHA256SUMS.txt");
  expect(win).not.toMatch(/\b(generation|rebuild|conflict|error|failed)\b/i);

  expect(winCanary).toContain("Canary");
  expect(winCanary).toContain(
    "Get-FileHash .\\Manent-0.1.2-canary-windows-x64-setup.zip",
  );
  expect(win).toContain(
    "Get-FileHash .\\Manent-0.1.2-stable-windows-x64-setup.zip",
  );
  expect(winCanary).not.toContain("Manent-windows-x64-setup.zip");
  for (const guide of [win, winCanary, linux]) {
    expect(guide).not.toContain("never touch");
    expect(guide.indexOf("SHA256SUMS.txt")).toBeLessThan(
      guide.indexOf("Extract"),
    );
  }
  expect(winCanary).not.toMatch(
    /\b(generation|rebuild|conflict|error|failed)\b/i,
  );

  expect(linux).not.toContain("\r\n");
  expect(linux).toContain("libgtk-3-0");
  expect(linux).toContain("libwebkit2gtk-4.1-0");
  expect(linux).toContain("libayatana-appindicator3-1");
  expect(linux).toContain("SHA256SUMS.txt");
  expect(linux).not.toMatch(/\b(generation|rebuild|conflict|error|failed)\b/i);
});

test("addReadmeToTarGz and addReadmeToZip preserve installer entries and add README.txt at archive root", async () => {
  const scratch = await mkdtemp(join(tmpdir(), "manent-installer-readme-"));
  try {
    const payloadDir = join(scratch, "payload");
    await mkdir(join(payloadDir, "setup"), { recursive: true });
    await writeFile(join(payloadDir, "setup", "installer"), "stub-binary");

    const srcTar = join(scratch, "in.tar.gz");
    const outTar = join(scratch, "out.tar.gz");
    const tarCreate = Bun.spawnSync(
      ["tar", "-czf", "in.tar.gz", "-C", "payload", "setup"],
      { cwd: scratch, env: { ...process.env, COPYFILE_DISABLE: "1" } },
    );
    expect(tarCreate.exitCode).toBe(0);

    const linuxReadme = installerReadme("linux", "stable");
    await addReadmeToTarGz(srcTar, outTar, linuxReadme);

    const tarOutDir = join(scratch, "tar-out");
    await mkdir(tarOutDir, { recursive: true });
    const tarExtract = Bun.spawnSync(
      ["tar", "-xzf", "out.tar.gz", "-C", "tar-out"],
      {
        cwd: scratch,
      },
    );
    expect(tarExtract.exitCode).toBe(0);
    expect(await readFile(join(tarOutDir, "setup", "installer"), "utf8")).toBe(
      "stub-binary",
    );
    expect(await readFile(join(tarOutDir, "README.txt"), "utf8")).toBe(
      linuxReadme,
    );

    const srcZip = join(scratch, "in.zip");
    const outZip = join(scratch, "out.zip");
    const exeStub = join(scratch, "Manent-Setup.exe");
    await writeFile(exeStub, "stub-exe");
    // Windows and macOS ship bsdtar. Keep PowerShell for the actual packaging
    // and the independent extraction on Windows, without starting it for fixture setup.
    const tar =
      process.platform === "win32"
        ? join(process.env.SystemRoot ?? "C:\\Windows", "System32", "tar.exe")
        : "tar";
    const zipCreate = Bun.spawnSync(
      process.platform === "win32" || process.platform === "darwin"
        ? [tar, "-a", "-cf", "in.zip", "Manent-Setup.exe"]
        : ["zip", "-j", "-q", "in.zip", "Manent-Setup.exe"],
      { cwd: scratch, env: { ...process.env, COPYFILE_DISABLE: "1" } },
    );
    expect(zipCreate.exitCode).toBe(0);
    expect(Array.from(await Bun.file(srcZip).slice(0, 4).bytes())).toEqual([
      80, 75, 3, 4,
    ]);

    const winReadme = installerReadme(
      "win32",
      "stable",
      "Manent-0.1.2-stable-windows-x64-setup.zip",
    );
    await addReadmeToZip(srcZip, outZip, winReadme);

    const zipOutDir = join(scratch, "zip-out");
    await mkdir(zipOutDir, { recursive: true });
    if (process.platform === "win32") {
      const ps = Bun.which("pwsh") ?? "powershell";
      const zipExtract = Bun.spawnSync(
        [
          ps,
          "-NoProfile",
          "-Command",
          "Expand-Archive -Path $env:SRC -DestinationPath $env:DST -Force",
        ],
        { env: { ...process.env, SRC: outZip, DST: zipOutDir } },
      );
      expect(zipExtract.exitCode).toBe(0);
    } else {
      const zipExtract = Bun.spawnSync([
        "unzip",
        "-q",
        outZip,
        "-d",
        zipOutDir,
      ]);
      expect(zipExtract.exitCode).toBe(0);
    }
    expect(await readFile(join(zipOutDir, "Manent-Setup.exe"), "utf8")).toBe(
      "stub-exe",
    );
    expect(await readFile(join(zipOutDir, "README.txt"), "utf8")).toBe(
      winReadme,
    );
  } finally {
    await rm(scratch, { recursive: true, force: true });
  }
});
