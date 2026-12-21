# Saving and syncing

Manent saves every change on your device first and sends it to the server when it can. You do not save by hand, and work done without a connection is kept. This page explains what the status beside a script's title tells you.

## The status

The status has two parts, separated by a dot: where your work is on this device, then where it is on the server.

```text
Saved · Synced
```

**On this device**

| Status                   | Meaning                                                       |
| ------------------------ | ------------------------------------------------------------- |
| Saving…                  | Wait for **Saved** before reloading or closing the script.    |
| Saved                    | The device has stored every change.                           |
| Not saved on this device | The browser refused to store the last changes. Export a copy. |

**On the server**

| Status                               | Meaning                                                                                               |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| Synced                               | The server has stored your edits and this window has applied the changes it has received.             |
| Synced, 2 to review                  | Every change is on the server, and two passages wait for you in **To review**.                        |
| Syncing…                             | Changes are on their way.                                                                             |
| Can't reach Manent, 3 waiting        | The server does not answer. Three changes wait on this device and are sent when it answers.           |
| Offline, 3 waiting                   | The browser has no network. After a day it says since when, for example "Offline since Mon 14:10".    |
| Sign in to sync                      | You are not signed in, so nothing is sent.                                                            |
| Only in this browser — not backed up | This script has never reached the server. It cannot be opened anywhere else.                          |
| On this device only                  | The same, in the desktop app.                                                                         |
| Server out of date                   | The server runs an older Manent than this app needs. Changes stay on this device until it is updated. |
| Update Manent to sync                | This app is older than the server accepts. Changes stay on this device until you update.              |
| Access removed                       | You can no longer change this script. Changes not yet sent are counted: "Access removed, 2 not sent". |
| Deleted                              | The script was deleted. Changes not yet sent are counted: "Deleted, 2 not sent".                      |

These statuses take the place of both parts:

| Status                                    | Meaning                                                                         |
| ----------------------------------------- | ------------------------------------------------------------------------------- |
| View only                                 | You can read this script but not change it.                                     |
| Read-only — update Manent to edit         | The script was written by a newer Manent. You can read it; update to change it. |
| Can't save on this device — export a copy | The browser cannot store changes and there is no connection. Export a copy now. |

**Synced** waits two seconds after activity settles. Another window may still be sending changes. If you expect a particular edit, check that it appears before exporting.

Click the status to open the **Sync centre**. It says what is waiting, scene by scene ("Sc. 12 · 3 waiting"), lists what each reconnection synced, and offers **Export a copy**.

## Working without a connection

Keep writing. Each change is stored on your device as you type, and the status counts how many changes wait. When the server answers again, Manent sends them in order and the status returns to **Synced**.

In the demo, click the one-click **Online** / **Offline** pill in the demo bar (or open **Live** or **Controls → 01 · This window**) to switch this tab's **Connection**. **Offline** cuts this tab's connection while the status says "Offline, 1 waiting" as you type; **Slow** holds back everything the tab sends and receives by a second and a half; **Online** connects again and a short message says what was synced ("1 change synced"). Local typing and pagination timings stay live throughout.

