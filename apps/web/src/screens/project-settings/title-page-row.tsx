// The Title page card: responsive two-column grid of title page fields, each written once it is left.
import { resolveSettingLabel } from "@manent/i18n";
import { SETTINGS } from "@manent/settings";
import { useI18n, useSetting, useSettingsStore, useWords } from "@manent/ui";
import { useId, useMemo } from "react";
import type { ReactNode } from "react";
import { SettingsCard } from "../../settings-shell/settings-card.tsx";
import { CommitField } from "./commit-field.tsx";

export function TitlePageRow(): ReactNode {
  const { overlay } = useI18n();
  const editorWords = useWords("editor");
  const fields = useMemo(
    () =>
      Object.keys(editorWords.titlePage).filter(
        (name): name is keyof typeof editorWords.titlePage =>
          Object.hasOwn(editorWords.titlePage, name),
      ),
    [editorWords.titlePage],
  );
  const store = useSettingsStore();
  const value = useSetting("project.titlePage");
  const { writable } = store.explain("project.titlePage");
  const labelId = useId();
  const titleLabel = resolveSettingLabel(
    overlay,
    "project.titlePage",
    SETTINGS.get("project.titlePage").label,
  );
  return (
    <SettingsCard title={titleLabel}>
      <div
        role="group"
        aria-labelledby={labelId}
        className="grid grid-cols-1 gap-4 sm:grid-cols-2"
      >
        <span id={labelId} className="sr-only">
          {titleLabel}
        </span>
        {fields.map((name) => (
          <div key={name} className="flex min-w-0 flex-col gap-1.5">
            <span
              aria-hidden="true"
              className="text-meta font-medium text-fg-muted"
            >
              {editorWords.titlePage[name]}
            </span>
            <CommitField
              className="w-full"
              value={value[name] ?? ""}
              label={editorWords.titlePage[name]}
              disabled={!writable}
              onCommit={(typed) =>
                store.set("project.titlePage", { ...value, [name]: typed })
              }
            />
          </div>
        ))}
      </div>
    </SettingsCard>
  );
}
