// The application menu: drawn from the page's model, and each click sent back to the page as its command.
import type { LocaleId } from "@manent/i18n";
import type { NativeMenu, ShellMessage } from "@manent/sync-protocol";
import { ABOUT_ACTION, menuTemplate } from "../menu-template.ts";
import type { MenuEntry } from "../menu-template.ts";
import { ApplicationMenu } from "./sdk.ts";
import type { ApplicationMenuItemConfig } from "./sdk.ts";

export interface NativeMenuHandle {
  draw(menus: readonly NativeMenu[] | null): void;
  setLocale(locale: LocaleId): void;
}

function toItem({
  type,
  submenu,
  ...fields
}: MenuEntry): ApplicationMenuItemConfig {
  if (type === "separator") return { type };
  return submenu === undefined
    ? fields
    : { ...fields, submenu: submenu.map(toItem) };
}

/** The command a click names; null for an event of another shape. */
function clicked(event: unknown): string | null {
  if (typeof event !== "object" || event === null || !("data" in event))
    return null;
  const { data } = event;
  if (typeof data !== "object" || data === null || !("action" in data))
    return null;
  return typeof data.action === "string" && data.action !== ""
    ? data.action
    : null;
}

/** Sets the fixed menu at once; each `draw` replaces the whole menu, and `setLocale` redraws using cached `lastMenus`. */
export function createNativeMenu(options: {
  platform: "mac" | "windows";
  locale?: LocaleId;
  send(message: ShellMessage): void;
  onAbout?: () => void;
}): NativeMenuHandle {
  let activeLocale: LocaleId = options.locale ?? "en";
  let lastMenus: readonly NativeMenu[] | null = null;
  const render = (): void => {
    ApplicationMenu.setApplicationMenu(
      menuTemplate(lastMenus, options.platform, activeLocale).map(toItem),
    );
  };
  const draw = (menus: readonly NativeMenu[] | null): void => {
    lastMenus = menus;
    render();
  };
  const setLocale = (locale: LocaleId): void => {
    if (locale === activeLocale) return;
    activeLocale = locale;
    render();
  };
  ApplicationMenu.on("application-menu-clicked", (event: unknown) => {
    const id = clicked(event);
    if (id === null) return;
    if (id === ABOUT_ACTION) {
      options.onAbout?.();
      return;
    }
    options.send({ v: 1, t: "menu_command", id });
  });
  render();
  return { draw, setLocale };
}
