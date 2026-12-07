// Month-calendar date picker popover for Details → Rundown, built on stock Popover, Button and shared CalendarGrid.
import { Button, Popover, PopoverContent, PopoverTrigger } from "@manent/ui";
import { ChevronDownIcon } from "lucide-react";
import { useState } from "react";
import type { ReactNode } from "react";
import { CalendarGrid } from "./calendar-grid.tsx";

export interface DatePickerPopoverProps {
  readonly id: string;
  readonly value: string;
  readonly formattedValue: string;
  readonly label: string;
  readonly readOnly: boolean;
  readonly describedBy: string | undefined;
  readonly nowMs: number;
  readonly isDateTaken?: (isoDate: string) => boolean;
  readonly onSelect: (isoDate: string) => void;
}

/** Bordered Date field trigger opening a transient multi-calendar popover; read-only disables opening. */
export function DatePickerPopover(props: DatePickerPopoverProps): ReactNode {
  const {
    id,
    value,
    formattedValue,
    label,
    readOnly,
    describedBy,
    nowMs,
    isDateTaken,
    onSelect,
  } = props;
  const [open, setOpen] = useState(false);

  const handleOpenChange = (nextOpen: boolean): void => {
    setOpen(readOnly ? false : nextOpen);
  };

  const triggerButton = (
    <Button
      id={id}
      type="button"
      variant="outline"
      aria-describedby={describedBy}
      aria-disabled={readOnly ? true : undefined}
      className={
        readOnly
          ? "h-control w-full cursor-not-allowed justify-between text-ui font-normal opacity-50"
          : "h-control w-full cursor-pointer justify-between text-ui font-normal"
      }
    >
      <span className="truncate tabular-nums">{formattedValue}</span>
      <ChevronDownIcon
        aria-hidden="true"
        className="size-icon shrink-0 text-fg-muted"
      />
    </Button>
  );

  if (readOnly) return triggerButton;

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger render={triggerButton} />
      <PopoverContent align="start" className="w-auto p-3">
        <CalendarGrid
          value={value}
          label={label}
          nowMs={nowMs}
          open={open}
          isDateTaken={isDateTaken}
          onSelect={(iso) => {
            setOpen(false);
            onSelect(iso);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
