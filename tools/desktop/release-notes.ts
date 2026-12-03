// The body of every desktop release: what each system shows the first time an unsigned build opens.

export const RELEASE_NOTES = `These builds are unsigned, so your system warns you the first time you open Manent.

macOS: open the disk image and drag Manent into Applications first (do not open it directly inside the disk image), then eject the disk image and launch Manent from Applications. The first time you open it, the system says the app "cannot be opened because Apple cannot check it for malicious software". Open System Settings → Privacy & Security and choose Open Anyway.
Windows: the system shows "Windows protected your PC". Choose More info → Run anyway.
Linux: the system shows nothing. Manent needs GTK 3, WebKitGTK 4.1 and the Ayatana app-indicator library installed.

On macOS, a manent:// link opens its script in the app. On Windows and Linux, links do not open the app: open a file with File → Open… or by dropping it on the window.

Nothing here is signed: not the app, the installers or the update files. Manent updates itself from these releases, checks each download against the checksum published with it, and installs an update only when you start the app. If an update is interrupted, the version you have keeps working, and Manent tries again the next time it starts. Your scripts are kept outside the app, so an update or a return to an older version does not touch them; an older version opens the copy it made before the update.

Verify your download against \`SHA256SUMS.txt\` before opening it:

- macOS: \`shasum -a 256 -c SHA256SUMS.txt --ignore-missing\`
- Linux: \`sha256sum -c SHA256SUMS.txt --ignore-missing\`
- Windows (PowerShell): \`Get-FileHash .\\Manent-windows-x64-setup.zip -Algorithm SHA256\` and compare with \`SHA256SUMS.txt\`

The licences of the software Manent includes are in THIRD-PARTY-NOTICES.txt inside the app.`;
