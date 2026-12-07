// One Preferences pane: its heading, its scope line under it, then its raised cards or feature pane.
import { SETTINGS } from "@manent/settings";
import type { SectionId, SettingKey } from "@manent/settings";
import { PREFERENCES_WORDS, SettingRow, useWords } from "@manent/ui";
import { useId } from "react";
import type { ReactNode } from "react";
import { useEnvironment } from "../../services/context.tsx";
import { SettingsCard } from "../../settings-shell/settings-card.tsx";
import { AccountPane } from "./account-pane.tsx";
import { AppearancePane } from "./appearance-pane.tsx";
import { DevicePane, FORCED_COLOURS, useMediaQuery } from "./device-pane.tsx";
import { KeyboardPane } from "./keyboard-pane.tsx";
import type { ShortcutChange } from "./keyboard-pane.tsx";
import { LanguagePane } from "./language-pane.tsx";

// the rows that carry the note while the system's contrast colours are in use
const THEME_KEYS: ReadonlySet<SettingKey> = new Set([
  "appearance.theme",
  "appearance.palette",
  "appearance.whitePage",
]);

/** The preferences a pane shows, in their order there. */
export function paneKeys(pane: SectionId): readonly SettingKey[] {
  return SETTINGS.all
    .flatMap((def) =>
      def.surfaces.flatMap((s) =>
        s.in === "preferences" && s.section === pane
          ? [{ key: def.key, order: s.order }]
          : [],
      ),
    )
    .toSorted((a, b) => a.order - b.order)
    .map((row) => row.key);
}

type PreferencesWords = ReturnType<typeof useWords<"preferences">>;

/** The label of each pane in the pane list, and its heading. */
export function paneLabels(
  shell: "web" | "desktop",
  words: PreferencesWords = PREFERENCES_WORDS,
): Readonly<Record<SectionId, string>> {
  return {
    writing: words.writing,
    appearance: words.appearance,
    language: words.language,
    keyboard: words.keyboard,
    account: words.account,
    device: words.device(shell === "desktop"),
  };
}

function scopeLine(
  pane: SectionId,
  shell: "web" | "desktop",
  deviceName: string | null,
  words: PreferencesWords,
): string {
  if (pane === "language") return words.languageLine;
  if (pane === "keyboard") return words.keyboardLine;
  if (pane === "device")
    return words.deviceLine(shell === "desktop", deviceName);
  return words.yoursLine;
}

/** The pane's own settings, each a live row; the Theme rows say so while the system's contrast colours are in use. */
export function SettingRows(props: {
  keys: readonly SettingKey[];
  deviceName: string | null;
  persisted: boolean;
  cardRow?: boolean;
}): ReactNode {
  const { keys, deviceName, persisted, cardRow = false } = props;
  const forced = useMediaQuery(FORCED_COLOURS);
  const words = useWords("preferences");
  return keys.map((key) => (
    <div key={key}>
      <SettingRow
        cardRow={cardRow}
        settingKey={key}
        deviceName={deviceName}
        persisted={persisted}
      />
      {forced && THEME_KEYS.has(key) ? (
        <p
          className={
            cardRow
              ? "px-4 pb-3 text-meta text-fg-muted"
              : "text-meta text-fg-muted"
          }
        >
          {words.contrastNote}
        </p>
      ) : null}
    </div>
  ));
}

export function Pane(props: {
  pane: SectionId;
  deviceName: string | null;
  persisted: boolean;
  onShortcuts(changes: readonly ShortcutChange[]): void;
  onResetShortcuts?: () => void;
  onOpenWorkspace?: (workspaceId: string) => void;
}): ReactNode {
  const { pane, deviceName, persisted } = props;
  const { where } = useEnvironment();
  const words = useWords("preferences");
  const headingId = useId();
  const body: Readonly<Record<SectionId, () => ReactNode>> = {
    writing: () => (
      <SettingsCard divided>
        <SettingRows
          cardRow
          keys={paneKeys("writing")}
          deviceName={deviceName}
          persisted={persisted}
        />
      </SettingsCard>
    ),
    appearance: () => <AppearancePane />,
    language: () => <LanguagePane />,
    keyboard: () => (
      <KeyboardPane
        deviceName={deviceName}
        onShortcuts={props.onShortcuts}
        onResetShortcuts={props.onResetShortcuts}
      />
    ),
    account: () => <AccountPane onOpenWorkspace={props.onOpenWorkspace} />,
    device: () => <DevicePane deviceName={deviceName} persisted={persisted} />,
  };
  return (
    <section aria-labelledby={headingId} className="flex flex-col">
      <h2 id={headingId} className="text-title">
        {paneLabels(where.shell, words)[pane]}
      </h2>
      <p className="text-ui text-fg-muted">
        {scopeLine(pane, where.shell, deviceName, words)}
      </p>
      <div className="flex flex-col gap-5 pt-6">{body[pane]()}</div>
    </section>
  );
}
