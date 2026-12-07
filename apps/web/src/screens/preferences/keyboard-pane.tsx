// Preferences → Keyboard: every command with its keys, grouped by menu, the keys that are fixed and why, and the shortcut editor.
import type { Keys } from "@manent/commands";
import type { I18nFormatters } from "@manent/i18n";
import { MENU_IDS } from "@manent/settings";
import type { MenuId } from "@manent/settings";
import {
  Button,
  Input,
  Kbd,
  Row,
  keyLabel,
  useCommands,
  useI18n,
  useSubscribable,
  useWords,
} from "@manent/ui";
import type { UiWordTables } from "@manent/ui";
import { SearchIcon } from "lucide-react";
import { useRef, useState } from "react";
import type { ReactNode } from "react";
import type { Where } from "../../platform.ts";
import { useEnvironment, useServices } from "../../services/context.tsx";
import type { FixedKey } from "../../services/ports.ts";
import { SettingsCard } from "../../settings-shell/settings-card.tsx";
import { FindByKeys, ShortcutCapture } from "./shortcut-capture.tsx";
import {
  readCustomShortcuts,
  useCustomShortcuts,
  useShortcutViews,
} from "./shortcut-views.ts";
import type {
  CustomShortcut,
  ShortcutChange,
  ShortcutView,
} from "./shortcut-views.ts";

export { readCustomShortcuts, useCustomShortcuts, useShortcutViews };
export type { ShortcutChange };

// the title and person menus are named by the document's title and the person's initials: their commands have no heading
function menuLabelsFor(
  menuWords: UiWordTables["menu"],
): Readonly<Record<MenuId, string | null>> {
  return {
    app: menuWords.app,
    file: menuWords.file,
    edit: menuWords.edit,
    view: menuWords.view,
    format: menuWords.format,
    script: menuWords.script,
    production: menuWords.production,
    window: menuWords.window,
    help: menuWords.help,
    title: null,
    person: null,
  };
}

function KeysText(props: { keys: Keys; editable?: boolean }): ReactNode {
  const { platform } = useCommands();
  const { overlay } = useI18n();
  const prefsWords = useWords("preferences");
  if (props.keys.length === 0)
    return (
      <span
        className={
          props.editable
            ? "text-fg-muted group-hover/shortcut:text-fg group-hover/shortcut:underline"
            : undefined
        }
      >
        {prefsWords.noShortcut}
      </span>
    );
  return (
    <span className="inline-flex gap-1">
      {props.keys.map((chord) => (
        <Kbd key={chord} dir="ltr">
          {keyLabel(chord, platform, overlay.keyLabels)}
        </Kbd>
      ))}
    </span>
  );
}

/** "Set by you 12 Nov · Default: ⌘⇧A", naming the device it was set on when that is not this one. */
function setByYouLine(
  custom: CustomShortcut,
  defaults: Keys,
  where: Where,
  deviceName: string | null,
  formatters: I18nFormatters,
  prefsWords: UiWordTables["preferences"],
  keyLabels: Readonly<Record<string, string>>,
): string {
  const defaultLabel =
    defaults.length === 0
      ? prefsWords.noShortcut
      : defaults
          .map((chord) => keyLabel(chord, where.platform, keyLabels))
          .join(" · ");
  const from = custom.on === "" || custom.on === deviceName ? null : custom.on;
  return prefsWords.setByYou(
    formatters.formatDate(custom.at),
    defaultLabel,
    from,
  );
}

/**
 * One command's row. With `onCapture` the row opens the shortcut editor when activated, and `onShortcuts` keeps what
 * it records; without it the row only shows the keys and resets them. `posinset` counts from 1 within `setsize` rows.
 */
export function ShortcutRow({
  view,
  posinset,
  setsize,
  deviceName,
  capturing,
  onCapture,
  onShortcuts,
}: {
  view: ShortcutView;
  posinset: number;
  setsize: number;
  deviceName: string | null;
  capturing: boolean;
  onCapture: ((open: boolean) => void) | null;
  onShortcuts(changes: readonly ShortcutChange[]): void;
}): ReactNode {
  const { where } = useEnvironment();
  const { formatters, overlay } = useI18n();
  const prefsWords = useWords("preferences");
  const row = useRef<HTMLElement>(null);
  const editable = view.fixed === null && onCapture !== null;
  const close = (): void => {
    onCapture?.(false);
    row.current?.focus();
  };
  return (
    <li
      aria-posinset={posinset}
      aria-setsize={setsize}
      className="group/shortcut flex flex-col"
    >
      <Row
        rowRef={row}
        meta={view.fixed ?? undefined}
        trailing={[
          <KeysText key="keys" keys={view.keys} editable={editable} />,
        ]}
        onActivate={editable ? () => onCapture(true) : undefined}
      >
        {view.label}
      </Row>
      {view.custom === null && view.notes.length === 0 ? null : (
        <div className="flex flex-col gap-1 px-3 pb-2 text-meta text-fg-muted">
          {view.custom === null ? null : (
            <p className="flex flex-wrap items-center gap-2">
              {setByYouLine(
                view.custom,
                view.defaults,
                where,
                deviceName,
                formatters,
                prefsWords,
                overlay.keyLabels,
              )}
              <Button
                variant="link"
                className="h-auto p-0"
                onClick={() =>
                  onShortcuts([{ commandId: view.id, keys: null }])
                }
              >
                {prefsWords.reset}
              </Button>
            </p>
          )}
          {view.notes.map((note) => (
            <p key={note}>{note}</p>
          ))}
        </div>
      )}
      {capturing ? (
        <ShortcutCapture
          commandId={view.id}
          label={view.label}
          onKeys={(keys) => {
            onShortcuts([{ commandId: view.id, keys }]);
            close();
          }}
          onClose={close}
        />
      ) : null}
    </li>
  );
}

