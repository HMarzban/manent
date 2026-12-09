// The model an in-window menu draws and the desktop shell receives: plain, serialisable data.
import {
  EMPTY_CORE_OVERLAY,
  resolveSettingChoiceLabel,
  resolveSettingLabel,
  resolveSubmenuLabel,
} from "@manent/i18n";
import type { CoreLocaleOverlay } from "@manent/i18n";
import type { MenuId } from "@manent/settings";
import type { Keys } from "./chord.ts";
import type { CommandDefinition, MenuPlacement } from "./define.ts";
import { submenuIdFor } from "./ids.ts";
import type { SubmenuId } from "./ids.ts";
import type { CommandService, CommandState } from "./service.ts";

export interface MenuItemModel {
  id: string;
  /** Evaluated for the menu; under a submenu or toggle, uses the short menu label. */
  label: string;
  enabled: boolean;
  checked: boolean | null;
  keys: Keys;
  nativeRole: "cut" | "copy" | "paste" | "selectAll" | null;
  submenu: string | null;
  /** Stable submenu identifier independent of the active language; present whenever a submenu maps to one. */
  submenuId?: SubmenuId | null;
}

export interface MenuModel {
  menu: MenuId;
  groups: readonly (readonly MenuItemModel[])[];
}

interface Placed {
  def: CommandDefinition;
  at: MenuPlacement;
  state: CommandState;
  submenuId: SubmenuId | null;
}

const SUBMENU_COLON = /^[\s\u00a0\u202f]*:[\s\u00a0\u202f]+/;

// in placement order, each submenu's items moved together to the place of its first
function ordered(placed: readonly Placed[]): readonly Placed[] {
  const slots: Placed[][] = [];
  const runs = new Map<string, Placed[]>();
  for (const item of placed.toSorted((a, b) => a.at.order - b.at.order)) {
    const key = item.submenuId ?? item.at.submenu;
    const run = key === null ? undefined : runs.get(key);
    if (run !== undefined) {
      run.push(item);
      continue;
    }
    const slot = [item];
    if (key !== null) runs.set(key, slot);
    slots.push(slot);
  }
  return slots.flat();
}

function stripSubmenuPrefix(
  label: string,
  localizedSubmenu: string | null,
  englishSubmenu: string | null,
): string {
  for (const heading of [localizedSubmenu, englishSubmenu]) {
    if (heading === null || !label.startsWith(heading)) continue;
    const rest = label.slice(heading.length);
    const match = SUBMENU_COLON.exec(rest);
    if (match !== null) return rest.slice(match[0].length);
  }
  return label;
}

function resolveMenuSubmenu(
  englishSubmenu: string | null,
  submenuId: SubmenuId | null,
  overlay: CoreLocaleOverlay,
): string | null {
  if (englishSubmenu === null) return null;
  if (overlay === EMPTY_CORE_OVERLAY) return englishSubmenu;
  if (submenuId !== null) {
    const direct = overlay.submenus[submenuId];
    if (direct !== undefined) return direct;
    if (submenuId === "theme") {
      return resolveSettingLabel(overlay, "appearance.theme", englishSubmenu);
    }
    if (submenuId === "interface_size") {
      return resolveSettingLabel(
        overlay,
        "device.interfaceSize",
        englishSubmenu,
      );
    }
    return resolveSubmenuLabel(overlay, submenuId, englishSubmenu);
  }
  return overlay.submenus[englishSubmenu] ?? englishSubmenu;
}

function resolveItemLabel(
  def: CommandDefinition,
  state: CommandState,
  localizedSubmenu: string | null,
  englishSubmenu: string | null,
  overlay: CoreLocaleOverlay,
): string {
  if (def.setting !== null) {
    if (def.setting.value === null) {
      const englishMenu =
        typeof def.menuLabel === "string" ? def.menuLabel : state.label;
      return resolveSettingLabel(overlay, def.setting.key, englishMenu);
    }
    const englishMenu =
      typeof def.menuLabel === "string"
        ? def.menuLabel
        : stripSubmenuPrefix(state.label, localizedSubmenu, englishSubmenu);
    return resolveSettingChoiceLabel(
      overlay,
      def.setting.key,
      String(def.setting.value),
      englishMenu,
    );
  }
  if (
    typeof def.menuLabel === "string" &&
    overlay.commands[def.id] === undefined
  ) {
    return def.menuLabel;
  }
  return stripSubmenuPrefix(state.label, localizedSubmenu, englishSubmenu);
}

function itemOf(placed: Placed, overlay: CoreLocaleOverlay): MenuItemModel {
  const { def, at, state, submenuId } = placed;
  const submenu = resolveMenuSubmenu(at.submenu, submenuId, overlay);
  const label = resolveItemLabel(def, state, submenu, at.submenu, overlay);
  return {
    id: def.id,
    label,
    enabled: state.enabled,
    checked: state.checked,
    keys: state.keys,
    nativeRole: null,
    submenu,
    ...(submenuId !== null ? { submenuId } : {}),
  };
}

/**
 * The visible commands placed in `menu`. Groups come in the order their first command appears in `commands`; within a group, items
 * follow their placement order, and the items of one submenu are contiguous, at the place of its first item.
 */
export function menuModel(
  menu: MenuId,
  commands: readonly CommandDefinition[],
  service: CommandService,
  overlay: CoreLocaleOverlay = service.overlay?.() ?? EMPTY_CORE_OVERLAY,
): MenuModel {
  const groups = new Map<string, Placed[]>();
  for (const def of commands) {
    const placements = def.menus.filter((at) => at.menu === menu);
    if (placements.length === 0) continue;
    const state = service.state(def.id);
    if (!state.visible) continue;
    for (const at of placements) {
      const group = groups.get(at.group) ?? [];
      group.push({
        def,
        at,
        state,
        submenuId: at.submenuId ?? submenuIdFor(at.submenu),
      });
      groups.set(at.group, group);
    }
  }
  return {
    menu,
    groups: [...groups.values()].map((group) =>
      ordered(group).map((item) => itemOf(item, overlay)),
    ),
  };
}
