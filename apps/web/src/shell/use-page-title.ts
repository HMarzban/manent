// Shared locale-reactive document.title hook (replaces 13 duplicate screen effects).
import { useI18n } from "@manent/ui";
import { useEffect } from "react";
import { pageTitle } from "../text.ts";

/** Sets `document.title` for the active screen and updates automatically whenever `screen`, `personName` or `locale` changes. */
export function usePageTitle(
  screen: string | null,
  personName: string | null = null,
): void {
  const { locale } = useI18n();
  useEffect(() => {
    if (screen === null || typeof document === "undefined") return;
    document.title = pageTitle(screen, personName);
  }, [screen, personName, locale]);
}
