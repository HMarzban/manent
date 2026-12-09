// Prominent Step 1 archival 5-segment language strip on ChooseScreen (zero <button>s before Dana Reyes).
import { LOCALE_META } from "@manent/i18n";
import type { LocaleId } from "@manent/i18n";
import { horizontalStep, isRtlElement, useI18n, useWords } from "@manent/ui";
import { GlobeIcon } from "lucide-react";
import { useId } from "react";
import type { KeyboardEvent, ReactNode } from "react";
import { writeDemoAppearance } from "../../boot/demo-appearance.ts";
import { useEnvironment } from "../../services/context.tsx";

const STRIP_LOCALES: readonly LocaleId[] = ["en", "ar", "fa", "fr", "es"];

/**
 * Step 1 of ChooseScreen's Editorial Studio Desk flow: balanced 5-segment native-autonym radio pills
 * that switch both interface language and the matched demo studio portfolio with RTL-aware arrow keys.
 */
export function LanguageStrip(props: {
  readonly disabled?: boolean;
}): ReactNode {
  const { disabled = false } = props;
  const { locale, formatters, pendingLocale, switchLocale } = useI18n();
  const { tabStorage } = useEnvironment();
  const chooseWords = useWords("choose");
  const prefWords = useWords("preferences");
  const groupName = useId();
  const labelId = useId();

  const handleSelect = (next: LocaleId): void => {
    if (disabled) return;
    void switchLocale(next).then((ok) => {
      if (ok) writeDemoAppearance(tabStorage, { language: next });
    });
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (disabled) return;
    const group = event.currentTarget;
    // Probe group direction explicitly so mixed <label dir="ltr"> children never flip RTL arrows.
    const step =
      event.key === "ArrowLeft" || event.key === "ArrowRight"
        ? horizontalStep(event.key, group)
        : 0;
    if (step === 0) return;
    event.preventDefault();
    const currentIndex = STRIP_LOCALES.indexOf(locale);
    const origin =
      currentIndex >= 0
        ? currentIndex
        : isRtlElement(group)
          ? STRIP_LOCALES.length - 1
          : 0;
    const nextLocale =
      STRIP_LOCALES[
        (origin + step + STRIP_LOCALES.length) % STRIP_LOCALES.length
      ];
    if (nextLocale === undefined) return;
    handleSelect(nextLocale);
    group
      .querySelector<HTMLInputElement>(`input[value="${nextLocale}"]`)
      ?.focus();
  };

  return (
    <fieldset disabled={disabled} className="mb-3.5 min-w-0 border-0 p-0">
      <legend className="sr-only">{chooseWords.languageSwitchLabel}</legend>
      <div className="mn-choose-step-head mb-2">
        <span id={labelId} className="mn-choose-step-label">
          <span className="mn-choose-step-num" aria-hidden="true">
            {formatters.formatNumber(1)}
          </span>
          <GlobeIcon aria-hidden="true" className="size-3.5 shrink-0" />
          <span>{chooseWords.stepLanguageLabel}</span>
        </span>
      </div>

      <div
        className="mn-choose-lang-strip"
        role="radiogroup"
        aria-labelledby={labelId}
        aria-disabled={disabled || undefined}
        onKeyDown={handleKeyDown}
      >
        {STRIP_LOCALES.map((id) => {
          const item = LOCALE_META[id];
          const active = locale === id;
          return (
            <label
              key={id}
              lang={item.bcp47}
              dir={item.dir}
              data-active={active ? "true" : undefined}
              data-disabled={disabled ? "true" : undefined}
              data-script={item.dir === "rtl" ? "rtl" : undefined}
              className="mn-choose-lang-opt"
              onClick={(event) => {
                if (disabled) event.preventDefault();
              }}
            >
              <input
                type="radio"
                name={groupName}
                value={id}
                checked={active}
                disabled={disabled}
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
