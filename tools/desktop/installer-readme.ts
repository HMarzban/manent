// Generates concise first-launch README.txt guides for Windows and Linux installers and embeds them into archives.
import {
  copyFile,
  mkdir,
  mkdtemp,
  readdir,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

/** Plain-text first-launch guide bundled at the root of Windows .zip and Linux .tar.gz installers. */
export function installerReadme(
  ...[system, channel, filename]:
    | [system: "win32", channel: "stable" | "canary", filename: string]
    | [system: "linux", channel: "stable" | "canary"]
): string {
  const name = channel === "canary" ? "Manent Canary" : "Manent";
  const title =
    name + (system === "win32" ? " Desktop (Windows)" : " Desktop (Linux)");
  const header = [
    title,
    "=".repeat(title.length),
    "",
    "This build is unsigned. Check the archive against SHA256SUMS.txt from",
    "the same release. Only continue if you trust the source and the hash",
    "matches. Keep a separate copy of your work before changing versions.",
    "",
  ];
  const open = [
    "",
    "Use File -> Open... or drop a script file onto the Manent window.",
    "",
  ];
  if (system === "win32") {
    return [
      ...header,
      "In PowerShell, from the folder containing the ZIP, run",
      "  Get-FileHash .\\" + filename + " -Algorithm SHA256",
      ...(channel === "stable"
        ? [
            "If you downloaded Manent-windows-x64-setup.zip, use that name instead.",
          ]
        : []),
      "",
      "1. Extract all files from this archive before running Setup.",
      "2. Double-click the Setup installer (.exe).",
      '3. If you see "Windows protected your PC", review "More info" before',
      '   choosing "Run anyway".',
      "4. Launch " + name + " from the Start menu.",
      ...open,
    ].join("\r\n");
  }
  return [
    ...header,
    "From the folder containing the archive and checksum file, run",
    "  sha256sum -c SHA256SUMS.txt --ignore-missing",
    "",
    "1. Install the required libraries (Debian / Ubuntu).",
    "   sudo apt-get install libgtk-3-0 libwebkit2gtk-4.1-0 libayatana-appindicator3-1",
    "2. Extract this archive and run the installer executable inside it.",
    "3. Open " + name + " from your application launcher.",
    ...open,
  ].join("\n");
}

async function runArchiveCmd(
  cmd: string[],
  options?: {
    cwd?: string;
    env?: Record<string, string | undefined>;
  },
): Promise<void> {
  const proc = Bun.spawn(cmd, {
    cwd: options?.cwd,
    env:
      options?.env === undefined
        ? process.env
        : { ...process.env, ...options.env },
    stdout: "ignore",
    stderr: "pipe",
  });
  const stderr = await new Response(proc.stderr).text();
  const code = await proc.exited;
  if (code !== 0)
    throw new Error(`${cmd[0]} exited with ${code}: ${stderr.trim()}`);
}

/** Copies a Windows installer .zip and inserts README.txt at its archive root without recompressing existing entries. */
export async function addReadmeToZip(
  sourceZip: string,
  outputZip: string,
  readmeText: string,
): Promise<void> {
  const scratch = await mkdtemp(join(tmpdir(), "manent-zip-readme-"));
  try {
    const stagedZip = join(scratch, "staged.zip");
    const readmePath = join(scratch, "README.txt");
    await copyFile(resolve(sourceZip), stagedZip);
    await writeFile(readmePath, readmeText, "utf8");

    if (process.platform === "win32") {
      const script = [
        "Add-Type -AssemblyName System.IO.Compression.FileSystem",
        "$zip = [System.IO.Compression.ZipFile]::Open($env:MANENT_ZIP, [System.IO.Compression.ZipArchiveMode]::Update)",
        "try {",
        "  $existing = $zip.GetEntry('README.txt')",
        "  if ($existing) { $existing.Delete() }",
        "  [void][System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $env:MANENT_README, 'README.txt')",
        "} finally {",
        "  $zip.Dispose()",
        "}",
      ].join("; ");
      const ps = Bun.which("pwsh") ?? "powershell";
      await runArchiveCmd([ps, "-NoProfile", "-Command", script], {
        env: {
          MANENT_ZIP: stagedZip,
          MANENT_README: readmePath,
        },
      });
    } else {
      await runArchiveCmd(["zip", "-j", "-q", stagedZip, readmePath]);
    }
    await copyFile(stagedZip, resolve(outputZip));
  } finally {
    await rm(scratch, { recursive: true, force: true });
  }
}

/** Repacks a Linux installer .tar.gz with README.txt added alongside its top-level entries. */
export async function addReadmeToTarGz(
  sourceTarGz: string,
  outputTarGz: string,
  readmeText: string,
): Promise<void> {
  const scratch = await mkdtemp(join(tmpdir(), "manent-tar-readme-"));
  try {
    const stage = join(scratch, "stage");
    await mkdir(stage, { recursive: true });
    // Stage inside scratch with relative paths so MSYS/GNU tar on Windows never treats a drive letter as a remote host.
    await copyFile(resolve(sourceTarGz), join(scratch, "in.tar.gz"));
    await runArchiveCmd(["tar", "-xzf", "in.tar.gz", "-C", "stage"], {
      cwd: scratch,
    });
    await writeFile(join(stage, "README.txt"), readmeText, "utf8");
    const entries = (await readdir(stage)).toSorted();
    await runArchiveCmd(
      ["tar", "-czf", "staged.tar.gz", "-C", "stage", ...entries],
      { cwd: scratch, env: { COPYFILE_DISABLE: "1" } },
    );
    await copyFile(join(scratch, "staged.tar.gz"), resolve(outputTarGz));
  } finally {
    await rm(scratch, { recursive: true, force: true });
  }
}
