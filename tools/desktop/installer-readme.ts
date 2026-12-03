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
  system: "win32" | "linux",
  channel: "stable" | "canary",
): string {
  const name = channel === "canary" ? "Manent Canary" : "Manent";
  if (system === "win32") {
    const lines = [
      `${name} Desktop (Windows)`,
      "=".repeat(`${name} Desktop (Windows)`.length),
      "",
      "1. Extract all files from this archive before running Setup.",
      "2. Double-click the Setup installer (.exe) to install Manent.",
      "3. Because this build is unsigned, Windows Defender SmartScreen shows",
      '   "Windows protected your PC". Choose "More info", then "Run anyway".',
      "4. Launch Manent from the Start menu. Your scripts are kept outside the app,",
      "   so updates never touch your work.",
      "",
      "Verify this download (optional, PowerShell):",
      "  Get-FileHash .\\Manent-windows-x64-setup.zip -Algorithm SHA256",
      "  Compare the hash with SHA256SUMS.txt on the GitHub release page.",
      "",
      "Opening files:",
      "  Use File -> Open... or drop a script file onto the Manent window.",
      "",
    ];
    return lines.join("\r\n");
  }

  const lines = [
    `${name} Desktop (Linux)`,
    "=".repeat(`${name} Desktop (Linux)`.length),
    "",
    "1. Extract this archive and run the `installer` executable inside it.",
    "2. Required system libraries (Debian / Ubuntu):",
    "   sudo apt-get install libgtk-3-0 libwebkit2gtk-4.1-0 libayatana-appindicator3-1",
    "3. Launch Manent from your application launcher or ~/.local/share/app.manent.desktop/.",
    "   Your scripts are kept outside the app, so updates never touch your work.",
    "",
    "Verify this download (optional):",
    "  sha256sum -c SHA256SUMS.txt --ignore-missing",
    "",
    "Opening files:",
    "  Use File -> Open... or drop a script file onto the Manent window.",
    "",
  ];
  return lines.join("\n");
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
