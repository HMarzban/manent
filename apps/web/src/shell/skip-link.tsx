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
      className="fixed -top-24 start-2 z-50 inline-flex min-h-8 items-center rounded-control border border-line bg-raised px-3 py-1.5 text-ui font-medium text-fg shadow-overlay focus:top-2 focus:outline-2 focus:outline-focus"
      onClick={(event) => {
        event.preventDefault();
        props.onSkip();
      }}
    >
      {SKIP_LABELS[locale]}
    </a>
  );
}