/** A table card of rows under `heading`, or with no head row when the rows have no heading. */
export function ShortcutTable(props: {
  heading: string | null;
  children: ReactNode;
}): ReactNode {
  return (
    <section className="mn-table flex flex-col">
      {props.heading === null ? null : (
        <h3 className="mn-table-head flex items-center px-3">
          {props.heading}
        </h3>
      )}
      <ul className="flex flex-col">{props.children}</ul>
    </section>
  );
}

function FixedRow({
  fixed,
  posinset,
  setsize,
}: {
  fixed: FixedKey;
  posinset: number;
  setsize: number;
}): ReactNode {
  const { where } = useEnvironment();
  const { overlay } = useI18n();
  const prefsWords = useWords("preferences");
  const meta =
    fixed.reason === "flow" ? prefsWords.fixedFlow : prefsWords.fixedPicker;
  return (
    <li aria-posinset={posinset} aria-setsize={setsize}>
      <Row meta={meta}>
        {keyLabel(fixed.chord, where.platform, overlay.keyLabels)}
      </Row>
    </li>
  );
}

/** Rows set by you and rows that may not work here first, each kind in its own order. */
const byAttention = (views: readonly ShortcutView[]): ShortcutView[] => [
  ...views.filter((v) => v.custom !== null || v.mayNotWork),
  ...views.filter((v) => v.custom === null && !v.mayNotWork),
];

/** `onShortcuts` keeps each change the shortcut editor or a Reset makes. */
export function KeyboardPane(props: {
  deviceName: string | null;
  onShortcuts(changes: readonly ShortcutChange[]): void;
  onResetShortcuts?: () => void;
}): ReactNode {
  const { deviceName, onShortcuts, onResetShortcuts } = props;
  const { where } = useEnvironment();
  const { overlay } = useI18n();
  const menuWords = useWords("menu");
  const prefsWords = useWords("preferences");
  const menuLabels = menuLabelsFor(menuWords);
  const views = useShortcutViews();
  const fixedKeys = useSubscribable(useServices().fixedKeys);
  const [capturing, setCapturing] = useState<string | null>(null);
  const [filter, setFilter] = useState("");
  const [customOnly, setCustomOnly] = useState(false);
  const customCount = views.filter((view) => view.custom !== null).length;
  const activeCustomOnly = customOnly && customCount > 0;
  const query = filter.trim().toLowerCase();
  const matchesFilter = (
    view: ShortcutView,
    menuLabel: string | null,
  ): boolean => {
    if (activeCustomOnly && view.custom === null) return false;
    if (query === "") return true;
    if (view.label.toLowerCase().includes(query)) return true;
    if (menuLabel !== null && menuLabel.toLowerCase().includes(query))
      return true;
    return view.keys.some((chord) =>
      keyLabel(chord, where.platform, overlay.keyLabels)
        .toLowerCase()
        .includes(query),
    );
  };
  const groups = MENU_IDS.map((menu) => {
    const label = menuLabels[menu];
    return {
      menu,
      label,
      views: byAttention(
        views.filter(
          (view) => view.group === menu && matchesFilter(view, label),
        ),
      ),
    };
  }).filter((group) => group.views.length > 0);
  const isFiltered = query !== "" || activeCustomOnly;
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex h-control max-w-64 min-w-44 flex-1 items-center">
          <SearchIcon
            aria-hidden="true"
            className="pointer-events-none absolute start-2.5 size-icon text-fg-muted"
          />
          <Input
            type="text"
            aria-label={prefsWords.filterShortcutsLabel}
            placeholder={prefsWords.filterShortcuts}
            className="h-control ps-8"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape" && filter !== "") {
                event.preventDefault();
                setFilter("");
              }
            }}
          />
        </div>
        <FindByKeys />
        {customCount === 0 ? null : (
          <Button
            variant={activeCustomOnly ? "secondary" : "outline"}
            size="sm"
            aria-pressed={activeCustomOnly}
            onClick={() => setCustomOnly((on) => !on)}
          >
            {prefsWords.customOnlyCount(customCount)}
          </Button>
        )}
        {customCount > 0 && onResetShortcuts !== undefined ? (
          <Button variant="outline" size="sm" onClick={onResetShortcuts}>
            {prefsWords.resetShortcuts}
          </Button>
        ) : null}
      </div>
      <div
        role="group"
        aria-label={prefsWords.shortcutsGroup}
        className="flex flex-col gap-4"
      >
        {groups.length === 0 && isFiltered ? (
          <SettingsCard>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-ui text-fg-muted">
                {prefsWords.noMatchingShortcuts(filter.trim())}
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setFilter("");
                  setCustomOnly(false);
                }}
              >
                {prefsWords.clearFilter}
              </Button>
            </div>
          </SettingsCard>
        ) : null}
        {groups.map((group) => (
          <ShortcutTable key={group.menu} heading={group.label}>
            {group.views.map((view, index) => (
              <ShortcutRow
                key={view.id}
                view={view}
                posinset={index + 1}
                setsize={group.views.length}
                deviceName={deviceName}
                capturing={capturing === view.id}
                onCapture={(open) => setCapturing(open ? view.id : null)}
                onShortcuts={onShortcuts}
              />
            ))}
          </ShortcutTable>
        ))}
        {fixedKeys.length === 0 || isFiltered ? null : (
          <ShortcutTable heading={prefsWords.writing}>
            {fixedKeys.map((fixed, index) => (
              <FixedRow
                key={fixed.chord}
                fixed={fixed}
                posinset={index + 1}
                setsize={fixedKeys.length}
              />
            ))}
          </ShortcutTable>
        )}
      </div>
    </>
  );
}
