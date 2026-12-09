// An in-window menu, drawn from the menu model: groups, submenus, marks, keys and the reason a choice is unavailable.
import { COMMANDS, menuModel } from "@manent/commands";
import type {
  CommandService,
  MenuItemModel,
  SubmenuId,
} from "@manent/commands";
import type { MenuId, Platform } from "@manent/settings";
import { Fragment, useEffect, useReducer } from "react";
import type { ReactNode } from "react";
import { DropdownMenuSubContent } from "../components/stock-rtl/index.ts";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "../components/stock/dropdown-menu.tsx";
import { Kbd } from "../components/stock/kbd.tsx";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "../components/stock/tooltip.tsx";
import { useI18n, useWords } from "../i18n-react/index.ts";
import {
  CommandMenuIcon,
  isDestructiveCommand,
  isDirectionalIcon,
  submenuIconFor,
} from "./command-icons.tsx";
import { useCommands } from "./commands-context.tsx";
import { keyLabel } from "./key-labels.ts";

interface Run {
  submenu: string | null;
  submenuId: SubmenuId | null;
  items: readonly MenuItemModel[];
}

/** The group's items cut into runs: each submenu's items together, every other item a run of its own. */
function runsOf(group: readonly MenuItemModel[]): readonly Run[] {
  const runs: Run[] = [];
  for (const item of group) {
    const last = runs.at(-1);
    const id = item.submenuId ?? null;
    const sameSubmenu =
      item.submenu !== null &&
      last !== undefined &&
      last.submenu !== null &&
      (id !== null && last.submenuId !== null
        ? last.submenuId === id
        : last.submenu === item.submenu);
    if (sameSubmenu)
      runs[runs.length - 1] = { ...last, items: [...last.items, item] };
    else runs.push({ submenu: item.submenu, submenuId: id, items: [item] });
  }
  return runs;
}

function MenuItem(props: {
  item: MenuItemModel;
  service: CommandService;
  platform: Platform;
  keyLabels: Readonly<Record<string, string>>;
  unavailable: (label: string, reason: string) => string;
}): ReactNode {
  const { item, service, platform, keyLabels, unavailable } = props;
  const run = (): void => {
    service.run(item.id, "menu");
  };
  const [chord] = item.keys;
  const content = (
    <>
      <CommandMenuIcon id={item.id} />
      <span className="truncate">{item.label}</span>
      {chord === undefined ? null : (
        <Kbd dir="ltr" className="ms-auto">
          {keyLabel(chord, platform, keyLabels)}
        </Kbd>
      )}
    </>
  );
  const entry =
    item.checked === null ? (
      <DropdownMenuItem
        data-tour={item.id}
        variant={isDestructiveCommand(item.id) ? "destructive" : "default"}
        disabled={!item.enabled}
        onClick={run}
      >
        {content}
      </DropdownMenuItem>
    ) : (
      <DropdownMenuCheckboxItem
        data-tour={item.id}
        checked={item.checked}
        disabled={!item.enabled}
        onCheckedChange={run}
      >
        {content}
      </DropdownMenuCheckboxItem>
    );
  if (item.enabled) return entry;
  const { label, whyNot } = service.state(item.id);
  return (
    <Tooltip>
      <TooltipTrigger render={entry} />
      <TooltipContent>{unavailable(label, whyNot ?? "")}</TooltipContent>
    </Tooltip>
  );
}

/** Draws `menuModel(menu, …)` as a stock dropdown menu named `label`, read again when the service notifies. */
export function CommandMenu(props: {
  menu: MenuId;
  trigger: ReactNode;
  label: string;
  header?: ReactNode;
  align?: "start" | "center" | "end";
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  triggerClassName?: string;
}): ReactNode {
  const {
    menu,
    trigger,
    label,
    header,
    align,
    open,
    onOpenChange,
    triggerClassName,
  } = props;
  const { service, platform } = useCommands();
  const { overlay } = useI18n();
  const readoutWords = useWords("readout");
  const [, changed] = useReducer((n: number) => n + 1, 0);
  useEffect(() => service.subscribe(changed), [service]);
  const model = menuModel(menu, COMMANDS, service, overlay);
  const itemOf = (item: MenuItemModel): ReactNode => (
    <MenuItem
      key={item.id}
      item={item}
      service={service}
      platform={platform}
      keyLabels={overlay.keyLabels}
      unavailable={readoutWords.unavailable}
    />
  );
  return (
    <DropdownMenu open={open} onOpenChange={onOpenChange}>
      <DropdownMenuTrigger className={triggerClassName}>
        {trigger}
      </DropdownMenuTrigger>
      <DropdownMenuContent aria-label={label} align={align}>
        {header === undefined ? null : (
          <>
            {header}
            <DropdownMenuSeparator />
          </>
        )}
        {model.groups.map((group, index) => (
          <Fragment key={group[0]?.id ?? index}>
            {index === 0 ? null : <DropdownMenuSeparator />}
            <DropdownMenuGroup>
              {runsOf(group).map((run) =>
                run.submenu === null ? (
                  run.items.map(itemOf)
                ) : (
                  <DropdownMenuSub key={run.submenuId ?? run.submenu}>
                    <DropdownMenuSubTrigger>
                      {(() => {
                        const SubIcon =
                          (run.submenuId !== null
                            ? submenuIconFor(run.submenuId)
                            : null) ?? submenuIconFor(run.submenu);
                        return SubIcon === null ? null : (
                          <SubIcon
                            aria-hidden="true"
                            className={
                              isDirectionalIcon(SubIcon)
                                ? "mn-dir-icon size-icon shrink-0"
                                : "size-icon shrink-0"
                            }
                          />
                        );
                      })()}
                      <span className="truncate">{run.submenu}</span>
                    </DropdownMenuSubTrigger>
                    <DropdownMenuSubContent>
                      {run.items.map(itemOf)}
                    </DropdownMenuSubContent>
                  </DropdownMenuSub>
                ),
              )}
            </DropdownMenuGroup>
          </Fragment>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
