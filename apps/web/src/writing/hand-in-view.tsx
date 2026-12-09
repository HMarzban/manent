// The Hand in view of the History tab: what the person's private copy changed against the room's script, by scene and
// drawn on the page as Compare draws changes, then Hand in's consequence dialog. Its heading says what is shown, so the
// state bar keeps the privacy line.
import {
  Button,
  ConsequenceDialog,
  Skeleton,
  messageFor,
  useI18n,
  useSubscribable,
  useWords,
} from "@manent/ui";
import { useEffect, useId, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useEnvironment, useServices } from "../services/context.tsx";
import { writingActions } from "../state/writing.store.ts";
import { compareCopy } from "./compare-copy.ts";
import type { CopyChanges } from "./compare-copy.ts";
import { handInShown } from "./hand-in.ts";
import { startHandIn } from "./hand-in-flow.ts";
import { handInPrivateCopy } from "./requests.ts";

// the live page's changes, which reach the editor, load with it
const loadChanges = () => import("../editor-host/changes.ts");

type CopyChangesState =
  | { readonly kind: "loading" }
  | { readonly kind: "ready"; readonly changes: CopyChanges }
  | { readonly kind: "unavailable" };

const CHANGES_LOADING: CopyChangesState = Object.freeze({ kind: "loading" });
const CHANGES_UNAVAILABLE: CopyChangesState = Object.freeze({
  kind: "unavailable",
});

function useOnline(): boolean {
  const [online, setOnline] = useState(
    () => typeof navigator === "undefined" || navigator.onLine !== false,
  );
  useEffect(() => {
    const onOnline = (): void => setOnline(true);
    const onOffline = (): void => setOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);
  return online;
}

/** The copy's changes, drawn on the live page while shown. */
function useCopyChanges(docId: string, attempt: number): CopyChangesState {
  const services = useServices();
  const privateDocId = writingActions.openTarget(docId);
  const [state, setState] = useState<CopyChangesState>(CHANGES_LOADING);
  useEffect(() => {
    let shown = true;
    setState(CHANGES_LOADING);
    void compareCopy(services, docId, privateDocId).then(
      (read) => {
        if (!shown) return;
        if (read === null) {
          setState(CHANGES_UNAVAILABLE);
          return;
        }
        setState({ kind: "ready", changes: read });
        void loadChanges().then(({ showChanges }) => {
          if (shown)
            showChanges(docId, {
              baseline: read.room,
              comparison: read.comparison,
              display: "page",
            });
        });
      },
      () => {
        if (shown) setState(CHANGES_UNAVAILABLE);
      },
    );
    return () => {
      shown = false;
      void loadChanges().then(({ showChanges }) => showChanges(docId, null));
    };
  }, [services, docId, privateDocId, attempt]);
  return state;
}

/** Hand in's consequence dialog: the request goes once per press, and a retry carries the same key. */
function HandInDialog(props: {
  open: boolean;
  docId: string;
  scenes: number;
  onCancel(): void;
}): ReactNode {
  const { open, docId, scenes } = props;
  const services = useServices();
  const { now, randomId } = useEnvironment();
  const writingWords = useWords("writing");
  const libraryWords = useWords("library");
  const online = useOnline();
  const title = useSubscribable(services.library.documentTitle(docId));
  const [busy, setBusy] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);
  const key = useRef<string | null>(null);
  const cancel = useRef<(() => void) | null>(null);
  // Cancel stays open while the dialog is busy: closed before the request goes, nothing is handed in
  const shown = useRef(true);
  useEffect(() => {
    shown.current = true;
    return () => {
      shown.current = false;
      cancel.current?.();
    };
  }, []);
  useEffect(() => {
    if (open) return;
    cancel.current?.();
    cancel.current = null;
    key.current = null;
    setBusy(false);
    setRefusal(null);
  }, [open]);
  const handIn = async (): Promise<void> => {
    if (!online) return;
    // a key is 32 lower-case hex digits
    key.current ??= randomId().replaceAll("-", "");
    setBusy(true);
    setRefusal(null);
    const started = startHandIn(services, docId, {
      key: key.current,
      now,
      request: (request) => handInPrivateCopy(services.userId, request),
      words: writingWords,
    });
    cancel.current = started.cancel;
    const outcome = await started.outcome;
    // closed meanwhile: a hand-in that went through is said in the message slot
    if (outcome === null || !shown.current) return;
    setBusy(false);
    if (!outcome.ok) setRefusal(writingWords.handInRefusals[outcome.code]);
  };
  return (
    <ConsequenceDialog
      open={open}
      title={writingWords.handInTitle(scenes)}
      body={writingWords.handInBody(
        scenes,
        title ?? libraryWords.untitledScript,
      )}
      action={writingWords.handInAction(scenes)}
      busyLabel={busy ? writingWords.handingIn(scenes) : null}
      refusal={refusal}
      disabledReason={online ? undefined : writingWords.needsConnection}
      destructive={false}
      actionTour="hand_in:confirm"
      onAction={() => void handIn()}
      onCancel={props.onCancel}
    />
  );
}

