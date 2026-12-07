// Masthead archival Language switcher on Choose who you are and ReaderChooser: native <select> pill with zero <button>s.
import {
  LOCALE_IDS,
  LOCALE_META,
  isLocalePreference,
  resolveLocale,
} from "@manent/i18n";
import type { LocalePreference } from "@manent/i18n";
import { useI18n, useWords } from "@manent/ui";
import { ChevronDownIcon, LanguagesIcon } from "lucide-react";
import { useCallback, useContext, useState, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import {
  clearPendingTabLocale,
  collectRootBootWrites,
  readDeviceLocale,
  writeBootCache,
  writeDeviceLocale,
  writePendingTabLocale,
} from "../../boot/boot-cache.ts";
import { useEnvironment, useServices } from "../../services/context.tsx";
import { FactsContext } from "../../state/bridge-contexts.ts";

function browserLanguages(): readonly string[] {
  if (typeof navigator === "undefined") return [];
  if (Array.isArray(navigator.languages) && navigator.languages.length > 0)
    return navigator.languages;
  return typeof navigator.language === "string" && navigator.language !== ""
    ? [navigator.language]
    : [];
}

function LanguageSelectControl(props: {
  readonly value: LocalePreference;
  readonly onSelect: (next: LocalePreference) => void;
}): ReactNode {
  const { value, onSelect } = props;
  const chooseWords = useWords("choose");
  const prefWords = useWords("preferences");
  const systemResolved = resolveLocale("system", browserLanguages());
  const systemLabel = prefWords.systemNow(
    LOCALE_META[systemResolved.id].autonym,
  );

  return (
    <label className="mn-choose-lang">
      <LanguagesIcon
        aria-hidden="true"
        className="mn-choose-lang-icon size-icon shrink-0"
      />
      <select
        aria-label={chooseWords.languageSwitchLabel}
        value={value}
        className="mn-choose-lang-select"
        onChange={(event) => {
          const next = event.currentTarget.value;
          if (isLocalePreference(next)) onSelect(next);
        }}
      >
        <option value="system">{systemLabel}</option>
        {LOCALE_IDS.map((id) => {
          const meta = LOCALE_META[id];
          return (
            <option key={id} value={id} lang={meta.bcp47}>
              {meta.autonym}
            </option>
          );
        })}
      </select>
      <ChevronDownIcon
        aria-hidden="true"
        className="mn-choose-lang-caret size-3 shrink-0"
      />
    </label>
  );
}

/** Inside the shell (switching person), reads and writes the signed-in person's appearance.language setting. */
function SignedInLanguageToggle(): ReactNode {
  const { storage, tabStorage } = useEnvironment();
  const { settings } = useServices();
  const { switchLocale } = useI18n();
  const value = useSyncExternalStore(
    useCallback(
      (listener: () => void) =>
        settings.subscribe("appearance.language", listener),
      [settings],
    ),
    () => settings.get("appearance.language"),
  );

  const onSelect = (next: LocalePreference): void => {
    settings.set("appearance.language", next);
    writeDeviceLocale(next, storage);
    clearPendingTabLocale(tabStorage);
    void switchLocale(next);
  };

  return <LanguageSelectControl value={value} onSelect={onSelect} />;
}

/** Before sign-in, updates html[lang dir], boot cache and pending tab locale directly. */
function PreSignInLanguageToggle(): ReactNode {
  const { storage, tabStorage } = useEnvironment();
  const { preference, switchLocale } = useI18n();
  const [picked, setPicked] = useState<LocalePreference | null>(() =>
    readDeviceLocale(storage),
  );
  const value: LocalePreference = picked ?? preference;

  const onSelect = (next: LocalePreference): void => {
    setPicked(next);
    const resolved = resolveLocale(next, browserLanguages());
    if (typeof document !== "undefined") {
      const root = document.documentElement;
      root.setAttribute("lang", resolved.bcp47);
      root.setAttribute("dir", resolved.dir);
      writeBootCache(tabStorage, collectRootBootWrites(root), storage);
    }
    writeDeviceLocale(next, storage);
    if (next === "system") clearPendingTabLocale(tabStorage);
    else writePendingTabLocale(tabStorage, next);
    void switchLocale(next);
  };

  return <LanguageSelectControl value={value} onSelect={onSelect} />;
}

export function LanguageToggle(): ReactNode {
  const inShell = useContext(FactsContext) !== null;
  return inShell ? <SignedInLanguageToggle /> : <PreSignInLanguageToggle />;
}
