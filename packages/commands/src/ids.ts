// The closed lists of screens, panels, panel tabs and surfaces that commands open and run in.

export const SCREEN_IDS = [
  "library",
  "document",
  "preferences",
  "choose",
  "send",
  "project_settings",
  "present",
  "reader",
  "board",
  "workspace_settings",
] as const;
export type ScreenId = (typeof SCREEN_IDS)[number];

export const PANEL_IDS = ["left", "side"] as const;
export type PanelId = (typeof PANEL_IDS)[number];

export const SIDE_TABS = ["history", "details", "tour", "comments"] as const;
export type SideTab = (typeof SIDE_TABS)[number];

export const LEFT_TABS = ["scenes", "pages", "cuts"] as const;
export type LeftTab = (typeof LEFT_TABS)[number];

export const SURFACE_IDS = [
  "library",
  "document",
  "preferences",
  "choose",
  "left_panel",
  "side_panel",
  "palette",
  "sync_centre",
  "workspace_switcher",
  "new_project",
  "title_menu",
  "view_menu",
  "person_menu",
  "consequence_dialog",
  "inline_rename",
  "shortcut_capture",
  "send",
  "version_view",
  "name_field",
  "file_picker",
  "selection_toolbar",
  "comment_popover",
  "alternates_popover",
  "pitch_field",
  "people_list",
  "share_dialog",
  "beside",
  "project_settings",
  "present",
  "reader",
  "name_offer",
  "flag_picker",
  "board",
  "rundown_grid",
  "cell_popover",
  "prompter_files",
  "workspace_settings",
  "save_template_dialog",
] as const;
export type SurfaceId = (typeof SURFACE_IDS)[number];

export const SUBMENU_IDS = [
  "zoom",
  "theme",
  "interface_size",
  "revision_marks",
  "writing",
  "tools",
  "start_from",
  "outline",
] as const;
export type SubmenuId = (typeof SUBMENU_IDS)[number];

const SUBMENU_BY_LABEL: Readonly<Record<string, SubmenuId>> = Object.freeze({
  Zoom: "zoom",
  Theme: "theme",
  "Interface size": "interface_size",
  "Revision marks": "revision_marks",
  Writing: "writing",
  Tools: "tools",
  "Start a … from this…": "start_from",
  Outline: "outline",
});

/** Resolves the canonical `SubmenuId` for a submenu heading, or null when unmapped. */
export function submenuIdFor(submenu: string | null): SubmenuId | null {
  if (submenu === null) return null;
  return SUBMENU_BY_LABEL[submenu] ?? null;
}
