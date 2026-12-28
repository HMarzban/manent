# Getting started

How to run Manent on your own machine and find your way around the demo.

## Install the desktop app

Download the [Stable v0.1.2 installer](https://github.com/HMarzban/manent/releases/tag/v0.1.2) for macOS on Apple Silicon, Windows x64 or Linux x64. Keep a separate copy of important work before upgrading. The installers are unsigned. Follow the checksum and first-open instructions on the release page. You can choose your language and start in a clean workspace without installing Git or Bun.

## What you need to run from source

- [Bun](https://bun.com) 1.4.5, the version CI uses; `make demo` accepts later ones and installs or updates Bun automatically if it is missing or older (along with missing installer tools such as `curl`, `unzip` and `bash` when a supported package manager is available).
- Git, to get the code.
- macOS, Linux or Windows. CI runs the gate, desktop smoke and end-to-end suites across all three; Windows has not yet been tested by hand.
- Chrome 123, Safari 17.5 or Firefox 120, or a later version. The end-to-end tests run in Chromium, Firefox and WebKit.
- `make` is optional. If you already have Bun 1.4.5 or later, every `make` target runs a `bun run` script of the same name, so `bun run demo` does the same as `make demo`.

## Start the demo

```sh
git clone https://github.com/HMarzban/manent.git
cd manent
make demo
```

`make demo`:

1. locates Bun 1.4.5 or later (checking `PATH` and `~/.bun/bin`), and installs or updates Bun (plus missing installer tools such as `curl`, `unzip` and `bash` where a package manager is available) if needed;
2. checks that ports 4747 and 4748 are free;
3. installs the dependencies from the lockfile;
4. builds the web app;
5. creates the demo data in `.manent-demo/` (the demo people and their workspaces);
6. starts the server under a small supervisor, which restarts it if it stops on its own;
7. opens `http://localhost:4747` in your browser.

To stop it, press Ctrl+C in the terminal, or run `make stop` from another one. `make reset` deletes the demo data and creates it again; see [The demo's data](saving-and-syncing.md#the-demos-data).

To try the Electrobun desktop app against the running demo, open a second terminal and run `make desktop` (or `bun run desktop`); see [Desktop app](../development/desktop.md).

## Choose who you are

![The "Choose who you are" Editorial Studio Desk screen, showing Step 1's five-language strip, Step 2's six demo people, the live script desk preview, the capabilities ledger, and the Light and Dark theme switch](../images/choose-who-you-are.png)

Choose your language first. To write locally without demo controls, select **Start in a clean workspace**. To explore a sample, select **Start live tour**. To try different roles, pick a person below those actions.

The demo has no passwords. Anyone who can reach it can choose a person. Use sample material on a trusted network.

| Person     | As the chooser shows it                                | Workspaces                                                 |
| ---------- | ------------------------------------------------------ | ---------------------------------------------------------- |
| Dana Reyes | Showrunner, workspace owner                            | Writers' room, Lanternfield Studios, active native studio¹ |
| Sam Okafor | Staff writer, editor                                   | Sam's desk, Writers' room, active native studio¹           |
| Priya Nair | Script coordinator, editor with production permissions | Writers' room, Lanternfield Studios, active native studio¹ |
| Leo Marsh  | Executive, reader and commenter                        | Writers' room, active native studio¹                       |
| Ana Costa  | News producer, editor of rundowns                      | Writers' room, active native studio¹                       |
| You        | A new person with an empty workspace                   | Your desk                                                  |

¹ When you pick **العربية**, **فارسی**, **Français** or **Español** in Step 1, Manent seeds and opens that language's five-project native studio (**استوديو الخليج**, **استودیو نگارش**, **Atelier Scénario** or **Estudio Guion**) on demand while keeping English workspaces available in the grouped workspace switcher. **You** always opens an empty local **Your desk** in your chosen language.

**You** is not signed in, so nothing You writes is sent to the server; choose anyone else to see syncing.

For a guided, zero-keyboard walkthrough of the studio, click **Start live tour** above the people. Manent signs in as Sam and launches an 11-chapter live tour across real scripts, the Library, the writers' room, the Series Board, locked production pages, Version history, Book publishing, broadcast rundowns and prompter, Game Script & Ink, offline long-form editing and studio themes.

**Start in a clean workspace** removes the Demo bar, the Tour and demo commands, opens an empty local **Your desk** Library without creating a placeholder script, remembers your choice across reloads, new tabs and desktop restarts, and shields your local scripts from demo resets. Your existing scripts in **You** are kept untouched, and you can turn Demo and Tour back on at any time from **Preferences → This browser** (**This device** in the desktop app) or **Preferences → Account**.

The Editorial Studio Desk pairs two balanced columns: on the left, **Step 1 (Language)** presents a full-width five-segment native-autonym strip (**English**, **العربية**, **فارسی**, **Français**, **Español**, with reading-direction arrow-key navigation) above the local workspace and tour actions, then **Step 2 (Pick a person)**; on the right, the sticky live desk view shows the active studio badge, a live miniature script folio that updates as you hover or move keyboard focus across the person cards, and the three-row capabilities ledger with its `8 formats · 5 languages · 3 calendars · 24 themes` spec bar beneath it. Picking a non-English language in Step 1 updates the live folio preview immediately and opens that language's native five-project demo studio (**استوديو الخليج**, **استودیو نگارش**, **Atelier Scénario** or **Estudio Guion**, seeded on demand in under a second while keeping English workspaces untouched and each browser tab isolated in its own language). Switch **Light** / **Dark** themes from the top masthead before signing in, switch languages later in **Preferences → Language** (keeping open work intact with a one-click banner to open the matching language studio; see [Preferences and accessibility](preferences-and-accessibility.md#language)), or use the footer cards to get the desktop app, install Manent as an offline web app, or open the public repository on GitHub.

On a first visit in a browser on a secure address (`localhost` or HTTPS), a quiet **Offline status** card appears at the bottom left while Manent prepares offline tools in the background, confirms **Ready offline** once complete, and stays silent on later visits.

Online, each browser tab is its own person, so two tabs can be two people: a new online tab asks who you are before it shows anything, even when it opens on a script's address, and then goes on to that address. When you relaunch offline or open Manent as an installed standalone web app, it restores your last active person automatically so you can go straight back to your cached Library and scripts. Switch person or open **Preferences** at any time from your avatar at the top right of any screen, or from the persona chip in the demo bar (for example **Sam · Writer**).

## The demo bar

An archival stone bar labelled **Demo** with a brass top proof edge sits at the top of every screen, adapting automatically across Light, Dark and all 24 studio themes (and staying visible on the Prompter screen whenever the live tour is active). Its controls fall into three zones:

- **Tour navigation (`Tour · 0/11`, `Start tour`, `Prev` / `Next` / `Restart`, and playback):** If you sign in directly through a person card, the bar starts quietly in exploring mode (`Tour · 0/11` and **Start tour**). Once the live tour is active, step through chapters with **Prev** and **Next** (or **Restart** on Chapter 11), use the transport button (**Pause**, **Resume** or **Replay**) beside **Next**, or click the chapter pill (`01/11 · Pages as they print`, and so on) to jump to any of the 11 chapters across **Craft & Room**, **Formats & Broadcast** and **Scale & Studio**, replay the current chapter, or open **All 93 checks…**.
- **Persona cue and live caption:** Your compact avatar and role chip (for example **Sam · Writer**) switches who this tab is in place, opens a second companion window as another writer in one click, or copies a clean companion link (**Copy link**) to paste into a private/incognito window or a second browser with its own session so you can watch live cursors and changes merge side by side. Beside it, a single-line caption narrates each chapter live — and switches to **Paused — your turn** (with **Resume** and **Next**) the moment you click, scroll or type on the page so you can take over freely without losing your edits or cluttering your Undo history.
- **Connection pill & live timings (`Online` / `Offline` & `Live` pill):** A one-click status pill shows your current connection (**Online**) and switches straight to **Offline** on click (or back to **Online** to reconnect). Beside it, **Live** shows keystroke latency on the bar and opens **Online / Offline / Slow** alongside live keystroke, pagination, sync and document-size measurements (which stay active offline). Whenever the server is stopped, an inline **Start the server** recovery pill replaces the timings readout. See [Saving and syncing](saving-and-syncing.md#working-without-a-connection).
- **Writers shortcut and `Controls`:** On wider screens, a **Writers** pill toggles 5 simulated writers on an open script in one click. **Controls** opens three clearly scoped bands that stay live even mid-chapter without triggering takeover: **01 · This window** (**Online / Offline / Slow**, **Theme & polarity** Light/Dark + quick studio palettes + **All 24…** — your chosen Light or Dark theme stays steady across chapter person switches and restores cleanly after Chapter 11 — **Playback** speed `0.75×` / `1×` / `1.5×` and **Auto-advance chapters**, and **Open second window as …** beside **Copy link**), **02 · This script** (the inline `1 · 5 · 20` **Add writers** slider, or **Jump to Ch. 3 Writers' room** when no script is open), and **03 · Every window** (**Stop the server** and **Reset**, clearly marked as affecting every open tab and desktop window), plus a **Start in a clean workspace** button at the bottom.
- **Hide demo bar:** Collapses the bar into a quiet top-centre restore tab until you expand it (expanding automatically for `F6`, Tour highlights or offline, slow and stopped states).

## The Library

The Library lists the projects of one workspace. Choose the workspace from the menu at the top left. Each demo person belongs to one or more workspaces, such as a personal desk, a writers' room or a studio.

- **New script** makes a film project with one empty script and opens it.
- **Import…** uses the selected studio or your Private folder. Check the destination before choosing a file. Import makes a script from a Final Draft, Fountain, text-based PDF, Word (`.docx`), Markdown (`.md`) or plain-text file; see [Import a script](export-and-print.md#import-a-script).
- **New project** offers Film, Series, Show, News, Podcast, Book, Game and Stage play. Each kind starts with one script in its own format: Film and Series as a screenplay, Show, News and Podcast as Variety, Book as a manuscript, Game as Game Script and Stage play as a stage play. Change the format in **Details → Script**, under Script settings.
- **Search, folders, Favourites, Private and Trash.** Search every script in the workspace from the top bar (with `type:`, `folder:`, `after:`, `before:`, quoted phrases and Arabic and Persian script normalisation, plus offline full-text search in the desktop app), organise projects into nested folders by dragging them onto folders in the sidebar or choosing **Move to folder** (with **Undo**), mark personal **Favourites**, keep personal drafts in **Private**, and restore deleted scripts from **Trash** within 30 days.

The Library is kept like a script, on the device and on the server, so it is still there after a reload and in another browser you sign in from. While you are online, the Library fetches each script that is not on this device yet, and the row opens on a click. Offline, such a row says "Not on this device" and does not open until the connection is back.

Every workspace but Your desk starts with seeded projects, nested folders (`Scripted` › `Features`, `Series`, `Books & Stage` and `Broadcast` › `Daily & Live`, `Audio` in Writers' room, plus studio subfolders in Lanternfield Studios and in each non-English demo studio), role-specific **Favourites**, personal **Private** drafts across all five registered people and recoverable **Trash**. Writers' room showcases all eight project kinds and all eight formats on first load — including _The Salt Almanac_ (Book showcasing cover & front/back matter, epigraph, subheading, drop cap, chapter target, footnote and an inline tide plate), _Pier Four at Low Water_ (Stage play), _Platform Two_ (Multi-camera series with Board and Trash), _Tin Boat_ (Animation with a `Record draft` ready for Pickup lines CSV and an inline storyboard frame), _The Harbour Tape_ (Podcast timing), live broadcast chyrons and reusable Show and News templates. Lanternfield Studios holds forty-one projects across all eight kinds, written after the demo opens; until they are all there, the workspace menu says how many are ready. When you sign in under Arabic, Persian, French or Spanish, Manent lazily seeds and opens that language's dedicated five-project studio (**استوديو الخليج**, **استودیو نگارش**, **Atelier Scénario** or **Estudio Guion**) and groups it first in the workspace switcher.

## The Tour

Click **Start live tour** on the opening screen — or **Start tour** in the demo bar — to watch 11 live chapters move across Manent's real editor, CRDT sync, page engines and players without needing to type anything:

- **Craft & Room:** 01 Pages as they print · 02 Organise your studio · 03 Writers' room, live · 04 Series Board & outlines · 05 Page locks & revisions · 06 Version history & diffs.
- **Formats & Broadcast:** 07 Book publishing studio · 08 Broadcast & live prompter · 09 Game script & live Ink.
- **Scale & Studio:** 10 Offline & long manuscripts (opening Lanternfield Studios' 2,000-page manuscript directly once ready, or falling back immediately to Sam's 291-page manuscript with a one-click **Open long book (2,000 pages)** upgrade while background seeding finishes) · 11 Commands & 24 themes.

Step backwards or forwards with **Prev** and **Next**, jump to any chapter from the chapter pill, or click, scroll or type anywhere on the canvas to pause for **Your turn** (`Paused — your turn`). Any edits you make while exploring stay untouched when you click **Resume** or move to another chapter, and scripted tour edits never enter your Undo history. You can also flip **Controls** mid-chapter (Offline, simulated writers, server stop/start, second window, studio themes, `0.75×` / `1×` / `1.5×` playback speed, or **Auto-advance chapters**) to test Manent live while a chapter runs.

For a hands-on feature checklist, open the chapter menu in the demo bar and choose **All 93 checks…** to open the full Tour side drawer covering all 93 active scenarios across seven curated story tracks (plus desktop-specific scenarios when running the desktop app). Selecting any step scrolls the exact target line or control into view with a Studio Ochre spotlight and directional cue (`Put caret here`, `Type here`, `Click here`, `Toggle here`, or `Look here`), and a scenario is shown only once its behaviour works in this build. To hide the Demo bar and Tour altogether and work in a quiet empty Library, use **Start in a clean workspace** on the opening screen or at the bottom of **Controls**.

## Try a reader PDF

Download [The Last Ferry](../../site/sample.fountain) and keep the original. In a clean workspace, choose **Import…**. Once **Ready offline** appears, disconnect and replace “Five minutes.” with “Two minutes.” Wait for **Saved**, reopen the script offline, then choose **Export… → Clean PDF**. For this exercise leave out the title page. Compare the last exchange and final action with the [revised reader PDF](../../site/sample.pdf). Other scripts can repaginate on import.

## What to try

1. Click **Start live tour** on the opening screen to step through all 11 studio chapters with **Prev** and **Next**, or choose any person except **You** and click **New script**.
2. Click the page, type `INT. LIGHTHOUSE - NIGHT`, press Escape to close the list of headings, then Enter. Type a line of action, press Tab, type a name, press Enter and type what they say. See [Writing a script](writing.md).
3. Watch the status beside the title: **Saved** as you type, then **Synced**.
4. Open **Controls** in the demo bar, click **Stop the server** and keep typing. The status says "Can't reach Manent, 1 waiting". Click the pinned **Start the server** button on the bar; after a few seconds it says **Synced** again.
5. Open your persona chip in the demo bar (for example **Sam · Writer**) and click **Open second window as …** (also available inside **Controls**). The same script opens in a companion window as another writer with live cursors drawn by name, and changes in either window merge immediately. See [Working together](working-together.md).
6. Open the command palette with Ctrl+K (⌘K on a Mac), type "Export" and press Enter. The Export screen opens; click **Export 1 file** to save the script as a PDF. See [Export and print](export-and-print.md).

## Let a second machine join

```sh
make demo LAN=1
```

The server then also listens on one private address of your machine (in 10.0.0.0/8, 172.16.0.0/12 or 192.168.0.0/16) and prints it as "On your network: …". It refuses a public address, because the demo has no passwords. Use it only on a network you trust.

A browser keeps Manent's offline copy of the app only on a secure address. `localhost` is one; a private address over plain HTTP is not, so the second machine needs the server to stay reachable.

## Change the ports or the data folder

`make demo` takes no options, but the script behind it does:

```sh
bun tools/demo/cli.ts demo --port 4800 --control-port 4801 --data-dir .manent-demo/second --no-open
```

| Option                | Default         | What it sets                                               |
| --------------------- | --------------- | ---------------------------------------------------------- |
| `--port`              | 4747            | The address of the app                                     |
| `--control-port`      | 4748            | The supervisor that the demo bar's buttons talk to         |
| `--data-dir`          | `.manent-demo/` | Where the demo data, the session key and the run file live |
| `--no-open`           | opens a browser | Leaves the browser closed                                  |
| `--lan`, `--lan-host` | off             | The same as `LAN=1`; `--lan-host` names the address        |

Stop it with `bun tools/demo/cli.ts stop --data-dir <the same folder>`.

## If something goes wrong

- **"Manent needs Bun 1.4.5 or later (found …)."** Run `make demo` to install or update Bun automatically, or install it with the command it prints and run `make demo` again.
- **"Port 4747 is in use."** Another demo may still be running. Run `make stop`, or stop whatever holds the port.
- **"Manent is already running at …"** `make demo` found a demo that is still running and opened it, without building the web app again. After a change to the code, run `make stop` and then `make demo`.
- **"The packages could not be installed."** The lines above it say why; most often there is no network. Run `make demo` again once it is back.
- **"The web app could not be built."** The lines above it say why. On a fresh clone this is a bug: please [open an issue](https://github.com/HMarzban/manent/issues).
- **"No private network address was found on this machine."** `LAN=1` needs a private network address. Connect to the network, or name the address with `--lan-host`.
- **"Can't reach Manent. Start the server, then choose again."** The server is stopped. Click **Start the server** in the demo bar, or run `make demo` again.
- **"The demo is not running. Run make demo again."** The supervisor has gone. Run `make demo`.
- **"Couldn't load this screen. Your work is unaffected."** Click **Reload**. If the same screen comes back, open `http://localhost:4747/choose` and choose your person again.
- **The browser did not open.** Open `http://localhost:4747` yourself.
