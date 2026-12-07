// Project settings' Element style card: compact collapsible rows with real format defaults, changed count and Undo.
import { resolveSettingLabel } from "@manent/i18n";
import { SETTINGS } from "@manent/settings";
import type { ElementStyle } from "@manent/settings";
import {
  Button,
  useI18n,
  useSetting,
  useSettingsStore,
  useWords,
} from "@manent/ui";
import type { Message } from "@manent/ui";
import type { ReactNode } from "react";
import { useProjectItem } from "../screens/project-settings/project-data.ts";
import type { ProjectSettingRowProps } from "../screens/project-settings/project-setting-rows.ts";
import { useServices } from "../services/context.tsx";
import { SettingsCard } from "../settings-shell/settings-card.tsx";
import {
  EMPTY_ENTRY,
  elementsFor,
  entryHasVisibleChanges,
  entryIsEmpty,
} from "./style-defaults.ts";
import type { StyleElement, StyleMap } from "./style-defaults.ts";
import { StyleElementRow } from "./style-element-row.tsx";

/** Per-element progressive-disclosure style card for `project.style` under Project settings → Format and style. */
export function ElementStyleRow(props: ProjectSettingRowProps): ReactNode {
  const { settingKey, projectId } = props;
  const { overlay, uiCatalog } = useI18n();
  const projectWords = useWords("project");
  const sharingWords = useWords("sharing");
  const services = useServices();
  const store = useSettingsStore();
  const style = useSetting("project.style");
  const template = useSetting("project.template");
  const { writable } = store.explain(settingKey);
  const project = useProjectItem(projectId);
  const elements = elementsFor(template, project?.kind ?? null, uiCatalog);
  const settingLabel = resolveSettingLabel(
    overlay,
    settingKey,
    SETTINGS.get(settingKey).label,
  );

  const changedCount = elements.filter((element) =>
    entryHasVisibleChanges(style[element.key] ?? EMPTY_ENTRY),
  ).length;

  const commit = (
    element: StyleElement,
    nextEntry: ElementStyle | null,
  ): void => {
    const previous: StyleMap = store.get("project.style");
    const next: Record<string, ElementStyle> = { ...previous };
    if (nextEntry === null || entryIsEmpty(nextEntry)) delete next[element.key];
    else next[element.key] = nextEntry;
    const result = store.set("project.style", next);
    if (!result.ok) return;
    const message: Message = {
      id: `project_style_${element.key}`,
      text: projectWords.ownStyleChanged(element.label, null),
      actions: [{ label: sharingWords.undo, commandId: "settings.undo" }],
      lifetime: "reverse",
      ownWork: false,
    };
    services.reverses.set(message.id, () =>
      store.set("project.style", previous),
    );
    services.messages.push(message);
  };

  const resetAll = (): void => {
    const previous: StyleMap = store.get("project.style");
    const result = store.set("project.style", {});
    if (!result.ok) return;
    const message: Message = {
      id: "project_style_all",
      text: projectWords.ownStyleChanged(settingLabel, null),
      actions: [{ label: sharingWords.undo, commandId: "settings.undo" }],
      lifetime: "reverse",
      ownWork: false,
    };
    services.reverses.set(message.id, () =>
      store.set("project.style", previous),
    );
    services.messages.push(message);
  };

  return (
    <SettingsCard
      divided
      data-tour={`setting:${settingKey}`}
      title={settingLabel}
      badge={
        changedCount === 0 ? null : (
          <span className="mn-tag tabular-nums">
            {projectWords.styleChangedCount(changedCount)}
          </span>
        )
      }
      action={
        changedCount > 0 && writable ? (
          <Button
            variant="link"
            size="sm"
            className="h-auto cursor-pointer p-0 text-meta"
            onClick={resetAll}
          >
            {projectWords.styleResetAll}
          </Button>
        ) : undefined
      }
    >
      {elements.map((element) => {
        const entry = style[element.key] ?? EMPTY_ENTRY;
        return (
          <StyleElementRow
            key={element.key}
            element={element}
            entry={entry}
            disabled={!writable}
            onChange={(next) => commit(element, next)}
            onReset={() => commit(element, null)}
          />
        );
      })}
    </SettingsCard>
  );
}