Open **Controls → 03 · Every window** and choose **Stop the server** to stop the server for every tab at once; [What to try](getting-started.md#what-to-try) walks through it. While the server is stopped, a one-click **Start the server** pill stays pinned directly on the bar, so start it again before you reload.

## When two copies changed

Changes made in two places, by two tabs, two devices or two people, are merged; neither copy overwrites the other. After a reconnection a short message says what happened, for example "4 changes synced · 1 passage overlaps — review". If the server refuses changes outright, Manent reloads the script and merges your waiting changes back in block by block. Text that cannot be placed anywhere is not dropped: it is kept in "Recovered text".

Each passage that two wordings compete for is listed under **To review** at the top of **Version history** ("Sc. 12 · you and Dana Reyes both changed this"), and a bar in the margin marks it on the page; a quiet dot appears on the top-bar **History** button beside **Share** while anything awaits review. Choose **Keep as merged**, **Use mine** or the other person's wording; Undo takes the choice back. When a passage reached the server twice, as two copies, it is listed the same way: choosing a wording keeps one copy, with that wording, where the earlier copy stood, and **Keep as merged** keeps both. Recovered text is listed there too, and can be put back into the script.

## Versions

Manent keeps versions of a script as you work, on the device and on the server. **Mark a version** (Ctrl+S, ⌘S on a Mac) keeps one now and says "Saved by you."; **Name this draft…** (Ctrl+Shift+S) keeps one under a name, such as "Second draft".

A local script restore must save **Before restore** before replacing any text. If the device cannot keep the copy or the script changes while saving, the restore stops. Keep the original open, export a copy and check available space. A rundown needs a connection to save, name or restore a version.

When you mark or name a shared draft, let pending edits reach the server. If the text changes while you wait, check the current wording and try again. If a restore reply goes missing, Manent retries for a short time. If the outcome remains uncertain, check History and the current text before trying again.

An export or a print also keeps a version. Click the **History** button beside **Share** in the title bar (Ctrl+Shift+H, ⌘⇧H on a Mac) to open the dedicated read-only **Version history** page. Editing is blocked while you inspect history, and returning puts you straight back where your cursor stood. The right-hand timeline lists versions newest first beneath **Working · Now**, with named drafts marked by a bookmark and versions kept only on this device marked "On this device"; switch between **All** and **Drafts only** to focus on named drafts. It also lists each change to a script setting, with who made it, when and the value it replaced. Choose a version to inspect it:

- **Changes since** shows what changed since that version — **On the page**, lockstep **Side by side**, as **Asterisks only** or **As it was** — without touching the working script. Step through edits with the compact **‹ 1 of N ›** stepper, narrow them by scene or person with **Filter**, or hover the floating **Minimap** spine along the right edge to see changed scenes highlighted in green, filter to **Changed** scenes only and jump straight to any edit in one click.
- **Restore** in the top bar puts the whole script back as that version held it, and **Restore this scene** on a scene menu restores only that scene. The script as it was is kept first as the version "Before restore", so a restore can itself be undone. When someone else restores a version, Manent says so.
- **Who wrote this?** says who wrote the selected text, and when.

## Where your work is kept

**Saved** confirms a device write. **Synced** describes delivery to the server. Neither gives you an independent backup. Keep a separate [project export](export-and-print.md#back-up-and-recover-projects), read the list of omissions and open the exported copy before clearing a browser profile or changing installations. Copying a running server's data directory can produce an inconsistent copy.

- **In the browser:** one local database per person, in the browser's storage for the site. Online, each browser tab is its own person, and two tabs of the same person share one connection to the server; when you relaunch offline or open Manent as an installed standalone web app, Manent restores your last active person automatically so you land straight in your cached Library and scripts.
- **Your Library and preferences** are kept like a script: on the device first, then on the server, so they follow you to another browser. **Preferences → This browser** holds what stays in this browser alone.
- **On the server:** SQLite files in the demo's data folder (`.manent-demo/data/`); see [The demo's data](#the-demos-data).
- **The app itself:** on a first visit the browser installs the app shell and warms offline export, PDF and Ink tools in the background (pausing on Data Saver), showing a quiet **Offline status** card at the bottom left until it confirms **Ready offline** and staying silent on later visits. Browsers keep an offline copy only on a secure address such as `http://localhost` or an HTTPS server; see [Getting started](getting-started.md#let-a-second-machine-join).
- **Installing and updating in the browser:** open **Preferences → This browser** to install Manent as a standalone web app (or add it to the Dock / Home Screen in Safari to avoid seven-day storage clearing), see offline readiness and space used, [back up your cached script projects](export-and-print.md#back-up-and-recover-projects), or check for updates. When a newer build is ready, Manent never interrupts typing; choose **Reload to update** in the status bar or Preferences when ready, or close every Manent tab.

Preferences → This browser also has **Ask the browser to keep it**, which asks the browser not to clear Manent's storage when space runs low.

### When desktop versions have separate folders

If Manent finds a different folder for this version, it shows both paths. **Quit** leaves them alone. Start with the build that last opened the work and export its scripts. **Open this version’s folder** resumes the existing copy for this build. Export that copy to a different place too. Compare the two before combining edits.

On an upgrade, **Copy last used folder** instead migrates a copy of the older folder and keeps the previous destination beside it as `store-<version>.superseded-<time>`. The histories stay separate. To recover that destination, quit Manent and copy the entire data folder somewhere safe. In the copy, give the superseded folder its original `store-<version>` name after moving the existing folder aside. Use a matching build and an isolated profile to open that copy. Keep the originals until you have checked both exports.

## The demo's data

The demo's data is for trying Manent, not for keeping work. `make reset` deletes every script on the server, and so does `make demo` after an update that changes the demo's content: it then says "The demo data came from another build, so it was seeded again." Export anything you want to keep. Manent makes no promise yet that data from one build opens in the next.
