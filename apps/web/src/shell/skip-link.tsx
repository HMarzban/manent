// WCAG 2.4.1 Skip-to-Content link anchored at inline-start, revealed on keyboard focus.
import type { LocaleId } from "@manent/i18n";
import { useI18n } from "@manent/ui";
import type { ReactNode } from "react";

const SKIP_LABELS: Readonly<Record<LocaleId, string>> = Object.freeze({
  en: "Skip to content",
  ar: "تخطّي إلى المحتوى",
  fr: "Aller au contenu",
  es: "Ir al contenido",
  fa: "رفتن به محتوا",
});

/** Keyboard-revealed skip link that jumps directly to the active page or main heading. */
export function SkipToContent(props: {
  readonly onSkip: () => void;
}): ReactNode {
  const { locale } = useI18n();
  return (
    <a
      href="#manent-main-content"
      data-skip-to-content=""
      className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:start-2 focus:z-50 focus:rounded-control focus:border focus:border-line focus:bg-raised focus:px-3 focus:py-1.5 focus:text-ui focus:font-medium focus:text-fg focus:shadow-overlay focus:outline-2 focus:outline-focus"
      onClick={(event) => {
        event.preventDefault();
        props.onSkip();
      }}
    >
      {SKIP_LABELS[locale]}
    </a>
  );
}
