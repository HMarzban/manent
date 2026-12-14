# Export, print and import

A script leaves Manent as a PDF, EPUB 3 (`.epub`, for Books), Word (`.docx`), Markdown (`.md`, for Books), Sides PDF, Final Draft (FDX), Fountain, Game Script line data (JSON or XML), Ink (`.ink` or compiled JSON), CSV or PDF report, rundown export, Project archive zip or on paper, and comes in from FDX, Fountain, text-based PDF, Word (`.docx`), Markdown (`.md`) or plain text. The PDF and the print are drawn from the same page layout you see while you write, so the pages break in the same places.

## Export a file

1. Open the script (or choose **Export…** on a project's row menu in the Library for a **Project archive** zip).
2. Choose **Export…** from **Title ▾** (click the script's title), or open the command palette with Ctrl+K (⌘K on a Mac) and type "Export".
3. The Export screen shows what will go and the pages as they will look. Under **As**, choose the format for that kind of document:
   - **Scripts:** **Clean PDF**, **Sides PDF** (locked scripts, choosing scenes so other scenes' lines are struck through), **FDX**, **Fountain** (with Arabic, Persian, French and Spanish cue recognition), CSV or PDF **Character / Scene / Location reports**, **Game Script JSON** or **XML** line data, and **Animation Pickup lines CSV**. Script PDFs and Report PDFs typeset through bundled **Courier Prime** Latin and Latin-Extended subsets so French narrow non-breaking spaces (`U+202F`) and characters such as `Ÿ` render cleanly rather than falling back to boxes. Inline images and broadcast chyrons render at their chosen line height in PDF and print, round-trip in Project archives, and write cleanly to FDX and Fountain with their cue tags and captions.
   - **Books (Manuscripts):** Preview facing spreads with the **Single | Spread** toggle on Layout Engine 3 books, and choose **Whole book** under **What** when a Book project has multiple parts (added via **Add part** in the Library row menu) to compile every part in Library order into one continuous file. Export as **Clean PDF** (full-page cover, lowercase Roman-numeral front matter and auto-generated Table of Contents, Engine 3 Source Serif 4 trims, mirrored gutters, blind-folio right-hand chapter starts, appended numbered endnotes and back matter), **EPUB 3 (`.epub`)** (cover image, semantic title/copyright/dedication/back-matter pages, ISBN metadata, nested chapter/subheading TOC and landmarks, craft elements, popup footnotes, embedded images, and native right-to-left spine progression with `page-progression-direction="rtl"`, `dir="rtl"` and `xml:lang` such as `ar` or `fa` on RTL manuscripts), **Word (`.docx`)** (front/back matter, Roman/Arabic sections, TOC field with auto-update, `oddPage` chapter breaks, mirrored margins, trims, styles, links, native footnotes, and native right-to-left OOXML with `<w:bidi/>` sections/paragraphs/styles, `<w:rtl/>` runs, `<w:bCs/>`/`<w:iCs/>` complex-script styling, Arabic `ar-SA` and Persian `fa-IR` `w:lang w:bidi` tags and cursive-safe drop-cap suppression), or lossless **Markdown (`.md`)** (YAML front matter, headings, quotes, breaks, inline marks, links, footnotes and back matter).
   - **Ink:** whole-project **`.ink`** source (in Library order) or **compiled Ink JSON**.
   - **Rundowns:** **Rundown PDF** (with selectable columns), **All scripts as one PDF**, **Two-column PDF**, **Prompter text**, **Brackets list** or **Rundown JSON**.
   - **Projects:** **Project archive (`.zip`)** holding every script's FDX, Fountain, named-draft JSON files, cached project images and a manifest.
4. Click **Export 1 file**. Manent saves the file offline on your device and confirms what was exported.

Desktop **Prompter files** folder output writes `run-order.txt` and `NN-<slug>.txt` in UTF-8, Windows-1252, UTF-8 with BOM or Windows-1256 (verified against Manent's own reader only).

If the script holds a character that the script font cannot draw, the **Checks** row of a PDF names it and says that it prints as a box. The page also marks such text while you write. For FDX and Fountain, the **Checks** row names anything the format cannot hold and leaves out of the file.

### Review credits before sharing

For a screenplay with a recognised title page, **Export…** shows the credits under **Title page** for Clean PDF, Fountain and FDX. Check the byline and contact block carefully. FDX uses free-form paragraphs, so suggested fields can need adjustment.

The Clean PDF preview shows up to eight sheets, starting with the title page when included. Use **Edit** to move to the title field. **Save** and **Cancel** return to **Edit**.

- **Include** uses the displayed details for this file. **Edit → Save** stores your changes in the script for later exports.
- **Original** keeps the imported page for the matching source format. This can include older details, even after you save edits.
- **Leave out** omits the title page and uses a neutral file name. It also removes PDF headers and footers or source notes and other retained file details. Read the script itself for names before sharing. Check the final download. Print, revision packets and project archives have separate settings.

## Back up and recover projects

In **Preferences → This browser**, choose **Back up script projects**. In a clean workspace you can do this without signing in. Wait for **Saved** before leaving the script. The browser downloads a ZIP containing a manifest and individual project ZIPs. **Preferences → This device → Export script projects…** on desktop writes a ZIP per completed project into a fresh folder, even on a second attempt that day.

After reopening the desktop app offline, allow time for the local copy to open. A script the app cannot read in full can leave that project out of the export. If the app cannot find its data folder, check that the original drive is connected and the folder is available before opening it again.

The export covers this person’s locally stored script projects, including Private, with available named drafts and cached images. Connect before exporting to include available server drafts beyond those already opened. Other people’s work, outlines, full history and projects containing live rundowns are outside this format. Export each such rundown from its own **Export…** screen and export any linked scripts separately.

1. Check the completion message and open the resulting archives. In the browser, compare `projects` with `expected` in `manifest.json` and check `omittedProjectIds` and `unreadableWorkspaceIds`. An unreadable workspace can contain additional projects.
2. Keep the originals if anything is missing. Reconnect, open the affected workspaces and scripts, wait for saving to finish and repeat the export. Keep the earlier copy until you have checked the new one.
3. To recover a script, unpack the ZIPs and import its FDX or Fountain file into a separate workspace whose members are authorised to read it. Review the [import limits](#import-a-script) first. Check credits and pagination. Keep the draft JSON and image files alongside it. Importing a script does not recreate version history, sharing settings or a complete workspace.

## Print

Choose **Print…** from **Title ▾** or press Ctrl+P (⌘P). The Print screen says how many pages will print. Manent prepares the pages ("Preparing 12 pages…") and then opens the browser's print dialog.

On the **Series Board**, click **Print board**, choose **Print board** from the command palette, or press Ctrl+P (⌘P) to print a landscape archival wall-board sheet with the season masthead and unclipped beat cards.

## Import a script

> [!WARNING]
> In this source build, importing from **Private** or from a script in Private can create a project in a shared studio. Other members may be able to read and edit it. Use a non-sensitive sample to check where files appear. Keep confidential work out of shared installations.
>
> Before opening, dropping or importing a file, check the person and studio in the Library. Keep both unchanged until the script opens. If either changes during loading, check where the file appeared before editing or importing again.

Choose **Import…** in the Library or from the command palette, or drop a file anywhere on the window. Manent opens `.fdx`, `.fountain`, text-based `.pdf`, Word (`.docx`), Markdown (`.md`) and plain-text files of up to 32 MB offline, normally as a new script (auto-creating a **Book** project for `.md` and manuscript `.docx` files), and says what came in: "Imported '<title>': 12 pages, 30 scenes, 4 notes."

- **From Final Draft**, the script keeps its elements, dual dialogue and notes, and its revision marks come in as marked by hand. A file whose page numbers were locked in Final Draft is locked the same way, with its pages starting where Final Draft started them, once the script has synced. The page count can still differ from Final Draft's. The original title page remains available through **Original** on FDX export.
- **From Fountain**, the elements, dual dialogue, notes and sections come in. Choose **Original** to retain the imported title page on Fountain export.
- **From PDF, Word (`.docx`) or plain text**, Manent reads text-based scripts directly in the browser or desktop app and reports anything it could not place in the summary line. Importing a right-to-left Word (`.docx`) document carrying OOXML `<w:bidi/>` metadata preserves its direction (`script.direction = "rtl"`) for lossless round-trip editing and export.
- **Details → Import** says which file the script came from, when, and what came in but is not shown.
- **The same file again** can reopen an earlier copy from another studio. Check the project and its sharing settings before editing. When Manent recognises the file it shows the earlier import date ("Opened '<title>', imported on …"), with **Import again as a new script** beside it.

In the desktop app, **Open…** (Ctrl+O, ⌘O on a Mac) and a file opened from the system import the same way.

Fountain or Final Draft text pasted into a script also becomes elements; see [Writing a script](writing.md#paste).

## Issue a revision

Once a script's page numbers are locked for production (see [Working together](working-together.md#production-revisions)), its revisions go out from the Send screen. **Issue Blue…** (named for the active revision's colour) in the state bar or the command palette opens a form with:

- **Checks**, such as "Scene numbers unchanged" and "Locked page numbers intact";
- **What**: the changed pages, or the full draft in that colour;
- **As**: a PDF with asterisks beside changed lines, or a clean PDF, with revised pages tinted if you choose;
- **To**: who receives it;
- **Colour** and **Memo**, and the pages as they will go out, with their revision headers.

Issuing starts the next colour: edits made afterwards are marked in it. **Recall…** withdraws the last revision within a day of its issue and sends a correction with only the pages you choose.

## Limits in this build

- Paginated right-to-left script and book PDF/print output — along with right-spine RTL book facing spreads — arrives in opt-in **Layout Engine v4**. Today, Arabic and Persian scripts draft cleanly in **Reflow view** and export natively to right-to-left **EPUB 3 (`.epub`)**, **Word (`.docx`)** and desktop **Prompter files** (`UTF-8`, `UTF-8 with BOM`, `Windows-1256`).
- Print is not available for Ink scripts; export whole-project `.ink` source or compiled Ink JSON instead.
- Final Draft's older `.fdr` files are not read. Manent says to open one in Final Draft 8 or later, save it as an `.fdx` file and import that.