function HandIn(props: { docId: string }): ReactNode {
  const { docId } = props;
  const { editor, messages } = useServices();
  const { dom } = useEnvironment();
  const { uiCatalog } = useI18n();
  const writingWords = useWords("writing");
  const [attempt, setAttempt] = useState(0);
  const copyState = useCopyChanges(docId, attempt);
  const changes = copyState.kind === "ready" ? copyState.changes : null;
  const [asking, setAsking] = useState(false);
  const headingId = useId();
  const emptyNoteId = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const handInButtonRef = useRef<HTMLButtonElement>(null);
  // the view is drawn below the version list, so Hand in… brings it to the keyboard, and into sight again once its
  // changes have been read and drawn below the heading
  useEffect(() => {
    heading.current?.focus();
  }, []);
  useEffect(() => {
    heading.current?.scrollIntoView({ block: "start" });
  }, [changes]);
  const scenes = changes?.scenes ?? [];
  const nothing = changes !== null && scenes.length === 0;
  const press = (): void => {
    if (scenes.length > 0) setAsking(true);
    else
      messages.push(
        messageFor(
          {
            kind: "command_unavailable",
            label: writingWords.handIn,
            reason: writingWords.needsChange,
          },
          { words: uiCatalog },
        ),
      );
  };
  const closeDialog = (): void => {
    setAsking(false);
    requestAnimationFrame(() => {
      handInButtonRef.current?.focus({ preventScroll: true });
    });
  };
  return (
    <section
      aria-labelledby={headingId}
      className="flex flex-col gap-2 px-3 py-2"
    >
      <h2
        id={headingId}
        ref={heading}
        tabIndex={-1}
        className="mn-group-label outline-none"
      >
        {writingWords.handInHeading}
      </h2>
      {copyState.kind === "loading" ? (
        <>
          <p role="status" className="sr-only">
            {writingWords.handInLoading}
          </p>
          <div aria-busy="true" className="flex flex-col gap-2">
            <Skeleton aria-hidden="true" className="h-4 w-48" />
            <div aria-hidden="true" className="flex flex-col gap-1 px-2">
              <Skeleton className="h-control-sm w-40" />
              <Skeleton className="h-control-sm w-36" />
            </div>
          </div>
        </>
      ) : changes !== null ? (
        <>
          <p
            id={nothing ? emptyNoteId : undefined}
            className="text-ui text-fg-muted"
          >
            {nothing
              ? writingWords.nothingToHandIn
              : writingWords.handInLine(scenes.length)}
          </p>
          {scenes.length > 0 ? (
            <ul className="flex flex-col divide-y divide-line overflow-hidden rounded-surface border border-line bg-raised">
              {scenes.map((scene) => (
                <li key={scene.sceneId}>
                  <button
                    type="button"
                    className="flex w-full items-center justify-between gap-2 px-2.5 py-1.5 text-start text-ui text-fg tabular-nums hover:bg-subtle focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-focus"
                    onClick={() =>
                      void editor.run({
                        kind: "go_to",
                        blockId: scene.sceneId,
                        offset: 0,
                      })
                    }
                  >
                    {writingWords.handInRow(scene.scene, scene.changes)}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </>
      ) : (
        <div className="flex flex-col items-start gap-2 rounded-control border border-line bg-subtle px-2.5 py-2 text-meta text-fg-muted">
          <p>{writingWords.handInUnavailable}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setAttempt((n) => n + 1)}
          >
            {writingWords.tryAgain}
          </Button>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          ref={handInButtonRef}
          size="sm"
          aria-disabled={scenes.length === 0 || undefined}
          aria-describedby={nothing ? emptyNoteId : undefined}
          disabled={changes === null}
          onClick={press}
        >
          {writingWords.handIn}
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            handInShown.set(null);
            dom.focusPage();
          }}
        >
          {writingWords.keepWriting}
        </Button>
      </div>
      <HandInDialog
        open={asking}
        docId={docId}
        scenes={scenes.length}
        onCancel={closeDialog}
      />
    </section>
  );
}

/** Drawn while Hand in… has asked for it in this script and the person still writes it privately. */
export function useHandInVisible(docId: string): boolean {
  const shown = useSubscribable(handInShown);
  const position = useSubscribable(writingActions.writingPositionOf(docId));
  return shown === docId && position === "private";
}

export function HandInView(props: { docId: string }): ReactNode {
  return useHandInVisible(props.docId) ? <HandIn docId={props.docId} /> : null;
}
