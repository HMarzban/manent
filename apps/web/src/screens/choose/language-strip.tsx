// Prominent Step 1 archival segmented language strip on ChooseScreen (zero <button>s before Dana Reyes).
import { LOCALE_META } from "@manent/i18n";
import type { LocaleId } from "@manent/i18n";
import { useI18n, useWords } from "@manent/ui";
import { GlobeIcon } from "lucide-react";
import { useId } from "react";
import type { ReactNode } from "react";
import { writeDemoAppearance } from "../../boot/demo-appearance.ts";
import { demoWorkspaceMetaForLocale } from "../../demo/demo-bridge.ts";
import { useEnvironment } from "../../services/context.tsx";

const STRIP_LOCALES: readonly LocaleId[] = ["en", "ar", "fa", "fr", "es"];
const LOCALE_STUDIO_PROJECTS = 5;

/**
 * Step 1 of ChooseScreen's Studio Desk flow: 1-click native-autonym radio pills that switch both interface
 * language and the matched demo studio portfolio, paired with a quiet studio summary badge.
 */
export function LanguageStrip(): ReactNode {
  const { locale, formatters, pendingLocale, switchLocale } = useI18n();
  const { tabStorage } = useEnvironment();
  const chooseWords = useWords("choose");
  const prefWords = useWords("preferences");
  const groupName = useId();

  const meta = demoWorkspaceMetaForLocale(locale);
  const studioSummary =
    meta !== null
      ? chooseWords.studioSeedSummary(meta.name, LOCALE_STUDIO_PROJECTS)
      : (chooseWords.personas.dana?.workspaceSummary ??
        chooseWords.fallback.workspaceSummary);

  const handleSelect = (next: LocaleId): void => {
    void switchLocale(next).then((ok) => {
      if (ok) writeDemoAppearance(tabStorage, { language: next });
    });
  };

  return (
    <fieldset className="mb-5 min-w-0 border-0 p-0">
      <legend className="sr-only">{chooseWords.languageSwitchLabel}</legend>
      <div className="mn-choose-step-head mb-2">
        <span className="mn-choose-step-label">
          <span className="mn-choose-step-num" aria-hidden="true">
            {formatters.formatNumber(1)}
          </span>
          <GlobeIcon aria-hidden="true" className="size-3.5 shrink-0" />
          <span>{chooseWords.stepLanguageLabel}</span>
        </span>
        <span className="mn-choose-studio-badge" data-studio-badge="">
          {studioSummary}
        </span>
      </div>

      <div className="mn-choose-lang-strip" role="radiogroup">
        {STRIP_LOCALES.map((id) => {
          const item = LOCALE_META[id];
          const active = locale === id;
          return (
            <label
              key={id}
              lang={item.bcp47}
              dir={item.dir}
              data-active={active ? "true" : undefined}
              data-script={item.dir === "rtl" ? "rtl" : undefined}
              className="mn-choose-lang-opt"
            >
              <input
                type="radio"
                name={groupName}
                value={id}
                checked={active}
                onChange={() => handleSelect(id)}
                className="sr-only"
              />
              <span>{item.autonym}</span>
            </label>
          );
        })}
      </div>

      {pendingLocale !== null ? (
        <p
          role="status"
          aria-live="polite"
          className="mt-1.5 text-meta text-fg-muted"
        >
          {prefWords.languageOfflineRetry(LOCALE_META[pendingLocale].autonym)}
        </p>
      ) : null}
    </fieldset>
  );
}
