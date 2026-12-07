# Keyboard shortcuts

The default keys. "Ctrl" is ⌘ on a Mac unless a row says otherwise. Every command, with or without a key, is in the command palette (Ctrl+K), and **Preferences → Keyboard** (Ctrl+/) lets you filter commands, view **Custom only** bindings, change any key that is not fixed, or **Reset shortcuts**.

## Anywhere

| Command            | Key                                                    |
| ------------------ | ------------------------------------------------------ |
| Commands (palette) | Ctrl+K                                                 |
| Go to              | Ctrl+G                                                 |
| Preferences        | Ctrl+,                                                 |
| Keyboard shortcuts | Ctrl+/                                                 |
| Next region        | F6                                                     |
| Previous region    | Shift+F6                                               |
| Undo               | Ctrl+Z (fixed)                                         |
| Redo               | ⌘⇧Z on a Mac; Ctrl+Y or Ctrl+Shift+Z elsewhere (fixed) |
| Open…              | Ctrl+O, in the desktop app only                        |

## In a script

| Command          | Key                                   |
| ---------------- | ------------------------------------- |
| Find             | Ctrl+F                                |
| Element picker   | Alt+Enter (⌥↵)                        |
| Scene Heading    | Ctrl+1                                |
| Action           | Ctrl+2                                |
| Character        | Ctrl+3                                |
| Parenthetical    | Ctrl+4                                |
| Dialogue         | Ctrl+5                                |
| Transition       | Ctrl+6                                |
| Shot             | Ctrl+7                                |
| Section          | Ctrl+8                                |
| New Act          | Ctrl+9                                |
| Bold             | Ctrl+B                                |
| Italic           | Ctrl+I                                |
| Underline        | Ctrl+U                                |
| Dual dialogue    | Ctrl+D                                |
| Page break       | Ctrl+Enter                            |
| Mark a version   | Ctrl+S                                |
| Name this draft… | Ctrl+Shift+S                          |
| History          | Ctrl+Shift+H                          |
| Mark revised     | Ctrl+Shift+], in the desktop app only |
| Clear revised    | Ctrl+Shift+[, in the desktop app only |
| Print…           | Ctrl+P                                |
| Next scene       | ⌘⌥↓ on a Mac; no key elsewhere        |
| Previous scene   | ⌘⌥↑ on a Mac; no key elsewhere        |
| Left panel       | ⌘⌥1 on a Mac; no key elsewhere        |
| Side panel       | ⌘⌥2 on a Mac; no key elsewhere        |

Enter, Tab and Shift+Tab move between elements as [Writing a script](writing.md#tab-and-enter) describes. In a **Book (Manuscript)**, `Ctrl+1`–`Ctrl+6` map to **Chapter**, **Body**, **Subheading**, **Epigraph**, **Quote** and **Break** (and the floating Book Format Bar also provides Superscript, Subscript, Footnote, Drop cap / Raised cap / Flush left openings, Colour & Highlight, and Book layout controls). That flow, the keys inside the element picker and the clipboard keys are fixed and the same for everyone.

**Zoom.** In a browser, Ctrl+=, Ctrl+- and Ctrl+0 are left to the browser's own zoom, and the page zooms from **View ▾ → Zoom**. In the desktop app they are Zoom in, Zoom out and Zoom: 100 %.

**International keyboards (AZERTY, Spanish, Arabic and Persian).** Shortcuts stay reliable across non-QWERTY and non-Latin layouts: on French AZERTY keyboards, the top-row `6` key (`-`) does not collide with Zoom out (`Ctrl+-`); bracket shortcuts (`[` and `]`) fall back to physical bracket key positions when a layout maps them to dead or shifted keys (AZERTY, Spanish and Arabic); and on Arabic or Persian keyboards, editor shortcuts and element-picker keys fall back to physical Latin key positions so you can keep writing without switching keyboard layout.

## Command palette

![Manent's smart Command Palette open over a screenplay dialogue line, showing scope filters, Suggested here, Jump to MARA's next line, in-place Settings here switches and Last used](../images/command-palette.png)

Open the command palette with **Ctrl+K** (⌘K on a Mac) from anywhere. Before you type, it adapts to where you are — showing a quiet context caption beside the filter strip (`Library`, `Screenplay · Scene 4`, `Locked · Pink`, `Rundown`, `Version history` and so on) and concise contextual sections bounded to stay easy to scan:

- **Suggested here** surfaces runnable actions for the open screen, document kind, caret position, selection or production lock.
- **Jump to** surfaces up to three direct jumps when relevant: your recent **Continue** scripts from the Library, the current speaker's next line while editing dialogue (when they speak more than once), and active collaborators in the open script.
- **Settings here** surfaces live settings for your current context; pressing **Enter** or clicking a switch flips it in place without closing the palette.
- **Last used** keeps your most-used recent commands on this device (deduplicated against the sections above).
- **Menus** lists the full menu groups; press **Enter** or **→** on a menu to browse inside it, and **←** or **Backspace** on an empty field to return.

Press **Tab** (or **Shift+Tab**) to filter by **All**, **Commands**, **Settings**, **Go to** or **Scripts**, or type a leading prefix shortcut (`>` for Commands, `,` or Arabic `،` for Settings, `#` for Go to, `/` for Scripts). Search is bilingual and autonym-aware: you can type a command, setting or language in your active language, in English, or in its native script (`العربية`, `فارسی`, `Français`, `Español`), matching word starts, apostrophe-free forms (`contd` finds `(CONT'D)`), Arabic and Persian orthographic variants, Arabic/Persian numerals (`٠–٩` / `۰–۹`), multi-word acronyms (`fm` finds `Focus mode`), exact page and scene numbers (`page 12`, `p 12`, `scene 4`, `sc 4`) and common synonyms (`zen`, `sidebar`, `scene numbers`, `checks`, `board`, `preferences keyboard`, `preferences language`).

You can also jump straight to panels, settings panes and numeric figures from the palette:

- **Direct panel and screen jumps:** type **Scenes** (**Chapters** in a manuscript, **Knots** in Ink), **Cuts**, **Details**, **Comments**, **Checks** (opens and expands pre-send Checks in Details), **Board** (on a series episode, keeping the current episode selected), **Keyboard shortcuts** (`preferences keyboard`), or **Preferences: Writing**, **Preferences: Appearance**, **Preferences: Language**, **Preferences: Account** and **Preferences: This browser** (**Preferences: This device** in the desktop app).
- **Inline numeric settings:** run **Lines per page**, **Read rate** or **Target length** — or type a figure straight after the name (`lines 52`, `read rate 12.5`, `target 110`, `lines default`) to pre-fill the inline prompt — with immediate validation, Undo, and empty-submission reset on **Lines per page** and **Target length**. Locked scripts and non-owner project roles explain clearly why a figure cannot change.

**Escape** closes the palette in one press and returns focus to where you were.

## Find and Go to

**Find** (Ctrl+F) opens a floating Find bar in the top-right corner over the page without shifting the script, holding the selected text if there is any. It looks as you type (folding Arabic and Persian orthographic variants and diacritics automatically when searching Arabic or Persian text) and counts the matches ("3 of 17"). Enter goes to the next match and Shift+Enter to the previous one; Escape closes the bar. **Replace** opens a second field with **Replace** and **Replace all**; it is there only for people who can edit the script.

**Go to** (Ctrl+G) opens the command palette on places: the script's scenes ("Sc. 12 · INT. LIGHTHOUSE - NIGHT"), its pages, a character's next line, your scripts and projects, and the people in the script. Type to narrow the list, and Enter goes there.

## Commands with no key

General, End of Act, Emote, Camera, Engine Direction, Strikethrough, All-caps, the text colours and highlights, the alignments, Space before, Ruler, the other zoom commands, Where am I?, Script settings, Rename, Export…, Import…, New script, New project, Library, Sync centre, Switch person, Tour, the version history commands (Changes since, Restore, Restore this scene, Who wrote this? and the rest) and the other production commands. Find them in the palette, or give them a key in Preferences → Keyboard.
