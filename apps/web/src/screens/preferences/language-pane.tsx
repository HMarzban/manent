// Preferences → Language: interface language and calendar selectors, live regional format preview and scope note.
import {
  LOCALE_IDS,
  LOCALE_META,
  isCalendarPreference,
  isLocalePreference,
  resolveCalendar,
  resolveLocale,
  resolveSettingChoiceLabel,
  resolveSettingDescription,
  resolveSettingLabel,
} from "@manent/i18n";
import type { CalendarPreference, LocalePreference } from "@manent/i18n";
import { SETTINGS } from "@manent/settings";
import {
  Button,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  useI18n,
  useSetting,
  useSettingsStore,
  useWords,
} from "@manent/ui";
import { useId, useState } from "react";
import type { ReactNode } from "react";
import { useOptionalEnvironment } from "../../services/context.tsx";
import { SettingsCard } from "../../settings-shell/settings-card.tsx";

// 17 November 2026 at 14:10 local time — unambiguous day > 12 and afternoon 24-hour clock.
const PREVIEW_SAMPLE_AT = new Date(2026, 10, 17, 14, 10, 0).getTime();
const PREVIEW_COUNT = 12_345;
const PREVIEW_PERCENT = 0.85;
const PREVIEW_DOT = "\u00b7";

function browserLanguages(): readonly string[] {
  if (typeof navigator === "undefined") return [];
  if (Array.isArray(navigator.languages) && navigator.languages.length > 0)
    return navigator.languages;
  return typeof navigator.language === "string" && navigator.language !== ""
    ? [navigator.language]
    : [];
}

