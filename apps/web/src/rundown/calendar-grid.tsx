// Shared multi-calendar month grid (Gregorian, Solar Hijri, Lunar Hijri) emitting canonical Gregorian ISO `YYYY-MM-DD`.
import {
  calendarDateToIso,
  daysInCalendarMonth,
  isoToCalendarDate,
  isoToUtcNoon,
  monthCalendarCells,
  resolveSettingChoiceLabel,
  shiftCalendarMonth,
  utcNoonToIso,
} from "@manent/i18n";
import type { CalendarId } from "@manent/i18n";
import { SETTINGS } from "@manent/settings";
import { Button, horizontalStep, useI18n, useWords } from "@manent/ui";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronsLeftIcon,
  ChevronsRightIcon,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent, ReactNode } from "react";
import { isoDateOfInstant, weekdayHeaders } from "./details-rundown-fields.ts";

const DAY_MS = 86_400_000;

const VERTICAL_DAY_OFFSETS: Readonly<Record<string, number>> = Object.freeze({
  ArrowUp: -7,
  ArrowDown: 7,
});

export interface CalendarGridProps {
  /** Selected canonical Gregorian ISO date `YYYY-MM-DD`, or `""` when unset. */
  readonly value: string;
  readonly label: string;
  readonly nowMs: number;
  readonly open?: boolean;
  readonly isDateTaken?: (isoDate: string) => boolean;
  /** Always receives canonical Gregorian ISO `YYYY-MM-DD`. */
  readonly onSelect: (isoDate: string) => void;
  readonly footerExtra?: ReactNode;
}

function initialViewMonth(
  calendar: CalendarId,
  iso: string,
  todayIso: string,
): { readonly year: number; readonly month: number } {
  const parts =
    (iso !== "" ? isoToCalendarDate(calendar, iso) : null) ??
    isoToCalendarDate(calendar, todayIso);
  return parts === null
    ? { year: 2026, month: 11 }
    : { year: parts.year, month: parts.month };
}

function addUtcDays(iso: string, delta: number): string | null {
  const utc = isoToUtcNoon(iso);
  if (utc === null) return null;
  return utcNoonToIso(utc + delta * DAY_MS);
}

