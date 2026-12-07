// The Find bar: a field with clear button, live match count, previous, next, collapsible Replace and close.
import { cn } from "cn";
import {
  ChevronDownIcon,
  ChevronUpIcon,
  SearchIcon,
  XIcon,
} from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import type { KeyboardEvent, ReactNode } from "react";
import { useWords } from "../../i18n-react/context.tsx";
import { Button } from "../stock/button.tsx";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "../stock/input-group.tsx";
import { Input } from "../stock/input.tsx";

export interface FindBarProps {
  readonly find: string;
  onFindChange(text: string): void;
  readonly count: number;
  /** The match the selection holds, from 1; null when it holds none. */
  readonly current: number | null;
  /** Each new value takes focus to the field and selects its text. */
  readonly focusKey: number;
  /** False for a person who cannot edit: Replace is not drawn. */
  readonly replaceable: boolean;
  onStep(direction: 1 | -1): void;
  onReplace(text: string): void;
  onReplaceAll(text: string): void;
  onClose(): void;
}

/** Enter, unless an input method is composing. */
const isEnter = (event: KeyboardEvent): boolean =>
  event.key === "Enter" &&
  !event.nativeEvent.isComposing &&
  event.keyCode !== 229;

function ReplaceFields(props: {
  disabled: boolean;
  onStep(direction: 1 | -1): void;
  onReplace(text: string): void;
  onReplaceAll(text: string): void;
}): ReactNode {
  const findWords = useWords("find");
  const [text, setText] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  useLayoutEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);
  return (
    <>
      <Input
        ref={inputRef}
        dir="auto"
        aria-label={findWords.replaceWith}
        placeholder={findWords.replaceWith}
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (!isEnter(event)) return;
          event.preventDefault();
          if (event.shiftKey) props.onStep(-1);
          else props.onReplace(text);
        }}
        className="h-control min-w-0 flex-1 text-ui"
      />
      <Button
        variant="outline"
        size="sm"
        disabled={props.disabled}
        onClick={() => props.onReplace(text)}
        className="shrink-0"
      >
        {findWords.replace}
      </Button>
      <Button
        variant="ghost"
        size="sm"
        disabled={props.disabled}
        onClick={() => props.onReplaceAll(text)}
        className="shrink-0"
      >
        {findWords.replaceAll}
      </Button>
    </>
  );
}

/** Enter in the field goes to the next match, Shift+Enter to the previous one; Escape closes the bar. */
export function FindBar(props: FindBarProps): ReactNode {
  const { find, count, current, focusKey, onStep, onClose } = props;
  const findWords = useWords("find");
  const [replacing, setReplacing] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  useLayoutEffect(() => {
    field.current?.focus();
    field.current?.select();
  }, [focusKey]);
  const noMatches = find !== "" && count === 0;
  return (
    <div
      role="search"
      aria-label={findWords.find}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }}
      className="pointer-events-auto flex w-[min(26rem,calc(100vw-2rem))] max-w-full flex-col gap-1.5 rounded-surface border border-line bg-overlay px-2 py-1.5 text-ui shadow-overlay animate-in fade-in-0 duration-(--dur-fast) ease-out"
    >
      <div className="flex items-center gap-1">
        <InputGroup className="h-control min-w-0 flex-1">
          <InputGroupAddon align="inline-start">
            <SearchIcon aria-hidden="true" className="size-icon" />
          </InputGroupAddon>
          <InputGroupInput
            ref={field}
            type="search"
            dir="auto"
            aria-label={findWords.find}
            placeholder={findWords.find}
            value={find}
            onChange={(event) => props.onFindChange(event.target.value)}
            onKeyDown={(event) => {
              if (!isEnter(event)) return;
              event.preventDefault();
              onStep(event.shiftKey ? -1 : 1);
            }}
            className="text-ui"
          />
          {find === "" ? null : (
            <InputGroupAddon align="inline-end">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={findWords.clearFind}
                className="size-6 cursor-pointer text-fg-muted hover:text-fg"
                onClick={() => {
                  props.onFindChange("");
                  field.current?.focus();
                }}
              >
                <XIcon aria-hidden="true" className="size-3.5" />
              </Button>
            </InputGroupAddon>
          )}
        </InputGroup>
        <span
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className={cn(
            "shrink-0 text-meta tabular-nums whitespace-nowrap",
            find === "" ? null : "px-1",
            noMatches ? "font-medium text-attention" : "text-fg-muted",
          )}
        >
          {find === "" ? null : findWords.count(current, count)}
        </span>
        <span aria-hidden="true" className="mx-0.5 h-4 w-px shrink-0 bg-line" />
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={findWords.previous}
          disabled={count === 0}
          onClick={() => onStep(-1)}
          className="shrink-0"
        >
          <ChevronUpIcon aria-hidden="true" />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={findWords.next}
          disabled={count === 0}
          onClick={() => onStep(1)}
          className="shrink-0"
        >
          <ChevronDownIcon aria-hidden="true" />
        </Button>
        {props.replaceable ? (
          <Button
            variant={replacing ? "outline" : "ghost"}
            size="sm"
            aria-expanded={replacing}
            onClick={() => setReplacing((open) => !open)}
            className="shrink-0 px-1.5 text-meta"
          >
            {findWords.replace}
          </Button>
        ) : null}
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={findWords.close}
          onClick={onClose}
          className="shrink-0"
        >
          <XIcon
            aria-hidden="true"
            className="text-fg-muted group-hover/button:text-fg"
          />
        </Button>
      </div>
      {props.replaceable && replacing ? (
        <div className="flex items-center gap-1.5 border-t border-line pt-1.5">
          <ReplaceFields
            disabled={count === 0}
            onStep={onStep}
            onReplace={props.onReplace}
            onReplaceAll={props.onReplaceAll}
          />
        </div>
      ) : null}
    </div>
  );
}
