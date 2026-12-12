// Comment/reply/note composer field with @mention autocomplete, full listbox ARIA, offline fallback and keyboard submit.
import { Avatar, Button, Skeleton, Textarea, useWords } from "@manent/ui";
import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent, ReactNode } from "react";
import { initialsOf } from "../initials.ts";
import { isWholeMention, mentionToken } from "./comments-format.ts";
import type { CommentPerson } from "./people-request.ts";

interface MentionMatch {
  readonly start: number;
  readonly end: number;
  readonly query: string;
}

interface ChosenMention {
  readonly userId: string;
  readonly start: number;
  readonly end: number;
}

/** Keep only complete selections in the unchanged text on either side of an edit. */
function moveMentions(
  chosen: readonly ChosenMention[],
  before: string,
  after: string,
  caret: number,
  replaceFrom = caret,
): readonly ChosenMention[] {
  if (chosen.length === 0) return chosen;
  let prefix = 0;
  while (prefix < replaceFrom && before[prefix] === after[prefix]) prefix++;
  const delta = after.length - before.length;
  const sameTail = before.endsWith(after.slice(caret));
  return chosen.flatMap((mark) => {
    if (mark.end <= prefix)
      return isWholeMention(after, mark.start, mark.end) ? [mark] : [];
    const start = mark.start + delta;
    const end = mark.end + delta;
    if (!sameTail || start < caret || !isWholeMention(after, start, end))
      return [];
    return [{ userId: mark.userId, start, end }];
  });
}

const MENTION_TRIGGER = /(?:^|\s)@([^\s]*)$/;
const MENTION_SKELETON_WIDTHS = ["w-24", "w-32", "w-20"] as const;

function activeMention(text: string, caret: number): MentionMatch | null {
  const before = text.slice(0, caret);
  const match = MENTION_TRIGGER.exec(before);
  if (match === null) return null;
  const query = match[1] ?? "";
  const atPos = before.lastIndexOf("@");
  if (atPos === -1) return null;
  return { start: atPos, end: caret, query };
}

