// The one dialog frame for an action other people will see and Manent cannot quietly reverse.
import { TriangleExclamationPointIcon } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import type { ReactNode } from "react";
import { useI18n, useWords } from "../../i18n-react/context.tsx";
import { STILL_WORKING_MS } from "../../surfaces/timing.ts";
import { BusyButton, useHeldFor } from "../busy-button/busy-button.tsx";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "../stock/alert-dialog.tsx";
import { Button } from "../stock/button.tsx";

export interface ConsequenceDialogProps {
  open: boolean;
  title: string;
  /** `question` (the default): the title ends with "?" and `action` is its start. `command`: the title is the command's label. */
  titledBy?: "question" | "command";
  body: string;
  action: string;
  /** The action's busy form ("Locking page numbers…"); not null while the action runs. */
  busyLabel: string | null;
  /** What was refused and what to do; the line takes focus and the action reads Try again. */
  refusal: string | null;
  /** The reason clause ("needs a connection") of an action that cannot run now. */
  disabledReason?: string;
  destructive: boolean;
  /** The action button's Tour target ("lock:confirm"); absent, the Tour points at nothing in the dialog. */
  actionTour?: string;
  onAction(): void;
  onCancel(): void;
  alternative?: {
    label: string;
    destructive?: boolean;
    /** The button cannot run now; the dialog's line, when it shows, describes it. */
    disabled?: boolean;
    /** The button's Tour target ("lock:copy"). */
    tour?: string;
    onAction(): void;
  };
  wide?: boolean;
  children?: ReactNode;
}

// the stock dialog's scrim
const SCRIM_SELECTOR = "[data-slot='alert-dialog-overlay']";

const assertQuestionTitle = (
  title: string,
  action: string,
  locale: string,
): void => {
  if (!title.endsWith("?") && !title.endsWith("؟")) {
    throw new RangeError(
      `a question title ends with a question mark, not "${title}"`,
    );
  }
  if (locale !== "en") return;
  // a label that opens a screen ends with "…", which the title's start does not have
  const start = action.replace(/…$/, "").trimEnd();
  const stem = title.slice(0, -1).trimEnd();
  if (stem !== start && !stem.startsWith(`${start} `)) {
    throw new RangeError(
      `a dialog's action is the start of its title, not "${action}" in "${title}"`,
    );
  }
};

/** While `open`, a press on the scrim does nothing, so focus stays on the dialog's control instead of going to the body. */
function useInertScrim(open: boolean): void {
  useEffect(() => {
    if (!open) return undefined;
    const keepFocus = (event: MouseEvent): void => {
      if (
        event.target instanceof Element &&
        event.target.matches(SCRIM_SELECTOR)
      )
        event.preventDefault();
    };
    // capturing, before the dialog's own handlers see the press
    globalThis.addEventListener("mousedown", keepFocus, true);
    return () => globalThis.removeEventListener("mousedown", keepFocus, true);
  }, [open]);
}

interface LineProps {
  refusal: string | null;
  stillWorking: boolean;
  disabledLine: string | null;
  lineId: string;
}

// one line above the buttons: a refusal takes focus and is not a live region
function LineAboveButtons({
  refusal,
  stillWorking,
  disabledLine,
  lineId,
}: LineProps): ReactNode {
  const dialogWords = useWords("dialog");
  const refusalRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (refusal !== null) refusalRef.current?.focus();
  }, [refusal]);
  if (refusal !== null) {
    return (
      <p
        ref={refusalRef}
        tabIndex={-1}
        data-arrival
        className="flex items-start gap-2 text-ui"
      >
        <TriangleExclamationPointIcon
          aria-hidden="true"
          className="mt-0.5 shrink-0 text-attention"
        />
        {refusal}
      </p>
    );
  }
  if (stillWorking) {
    return (
      <p role="status" aria-live="polite" className="text-ui text-fg-muted">
        {dialogWords.stillWorking}
      </p>
    );
  }
  if (disabledLine === null) return null;
  return (
    <p id={lineId} className="text-ui text-fg-muted">
      {disabledLine}
    </p>
  );
}

// the close question's middle button; disabled while the action runs
function AlternativeButton({
  alternative,
  busy,
  lineId,
  describing,
}: {
  alternative: ConsequenceDialogProps["alternative"];
  busy: boolean;
  lineId: string;
  describing: boolean;
}): ReactNode {
  if (alternative === undefined) return null;
  const disabled = alternative.disabled === true;
  return (
    <Button
      variant={alternative.destructive ? "destructive" : "outline"}
      disabled={busy || disabled}
      aria-describedby={disabled && describing ? lineId : undefined}
      data-tour={alternative.tour}
      focusableWhenDisabled
      onClick={alternative.onAction}
    >
      {alternative.label}
    </Button>
  );
}

/** Throws a RangeError for a question title that does not end with "?" or does not start with `action`. Needs a `TimingProvider`. */
export function ConsequenceDialog({
  open,
  title,
  titledBy = "question",
  body,
  action,
  busyLabel,
  refusal,
  disabledReason,
  destructive,
  actionTour,
  onAction,
  onCancel,
  alternative,
  wide = false,
  children,
}: ConsequenceDialogProps): ReactNode {
  const { locale } = useI18n();
  const dialogWords = useWords("dialog");
  if (titledBy === "question") assertQuestionTitle(title, action, locale);
  const busy = busyLabel !== null;
  const stillWorking = useHeldFor(busy, STILL_WORKING_MS);
  useInertScrim(open);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const lineId = useId();
  const disabledLine =
    disabledReason === undefined || busy
      ? null
      : dialogWords.disabledLine(action, disabledReason);
  const describing = refusal === null && !stillWorking && disabledLine !== null;

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next, details) => {
        if (next) return;
        if (details.reason === "escape-key" && busy && !stillWorking) return;
        onCancel();
      }}
    >
      <AlertDialogContent
        initialFocus={cancelRef}
        className="w-[calc(100%-1.5rem)] gap-4 p-6"
        style={{ maxWidth: wide ? "var(--dialog-w-wide)" : "var(--dialog-w)" }}
      >
        <AlertDialogTitle className="text-title">{title}</AlertDialogTitle>
        <AlertDialogDescription className="text-ui">
          {body}
        </AlertDialogDescription>
        {children}
        <LineAboveButtons
          refusal={refusal}
          stillWorking={stillWorking}
          disabledLine={disabledLine}
          lineId={lineId}
        />
        <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-4">
          <Button ref={cancelRef} variant="outline" onClick={onCancel}>
            {dialogWords.cancel}
          </Button>
          <AlternativeButton
            alternative={alternative}
            busy={busy}
            lineId={lineId}
            describing={describing}
          />
          <BusyButton
            label={refusal === null ? action : dialogWords.tryAgain}
            busyLabel={busyLabel}
            variant={destructive ? "destructive" : "default"}
            disabled={disabledLine !== null}
            aria-describedby={describing ? lineId : undefined}
            data-tour={actionTour}
            onClick={onAction}
          />
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
