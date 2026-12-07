// What Issue and Recall share: the script as its open editor lays it out, the one request of a screen visit, and
// the way back to the page.
import type { CommandId } from "@manent/commands";
import type { RequestOutcome } from "@manent/sync-client";
import type { I18nFormatters } from "@manent/i18n";
import { formatMemoDate } from "@manent/revisions";
import type {
  DocPeopleResponse,
  ProductionState,
  ProductionRefusal,
  ProductionRefusalBody,
} from "@manent/sync-protocol";
import {
  PRODUCTION_WORDS,
  useCommandState,
  useSubscribable,
  useWords,
} from "@manent/ui";
import type { Message, UiWordTables } from "@manent/ui";
import { useNavigate } from "@tanstack/react-router";
import {
  useEffect,
  useMemo,
  useReducer,
  useState,
  useSyncExternalStore,
} from "react";
import {
  liveEditor,
  subscribeLiveEditors,
} from "../../editor-host/live-editor.ts";
import { liveProduction } from "../../editor-host/production.ts";
import type { LiveProduction } from "../../editor-host/production.ts";
import type { SendAction } from "../../screens/send/send-frame.tsx";
import { useEnvironment } from "../../services/context.tsx";
import type { ProductionServices } from "../services.ts";

/** What production lays out in the document's open editor, read again each time its revised pages are published. */
export function useLiveProduction(
  docId: string,
  services: ProductionServices,
): { live: LiveProduction | null; countAgain(): void } {
  const revised = useSubscribable(services.revisedPages);
  const editor = useSyncExternalStore(subscribeLiveEditors, () =>
    liveEditor(docId),
  );
  const [counted, countAgain] = useReducer((n: number) => n + 1, 0);
  const live = useMemo(
    () => liveProduction(docId),
    [docId, revised, editor, counted],
  );
  return { live, countAgain };
}

/**
 * One request per screen visit: its key is kept for a press after an offline answer, and made again after a
 * refusal, whose line `refused` answers; null leaves the screen with no line.
 */
export function useProductionSend(command: CommandId): {
  send<T>(
    ask: (key: string) => Promise<RequestOutcome<T>>,
    answers: {
      ok(value: T): void;
      refused(
        code: ProductionRefusal,
        body: ProductionRefusalBody | null,
      ): string | null;
    },
  ): void;
  /** The form's action while this device has `waiting` changes; after a refusal its button reads Try again. */
  action(
    labels: { label: string; busyLabel: string },
    waiting: number,
    run: (() => void) | null,
  ): SendAction;
} {
  const { randomId } = useEnvironment();
  const productionWords = useWords("production");
  const dialogWords = useWords("dialog");
  // a request's key is 32 lower-case hex digits
  const newKey = (): string => randomId().replaceAll("-", "");
  const [key, setKey] = useState(newKey);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const { whyNot } = useCommandState(command);
  const offline =
    whyNot === productionWords.connectionReason ||
    whyNot === PRODUCTION_WORDS.connectionReason;
  return {
    send(ask, answers) {
      setBusy(true);
      setProblem(null);
      void ask(key).then((outcome) => {
        setBusy(false);
        if (outcome.ok) answers.ok(outcome.value);
        else if (outcome.code !== "offline") {
          setKey(newKey());
          setProblem(answers.refused(outcome.code, outcome.body));
        }
      });
    },
    action({ label, busyLabel }, waiting, run) {
      const disabledReason = offline
        ? productionWords.connectionReason
        : waiting > 0
          ? productionWords.waitingReason(waiting)
          : null;
      const again = problem !== null && disabledReason === null;
      return {
        label: again ? dialogWords.tryAgain : label,
        busyLabel,
        busy,
        disabledReason,
        problem,
        progress: null,
        cancel: null,
        run,
      };
    },
  };
}

/** Back to the document, in place of the form. */
export function useBackToPage(docId: string): () => void {
  const navigate = useNavigate();
  return () =>
    void navigate({ to: "/s/$docId", params: { docId }, replace: true });
}

/** "last issued: BLUE, Mon 16 Nov"; null before the first issue. */
export function lastIssuedLine(
  state: ProductionState,
  words: UiWordTables["production"],
  formatters: I18nFormatters,
): string | null {
  const [issue] = state.issues;
  const set = state.sets.find((held) => held.setId === issue?.setId);
  if (issue === undefined || set === undefined) return null;
  const when = `${formatters.formatDay(issue.issuedAt)} ${formatMemoDate(issue.issuedOn)}`;
  return words.lastIssued(set.name.toUpperCase(), when);
}

export function issuedMessage(
  name: string,
  people: number,
  words: UiWordTables["production"],
): Message {
  return {
    id: "production.issued",
    text: words.issued(name, people),
    actions: [
      { label: `${words.recallButton(name)}…`, commandId: "production.recall" },
    ],
    lifetime: "reverse",
    ownWork: false,
  };
}

/**
 * The people with a role on the script, as the server lists them; null while loading. The person's last choice is kept
 * for those who still have one.
 */
export function useScriptPeople(
  services: ProductionServices,
  keep: (people: DocPeopleResponse["people"]) => void,
): DocPeopleResponse["people"] | null {
  const [people, setPeople] = useState<DocPeopleResponse["people"] | null>(
    null,
  );
  useEffect(() => {
    let shown = true;
    setPeople(null);
    void services.people().then(
      (known) => {
        if (!shown) return;
        setPeople(known ?? []);
        if (known !== null) keep(known);
      },
      () => {
        if (shown) setPeople([]);
      },
    );
    return () => {
      shown = false;
    };
  }, [services]);
  return people;
}
