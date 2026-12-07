// The one list of checks that Details and every Send form draw: each sentence after its mark, with the check's action
// when it offers one and Flag (or "Flagged for …") for editors/owners, or the sentence saying nothing needs a look.
import { Button, EMPTY_UI_CATALOG, useI18n, useWords } from "@manent/ui";
import type { UiLocaleCatalog } from "@manent/ui";
import { useContext, useMemo, useState, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import {
  liveEditor,
  subscribeLiveEditors,
} from "../editor-host/live-editor.ts";
import { CheckMark } from "../send/check-mark.tsx";
import { useServices } from "../services/context.tsx";
import { PeopleContext } from "../state/bridge-contexts.ts";
import { useComments, useRetainComments } from "../state/comments.store.ts";
import type { PersonPresent } from "../state/people.store.ts";
import {
  detailOfCheck,
  docIdOfChecks,
  recordChecksDoc,
  useChecksVersion,
  warmChecksContext,
} from "./checks-context.ts";
import { FlagControl } from "./flag-picker.tsx";
import { CHECK_SOURCES } from "./sources.ts";
import type { Check } from "./sources.ts";

export interface FoundCheck extends Check {
  /** Unique across every source. */
  readonly key: string;
}

const NO_PEOPLE: readonly PersonPresent[] = Object.freeze([]);
const COLLAPSE_THRESHOLD = 3;
const noop = (): void => {};

function useOptionalPeople(): readonly PersonPresent[] {
  const source = useContext(PeopleContext);
  return useSyncExternalStore(
    source === null ? () => noop : source.subscribe,
    source === null ? () => NO_PEOPLE : source.get,
    () => NO_PEOPLE,
  );
}

/** What every source finds in `docId` now, in the order of CHECK_SOURCES. It walks the script: never on a keystroke. */
export function findChecks(
  docId: string,
  catalog?: UiLocaleCatalog,
): readonly FoundCheck[] {
  warmChecksContext(docId);
  const found: FoundCheck[] = CHECK_SOURCES.flatMap((source) =>
    source
      .find(docId, catalog)
      .map((check) => ({ ...check, key: `${source.id}:${check.id}` })),
  );
  recordChecksDoc(found, docId);
  return found;
}

function CollapsibleChecks(props: {
  count: number;
  collapsible: boolean;
  children: ReactNode;
}): ReactNode {
  const { count, collapsible, children } = props;
  const checksWords = useWords("checks");
  const [expanded, setExpanded] = useState(false);
  if (!collapsible || count <= COLLAPSE_THRESHOLD) return children;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <span className="flex min-w-0 items-center gap-2">
          <CheckMark ok={false} />
          <span className="min-w-0 flex-1">{checksWords.summary(count)}</span>
        </span>
        <Button
          variant="outline"
          size="sm"
          aria-expanded={expanded}
          className="shrink-0"
          onClick={() => setExpanded((open) => !open)}
        >
          {expanded ? checksWords.hide : checksWords.showAll}
        </Button>
      </div>
      {expanded ? children : null}
    </div>
  );
}

function LiveChecksList(props: {
  docId: string;
  initial: readonly FoundCheck[];
  collapsible: boolean;
}): ReactNode {
  const { docId, initial, collapsible } = props;
  const { uiCatalog } = useI18n();
  const checksWords = useWords("checks");
  const services = useServices();
  useRetainComments(docId, services);
  const commentsState = useComments(docId);
  const presentPeople = useOptionalPeople();
  const contextVersion = useChecksVersion(docId, services);
  const editor = useSyncExternalStore(subscribeLiveEditors, () =>
    liveEditor(docId),
  );
  // Recomputes when async inputs (names, targetPages, lastSent) arrive or when `initial` refreshes, never on keystrokes.
  const checks = useMemo(
    () =>
      contextVersion === 0 && uiCatalog === EMPTY_UI_CATALOG
        ? initial
        : findChecks(docId, uiCatalog),
    [docId, initial, contextVersion, uiCatalog],
  );
  if (checks.length === 0)
    return (
      <p className="flex items-center gap-2 text-ui text-fg-muted">
        <CheckMark ok={true} />
        <span>{checksWords.nothing}</span>
      </p>
    );
  const canFlag =
    commentsState.canEdit &&
    commentsState.access === "edit" &&
    editor !== null &&
    editor.editable;
  return (
    <CollapsibleChecks count={checks.length} collapsible={collapsible}>
      <ul className="@container flex flex-col gap-2">
        {checks.map(({ key, sentence, action }) => {
          const detail = detailOfCheck(docId, key);
          const anchor = detail?.anchor ?? null;
          const jump =
            anchor !== null && editor !== null
              ? (): void => {
                  services.editor.run({
                    kind: "go_to",
                    blockId: anchor.blockId,
                    offset: anchor.start,
                  });
                }
              : null;
          return (
            <li
              key={key}
              className="group flex flex-wrap items-start gap-x-2 gap-y-1.5"
            >
              <CheckMark ok={false} />
              {jump !== null ? (
                <button
                  type="button"
                  title={checksWords.jumpToLine}
                  onClick={jump}
                  className="min-w-0 flex-1 cursor-pointer text-start text-ui text-fg underline-offset-2 hover:underline"
                >
                  {sentence}
                </button>
              ) : (
                <span className="min-w-0 flex-1">{sentence}</span>
              )}
              <div className="flex shrink-0 items-center gap-1.5 @max-[20rem]:ms-5 @max-[20rem]:w-full">
                {action === null ? null : (
                  <Button variant="outline" size="sm" onClick={action.run}>
                    {action.label}
                  </Button>
                )}
                <FlagControl
                  docId={docId}
                  checkKey={key}
                  sentence={sentence}
                  subject={detail?.subject ?? sentence}
                  anchor={anchor}
                  canFlag={canFlag}
                  flags={commentsState.flags}
                  threads={commentsState.threads}
                  knownPeople={commentsState.people}
                  presentPeople={presentPeople}
                  quiet={collapsible}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </CollapsibleChecks>
  );
}

export function ChecksList(props: {
  checks: readonly FoundCheck[];
  collapsible?: boolean;
}): ReactNode {
  const { checks, collapsible = false } = props;
  const checksWords = useWords("checks");
  const docId = docIdOfChecks(checks);
  if (docId !== null)
    return (
      <LiveChecksList
        docId={docId}
        initial={checks}
        collapsible={collapsible}
      />
    );
  if (checks.length === 0)
    return (
      <p className="flex items-center gap-2 text-ui text-fg-muted">
        <CheckMark ok={true} />
        <span>{checksWords.nothing}</span>
      </p>
    );
  return (
    <CollapsibleChecks count={checks.length} collapsible={collapsible}>
      <ul className="flex flex-col gap-2">
        {checks.map(({ key, sentence, action }) => (
          <li key={key} className="group flex items-start gap-2">
            <CheckMark ok={false} />
            <span className="min-w-0 flex-1">{sentence}</span>
            {action === null ? null : (
              <Button variant="outline" size="sm" onClick={action.run}>
                {action.label}
              </Button>
            )}
          </li>
        ))}
      </ul>
    </CollapsibleChecks>
  );
}
