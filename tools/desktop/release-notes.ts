// The archive name in the instructions comes from the same rule as the installer.
import { INSTALLER_NAMES } from "./package-dmg.ts";
import type { InstallerChannel } from "./package-dmg.ts";

const patchNotes = `## What changed in 0.1.2

- Choose English, Arabic, Persian, French or Spanish before you explore a sample studio or start with an empty Library.
- Review the title page and credits before sharing a screenplay PDF. You can also leave the credits out.
- A desktop project export can include local scripts and available named drafts offline. Check the list of omitted items. A project export does not restore a whole workspace.
- If Manent cannot find a recorded data folder, it stops before opening a new one in its place.

For Arabic and Persian books, write in Reflow and export to Word or EPUB. Exact right-to-left print and PDF layout is still pending.

`;

export function releaseNotes(
  version: string,
  channel: InstallerChannel,
): string {
  const zip = INSTALLER_NAMES.win32(version, channel, "x64");
  const canary = channel === "canary";
  return `# Manent ${version} · ${canary ? "Canary" : "Stable"}

${canary ? "This is a preview. Use a copy of your work.\n\n" : ""}${version === "0.1.2" ? patchNotes : ""}## Before you open the installer

The app, installers and updates are unsigned. Download your installer and \`SHA256SUMS.txt\` from this release into one folder. Run the command there and check that the line for your download matches. Stop if the file is missing or the numbers differ.

- macOS: \`shasum -a 256 -c SHA256SUMS.txt --ignore-missing\`
- Windows: \`Get-FileHash .\\${zip} -Algorithm SHA256\` in PowerShell. Compare the result with the entry for the same filename in \`SHA256SUMS.txt\`.${canary ? "" : " If you downloaded the shorter filename from the site, use `Manent-windows-x64-setup.zip` in the command instead."}
- Linux: \`sha256sum -c SHA256SUMS.txt --ignore-missing\`

## First launch

Only continue if you trust the source. Keep a separate copy of important work before changing versions.

- macOS: on Apple Silicon, open the disk image and drag Manent into Applications first. Eject the image and open the app from Applications. If macOS cannot check the app, review the warning in System Settings → Privacy & Security before choosing Open Anyway.
- Windows: on x64, extract the ZIP before running Setup. If Windows shows “Windows protected your PC”, review More info before choosing Run anyway.
- Linux: on x64, install GTK 3, WebKitGTK 4.1 and the Ayatana app-indicator library. Extract the archive and run \`installer\`.

On macOS a manent:// link opens the script. On Windows and Linux use File → Open… or drop a file on the window. The desktop app keeps scripts outside the installation and applies downloaded updates when you restart.

The licences of the software Manent includes are in THIRD-PARTY-NOTICES.txt inside the app.`;
}

if (import.meta.main) {
  const { MANENT_VERSION: version, CHANNEL: channel } = process.env;
  if (!version || (channel !== "stable" && channel !== "canary"))
    throw new RangeError("expected a release version and channel");
  await Bun.write("release-notes.md", releaseNotes(version, channel));
}