export function MentionField(props: {
  placeholder: string;
  submitLabel: string;
  autoFocus?: boolean;
  mentions: boolean;
  people: readonly CommentPerson[];
  peopleState: "idle" | "loaded" | "offline";
  leadingAction?: ReactNode;
  inputDemoTarget?: string;
  submitDemoTarget?: string;
  onLoadPeople?: () => void;
  onSubmit(payload: {
    body: string;
    mentionedUserIds: readonly string[];
  }): boolean | void;
}): ReactNode {
  const {
    placeholder,
    submitLabel,
    autoFocus = false,
    mentions,
    people,
    peopleState,
    leadingAction,
    inputDemoTarget,
    submitDemoTarget,
    onLoadPeople,
    onSubmit,
  } = props;
  const listboxId = useId();
  const commentsWords = useWords("comments");
  const [value, setValue] = useState("");
  const [caret, setCaret] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [chosen, setChosen] = useState<readonly ChosenMention[]>([]);
  const [requested, setRequested] = useState(false);
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const onLoadPeopleRef = useRef(onLoadPeople);
  onLoadPeopleRef.current = onLoadPeople;

  useEffect(() => {
    if (autoFocus) fieldRef.current?.focus();
  }, [autoFocus]);

  const mention = mentions && menuOpen ? activeMention(value, caret) : null;
  const query = mention?.query.toLowerCase() ?? "";
  const filtered =
    mention === null
      ? []
      : people.filter((p) => p.name.toLowerCase().includes(query));
  const hasLoader = onLoadPeople !== undefined;
  const mentionActive = mention !== null;
  const clampedIndex =
    filtered.length > 0 ? Math.min(selectedIndex, filtered.length - 1) : -1;
  const activeOptionId =
    mentionActive && clampedIndex >= 0
      ? `${listboxId}-opt-${clampedIndex}`
      : undefined;

  useEffect(() => {
    if (peopleState !== "idle") {
      setRequested(false);
      return;
    }
    if (mentionActive && hasLoader) {
      setRequested(true);
      onLoadPeopleRef.current?.();
    }
  }, [mentionActive, hasLoader, peopleState]);

  const loadingPeople =
    hasLoader && requested && peopleState === "idle" && people.length === 0;

  const pickPerson = (person: CommentPerson): void => {
    if (mention === null) return;
    const token = mentionToken(person.name, commentsWords);
    const next = `${value.slice(0, mention.start)}${token} ${value.slice(mention.end)}`;
    const nextCaret = mention.start + token.length + 1;
    setValue(next);
    setCaret(nextCaret);
    setMenuOpen(false);
    setSelectedIndex(0);
    setChosen([
      ...moveMentions(chosen, value, next, nextCaret, mention.start),
      {
        userId: person.userId,
        start: mention.start,
        end: mention.start + token.length,
      },
    ]);
    queueMicrotask(() => {
      const el = fieldRef.current;
      if (el !== null) {
        el.focus();
        el.setSelectionRange(nextCaret, nextCaret);
      }
    });
  };

  const submit = (): void => {
    const trimmed = value.trim();
    if (trimmed === "") return;
    const mentionedUserIds = [...new Set(chosen.map((mark) => mark.userId))];
    if (onSubmit({ body: trimmed, mentionedUserIds }) === false) return;
    setValue("");
    setCaret(0);
    setMenuOpen(false);
    setChosen([]);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>): void => {
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (mention !== null) {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        setMenuOpen(false);
        return;
      }
      if (event.key === "ArrowDown" && filtered.length > 0) {
        event.preventDefault();
        setSelectedIndex((i) => (i + 1) % filtered.length);
        return;
      }
      if (event.key === "ArrowUp" && filtered.length > 0) {
        event.preventDefault();
        setSelectedIndex((i) => (i - 1 + filtered.length) % filtered.length);
        return;
      }
      if (
        (event.key === "Enter" || event.key === "Tab") &&
        filtered.length > 0
      ) {
        event.preventDefault();
        const picked = filtered[clampedIndex];
        if (picked !== undefined) pickPerson(picked);
        return;
      }
    }
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      submit();
    }
  };

  return (
    <div className="relative flex flex-col gap-2">
      {loadingPeople ? (
        <p role="status" aria-live="polite" className="sr-only">
          {commentsWords.loadingPeople}
        </p>
      ) : null}
      {mention === null ? null : (
        <div
          id={listboxId}
          role="listbox"
          aria-busy={loadingPeople || undefined}
          aria-label={placeholder}
          className="flex max-h-40 flex-col overflow-y-auto rounded-md bg-overlay p-1 text-ui shadow-overlay ring-1 ring-line"
        >
          {peopleState === "offline" && people.length === 0 ? (
            <p className="px-2 py-1 text-meta text-fg-muted">
              {commentsWords.peopleOffline}
            </p>
          ) : loadingPeople ? (
            <div className="flex flex-col gap-1 p-1">
              {MENTION_SKELETON_WIDTHS.map((width, index) => (
                <div
                  key={index}
                  aria-hidden="true"
                  className="flex items-center gap-2 px-1 py-1"
                >
                  <Skeleton className="size-avatar-sm shrink-0 rounded-full" />
                  <Skeleton className={`h-3 ${width}`} />
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <p className="px-2 py-1 text-meta text-fg-muted">
              {commentsWords.noMatches}
            </p>
          ) : (
            filtered.map((person, index) => {
              const highlighted = index === clampedIndex;
              return (
                <button
                  key={person.userId}
                  id={`${listboxId}-opt-${index}`}
                  type="button"
                  role="option"
                  aria-selected={highlighted}
                  data-highlighted={highlighted ? "" : undefined}
                  onMouseDown={(event) => {
                    event.preventDefault();
                    pickPerson(person);
                  }}
                  className={
                    highlighted
                      ? "flex w-full cursor-pointer items-center gap-2 rounded border-s-2 border-accent-solid bg-control px-2 py-1 text-start text-fg"
                      : "flex w-full cursor-pointer items-center gap-2 rounded px-2 py-1 text-start text-fg hover:bg-subtle"
                  }
                >
                  <Avatar
                    name={person.name}
                    initials={initialsOf(person.name)}
                    colour={null}
                    size="sm"
                    decorative
                  />
                  <span className="truncate">{person.name}</span>
                </button>
              );
            })
          )}
        </div>
      )}
      <Textarea
        ref={fieldRef}
        rows={2}
        value={value}
        data-demo-target={inputDemoTarget}
        placeholder={placeholder}
        aria-label={placeholder}
        aria-expanded={mentions ? mentionActive : undefined}
        aria-controls={mentionActive ? listboxId : undefined}
        aria-activedescendant={activeOptionId}
        aria-autocomplete={mentions ? "list" : undefined}
        onChange={(event) => {
          const next = event.target.value;
          const pos = event.target.selectionStart ?? next.length;
          setChosen(moveMentions(chosen, value, next, pos));
          setValue(next);
          setCaret(pos);
          setMenuOpen(mentions && activeMention(next, pos) !== null);
          setSelectedIndex(0);
        }}
        onSelect={(event) => {
          const pos = event.currentTarget.selectionStart ?? value.length;
          setCaret(pos);
        }}
        onBlur={() => setMenuOpen(false)}
        onKeyDown={onKeyDown}
        className="min-h-14 resize-none text-ui"
      />
      <div
        className={
          leadingAction !== undefined
            ? "flex items-center justify-between gap-2"
            : "flex justify-end"
        }
      >
        {leadingAction}
        <Button
          size="sm"
          data-demo-target={submitDemoTarget}
          disabled={value.trim() === ""}
          onClick={submit}
        >
          {submitLabel}
        </Button>
      </div>
    </div>
  );
}