/** Accessible 6×7 multi-calendar month picker supporting Gregorian, Solar Hijri and Lunar Hijri with RTL keyboard nav. */
export function CalendarGrid(props: CalendarGridProps): ReactNode {
  const {
    value,
    label,
    nowMs,
    open = true,
    isDateTaken,
    onSelect,
    footerExtra,
  } = props;
  const { dir, calendar, resolved, formatters, overlay } = useI18n();
  const rundownWords = useWords("rundown");
  const todayIso = isoDateOfInstant(nowMs);
  const [view, setView] = useState(() =>
    initialViewMonth(calendar, value, todayIso),
  );
  const gridRef = useRef<HTMLDivElement | null>(null);
  const pendingFocusRef = useRef<string | null>(null);

  useEffect(() => {
    if (open) setView(initialViewMonth(calendar, value, todayIso));
  }, [open, calendar, value, todayIso]);

  useEffect(() => {
    const targetIso = pendingFocusRef.current;
    if (!open || targetIso === null) return;
    pendingFocusRef.current = null;
    const nextButton = gridRef.current?.querySelector(
      `[data-date="${targetIso}"]`,
    ) as HTMLElement | null;
    nextButton?.focus();
  }, [open, view]);

  const weekdays = useMemo(
    () => weekdayHeaders(resolved.weekStart, formatters.formatDay),
    [resolved.weekStart, formatters],
  );
  const cells = useMemo(
    () =>
      monthCalendarCells(calendar, view.year, view.month, resolved.weekStart),
    [calendar, view.year, view.month, resolved.weekStart],
  );
  const weeks = useMemo(() => {
    const rows: (typeof cells)[number][][] = [];
    for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));
    return rows;
  }, [cells]);

  const prevYear = shiftCalendarMonth(view.year, view.month, -12);
  const prevMonth = shiftCalendarMonth(view.year, view.month, -1);
  const nextMonth = shiftCalendarMonth(view.year, view.month, 1);
  const nextYear = shiftCalendarMonth(view.year, view.month, 12);

  const calChoices = SETTINGS.get("appearance.calendar").type.choices ?? [];
  const activeCalChoice = calChoices.find((c) => c.value === calendar);
  const activeCalLabel = resolveSettingChoiceLabel(
    overlay,
    "appearance.calendar",
    calendar,
    activeCalChoice?.label ?? calendar,
  );

  const focusDate = (targetIso: string): void => {
    const targetParts = isoToCalendarDate(calendar, targetIso);
    if (
      targetParts !== null &&
      (targetParts.year !== view.year || targetParts.month !== view.month)
    ) {
      pendingFocusRef.current = targetIso;
      setView({ year: targetParts.year, month: targetParts.month });
      return;
    }
    const nextButton = gridRef.current?.querySelector(
      `[data-date="${targetIso}"]`,
    ) as HTMLElement | null;
    nextButton?.focus();
  };

  const handleDayKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    iso: string,
    dayIndexInWeek: number,
  ): void => {
    const hStep = horizontalStep(event.key, event.currentTarget);
    const delta = hStep !== 0 ? hStep : VERTICAL_DAY_OFFSETS[event.key];
    if (delta !== undefined) {
      event.preventDefault();
      const targetIso = addUtcDays(iso, delta);
      if (targetIso !== null) focusDate(targetIso);
      return;
    }
    if (event.key === "Home") {
      event.preventDefault();
      const targetIso = addUtcDays(iso, -dayIndexInWeek);
      if (targetIso !== null) focusDate(targetIso);
      return;
    }
    if (event.key === "End") {
      event.preventDefault();
      const targetIso = addUtcDays(iso, 6 - dayIndexInWeek);
      if (targetIso !== null) focusDate(targetIso);
      return;
    }
    if (event.key === "PageUp" || event.key === "PageDown") {
      event.preventDefault();
      const parts = isoToCalendarDate(calendar, iso);
      if (parts === null) return;
      const step =
        (event.shiftKey ? 12 : 1) * (event.key === "PageUp" ? -1 : 1);
      const shifted = shiftCalendarMonth(parts.year, parts.month, step);
      const lastDay = daysInCalendarMonth(
        calendar,
        shifted.year,
        shifted.month,
      );
      const targetIso = calendarDateToIso(
        calendar,
        shifted.year,
        shifted.month,
        Math.min(parts.day, lastDay),
      );
      if (targetIso !== null) focusDate(targetIso);
    }
  };

  return (
    <div dir={dir} className="flex flex-col gap-2" data-calendar={calendar}>
      <div className="flex items-center justify-between gap-1">
        <div className="flex items-center">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="cursor-pointer"
            data-calendar-nav="prev-year"
            aria-label={rundownWords.datePickerPreviousYear}
            onClick={() => setView(prevYear)}
          >
            <ChevronsLeftIcon
              aria-hidden="true"
              className="mn-dir-icon size-icon"
            />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="cursor-pointer"
            data-calendar-nav="prev-month"
            aria-label={rundownWords.datePickerPreviousMonth}
            onClick={() => setView(prevMonth)}
          >
            <ChevronLeftIcon
              aria-hidden="true"
              className="mn-dir-icon size-icon"
            />
          </Button>
        </div>
        <span
          aria-live="polite"
          aria-atomic="true"
          data-calendar-month=""
          className="px-1 text-ui font-medium text-fg tabular-nums"
        >
          {formatters.formatMonthYear(view.year, view.month)}
        </span>
        <div className="flex items-center">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="cursor-pointer"
            data-calendar-nav="next-month"
            aria-label={rundownWords.datePickerNextMonth}
            onClick={() => setView(nextMonth)}
          >
            <ChevronRightIcon
              aria-hidden="true"
              className="mn-dir-icon size-icon"
            />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="cursor-pointer"
            data-calendar-nav="next-year"
            aria-label={rundownWords.datePickerNextYear}
            onClick={() => setView(nextYear)}
          >
            <ChevronsRightIcon
              aria-hidden="true"
              className="mn-dir-icon size-icon"
            />
          </Button>
        </div>
      </div>

      <div
        ref={gridRef}
        role="grid"
        aria-label={label}
        className="flex flex-col gap-1"
      >
        <div role="row" className="grid grid-cols-7 gap-1">
          {weekdays.map((dayName) => (
            <div
              key={dayName}
              role="columnheader"
              className="flex h-control-sm min-w-8 items-center justify-center whitespace-nowrap px-0.5 text-micro text-fg-muted"
            >
              {dayName}
            </div>
          ))}
        </div>
        {weeks.map((week, weekIndex) => (
          <div
            key={week[0]?.iso ?? weekIndex}
            role="row"
            className="grid grid-cols-7 gap-1"
          >
            {week.map((cell, dayIndex) => {
              const selected = cell.iso === value;
              const isToday = cell.iso === todayIso;
              const taken = !selected && (isDateTaken?.(cell.iso) ?? false);
              const formattedDay = formatters.formatAirDate(cell.iso, nowMs);
              const dayLabel = taken
                ? `${formattedDay} — ${rundownWords.dateHasRundown}`
                : formattedDay;
              const dayClass = selected
                ? "relative h-control-sm w-8 cursor-pointer rounded-control bg-selected text-ui font-medium text-fg tabular-nums ring-1 ring-focus"
                : cell.inMonth
                  ? isToday
                    ? "relative h-control-sm w-8 cursor-pointer rounded-control text-ui font-semibold text-fg-accent tabular-nums transition-colors hover:bg-subtle active:bg-control"
                    : "relative h-control-sm w-8 cursor-pointer rounded-control text-ui text-fg tabular-nums transition-colors hover:bg-subtle active:bg-control"
                  : "relative h-control-sm w-8 cursor-pointer rounded-control text-ui text-fg-muted tabular-nums transition-colors hover:bg-subtle active:bg-control";
              return (
                <div
                  key={cell.iso}
                  role="gridcell"
                  className="flex justify-center"
                >
                  <button
                    type="button"
                    data-date={cell.iso}
                    data-cal-date={`${cell.year}-${cell.month}-${cell.day}`}
                    data-taken={taken ? "true" : undefined}
                    aria-label={dayLabel}
                    title={taken ? rundownWords.dateHasRundown : undefined}
                    aria-pressed={selected}
                    aria-current={isToday ? "date" : undefined}
                    className={dayClass}
                    onClick={() => onSelect(cell.iso)}
                    onKeyDown={(event) =>
                      handleDayKeyDown(event, cell.iso, dayIndex)
                    }
                  >
                    {formatters.formatCount(cell.day)}
                    {taken ? (
                      <span
                        aria-hidden="true"
                        className="absolute bottom-0.5 left-1/2 size-1 -translate-x-1/2 rounded-full bg-fg-muted"
                      />
                    ) : null}
                  </button>
                </div>
              );
            })}
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-line pt-2">
        <Button
          type="button"
          variant="ghost"
          size="xs"
          data-calendar-today=""
          aria-label={rundownWords.datePickerJumpToday}
          className="cursor-pointer text-meta text-fg"
          onClick={() => onSelect(todayIso)}
        >
          {rundownWords.datePickerToday}
        </Button>
        <span data-calendar-hint="" className="text-micro text-fg-muted">
          {rundownWords.datePickerCalendarHint(activeCalLabel)}
        </span>
      </div>
      {footerExtra}
    </div>
  );
}