export function LanguagePane(): ReactNode {
  const env = useOptionalEnvironment();
  const store = useSettingsStore();
  const value = useSetting("appearance.language");
  const calendarValue = useSetting("appearance.calendar");
  const {
    locale,
    calendar,
    overlay,
    formatters,
    pendingLocale,
    switchLocale,
    setCalendarPreference,
  } = useI18n();
  const words = useWords("preferences");
  const [announcement, setAnnouncement] = useState("");
  const labelId = useId();
  const helpId = useId();
  const calendarLabelId = useId();
  const calendarHelpId = useId();
  const previewHeadingId = useId();

  const def = SETTINGS.get("appearance.language");
  const label = resolveSettingLabel(overlay, def.key, def.label);
  const description = resolveSettingDescription(
    overlay,
    def.key,
    def.description,
  );
  const explanation = store.explain("appearance.language");
  const systemResolved = resolveLocale("system", browserLanguages());
  const systemLabel = words.systemNow(LOCALE_META[systemResolved.id].autonym);

  const labelFor = (pref: LocalePreference): string =>
    pref === "system" ? systemLabel : LOCALE_META[pref].autonym;

  const choose = (next: LocalePreference): void => {
    const same = store.get("appearance.language") === next;
    store.set("appearance.language", next);
    if (env === null || env.personServices.get() === null || same) {
      void switchLocale(next);
    }
    setAnnouncement(words.languageSwitched(labelFor(next)));
  };

  const calDef = SETTINGS.get("appearance.calendar");
  const calLabel = resolveSettingLabel(overlay, calDef.key, calDef.label);
  const calDescription = resolveSettingDescription(
    overlay,
    calDef.key,
    calDef.description,
  );
  const calExplanation = store.explain("appearance.calendar");
  const calChoices = calDef.type.choices ?? [];
  const defaultCalId = resolveCalendar("auto", locale);
  const defaultCalChoice = calChoices.find((c) => c.value === defaultCalId);
  const defaultCalName = resolveSettingChoiceLabel(
    overlay,
    calDef.key,
    defaultCalId,
    defaultCalChoice?.label ?? defaultCalId,
  );
  const autoCalLabel = words.calendarAutoNow(defaultCalName);

  const calChoiceLabel = (pref: string): string => {
    if (pref === "auto") return autoCalLabel;
    const found = calChoices.find((c) => c.value === pref);
    return resolveSettingChoiceLabel(
      overlay,
      calDef.key,
      pref,
      found?.label ?? pref,
    );
  };

  const chooseCalendar = (next: CalendarPreference): void => {
    const same = store.get("appearance.calendar") === next;
    store.set("appearance.calendar", next);
    if (env === null || env.personServices.get() === null || same) {
      setCalendarPreference(next);
    }
    setAnnouncement(words.calendarSwitched(calChoiceLabel(next)));
  };

  const latinDigitsDir = locale === "fa" ? undefined : "ltr";

  return (
    <div className="flex flex-col gap-5">
      <SettingsCard divided>
        <div
          role="group"
          aria-labelledby={labelId}
          aria-describedby={description === null ? undefined : helpId}
          className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-start sm:justify-between sm:gap-4"
        >
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <span id={labelId} className="text-ui font-medium text-fg">
              {label}
            </span>
            {description === null ? null : (
              <p id={helpId} className="text-meta text-fg-muted">
                {description}
              </p>
            )}
            {explanation.modified ? (
              <div className="flex flex-wrap items-center gap-2 pt-0.5 text-meta text-fg-muted">
                <span>{words.defaultIs(systemLabel)}</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={() => choose("system")}
                >
                  {words.reset}
                </Button>
              </div>
            ) : null}
            {pendingLocale === null ? null : (
              <p role="status" aria-live="polite" className="text-meta text-fg">
                {words.languageOfflineRetry(LOCALE_META[pendingLocale].autonym)}
              </p>
            )}
          </div>
          <div className="shrink-0 sm:pt-0.5">
            <Select
              value={value}
              onValueChange={(next) => {
                if (isLocalePreference(next)) choose(next);
              }}
            >
              <SelectTrigger
                aria-labelledby={labelId}
                aria-describedby={description === null ? undefined : helpId}
                className="w-full min-w-44 sm:w-52"
              >
                <SelectValue>{labelFor(value)}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="system">{systemLabel}</SelectItem>
                {LOCALE_IDS.map((id) => {
                  const meta = LOCALE_META[id];
                  return (
                    <SelectItem key={id} value={id} lang={meta.bcp47}>
                      {meta.autonym}
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div
          role="group"
          aria-labelledby={calendarLabelId}
          aria-describedby={
            calDescription === null ? undefined : calendarHelpId
          }
          className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-start sm:justify-between sm:gap-4"
        >
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <span id={calendarLabelId} className="text-ui font-medium text-fg">
              {calLabel}
            </span>
            {calDescription === null ? null : (
              <p id={calendarHelpId} className="text-meta text-fg-muted">
                {calDescription}
              </p>
            )}
            {calendar === "islamic-umalqura" ? (
              <p
                data-calendar-lunar-note=""
                className="text-meta text-fg-muted"
              >
                {words.calendarLunarNote}
              </p>
            ) : null}
            {calExplanation.modified ? (
              <div className="flex flex-wrap items-center gap-2 pt-0.5 text-meta text-fg-muted">
                <span>{words.defaultIs(autoCalLabel)}</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={() => chooseCalendar("auto")}
                >
                  {words.reset}
                </Button>
              </div>
            ) : null}
          </div>
          <div className="shrink-0 sm:pt-0.5">
            <Select
              value={calendarValue}
              onValueChange={(next) => {
                if (isCalendarPreference(next)) chooseCalendar(next);
              }}
            >
              <SelectTrigger
                aria-labelledby={calendarLabelId}
                aria-describedby={
                  calDescription === null ? undefined : calendarHelpId
                }
                className="w-full min-w-44 sm:w-52"
              >
                <SelectValue>{calChoiceLabel(calendarValue)}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {calChoices.map((choice) => (
                  <SelectItem key={choice.value} value={choice.value}>
                    {calChoiceLabel(choice.value)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </SettingsCard>

      <section
        aria-labelledby={previewHeadingId}
        className="flex flex-col gap-1.5 rounded-surface border border-line bg-raised px-4 py-3.5"
      >
        <h3 id={previewHeadingId} className="text-meta font-medium text-fg">
          {words.languagePreviewHeading}
        </h3>
        <p
          data-language-preview=""
          className="flex flex-wrap items-center gap-x-2 gap-y-1 text-ui text-fg-muted tabular-nums"
        >
          <span>{formatters.formatFullDate(PREVIEW_SAMPLE_AT)}</span>
          <span aria-hidden="true">{PREVIEW_DOT}</span>
          <span dir="ltr">{formatters.formatTime(PREVIEW_SAMPLE_AT)}</span>
          <span aria-hidden="true">{PREVIEW_DOT}</span>
          <span dir={latinDigitsDir}>
            {formatters.formatCount(PREVIEW_COUNT)}
          </span>
          <span aria-hidden="true">{PREVIEW_DOT}</span>
          <span dir={latinDigitsDir}>
            {formatters.formatPercent(PREVIEW_PERCENT)}
          </span>
        </p>
      </section>

      <div className="flex flex-col gap-1 text-meta text-fg-muted">
        <p>{words.languageScriptNote}</p>
        <p>{words.languageSpellingNote}</p>
      </div>

      <span role="status" aria-live="polite" className="sr-only">
        {announcement}
      </span>
    </div>
  );
}
