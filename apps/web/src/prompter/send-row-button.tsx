// A row's inline Send button in the Prompter column, held back while its story has changes waiting to sync.
import { Button, Tooltip, TooltipContent, TooltipTrigger } from "@manent/ui";
import type { UiWordTables } from "@manent/ui";
import { useId } from "react";
import type { ReactNode } from "react";

export function SendRowButton(props: {
  readonly title: string;
  readonly waiting: number;
  readonly sending: boolean;
  readonly words: UiWordTables["prompter"];
  onSend(): void;
}): ReactNode {
  const { title, waiting, sending, words, onSend } = props;
  const reasonId = useId();
  const label = words.sendRowLabel(title);
  if (waiting > 0) {
    const waitingText = words.waitingChanges(waiting);
    return (
      <>
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                variant="outline"
                size="sm"
                data-tour="prompter.send"
                aria-disabled="true"
                aria-describedby={reasonId}
                aria-label={label}
                className="shrink-0 cursor-not-allowed opacity-50"
                onPointerDown={(event) => event.stopPropagation()}
                onClick={(event) => {
                  event.stopPropagation();
                }}
              />
            }
          >
            {words.send}
          </TooltipTrigger>
          <TooltipContent>{waitingText}</TooltipContent>
        </Tooltip>
        <span id={reasonId} className="sr-only">
          {waitingText}
        </span>
      </>
    );
  }
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      data-tour="prompter.send"
      disabled={sending}
      aria-label={label}
      className={
        sending ? "shrink-0 cursor-not-allowed" : "shrink-0 cursor-pointer"
      }
      onPointerDown={(event) => event.stopPropagation()}
      onClick={(event) => {
        event.stopPropagation();
        onSend();
      }}
    >
      {words.send}
    </Button>
  );
}
