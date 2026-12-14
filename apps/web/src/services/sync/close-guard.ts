// Leaving a document this device cannot save asks first: the person may export a copy, stay, or leave without it.
import { STORE_RETRY_MS } from "@manent/sync-client";
import { createValue } from "@manent/ui";
import type {
  ConsequenceDialogProps,
  StatusFacts,
  Subscribable,
} from "@manent/ui";
import type { WebI18nRuntime } from "../../boot/i18n-runtime.ts";
import type {
  DocumentServices,
  DocumentSource,
  PersonServices,
} from "../ports.ts";

export interface CloseGuard {
  /** The open document whose facts say this device cannot save it, and since when (milliseconds since the epoch). */
  failing(): { docId: string; since: number } | null;
  /** Shows the question; `export` has run `doc.export`, and the document stays open. */
  ask(): Promise<"stay" | "leave" | "export">;
}

type Answer = "cancel" | "action" | "alternative";

type Device = StatusFacts["device"];

// Updates and demo resets must see the same outgoing writes, even if one starts watching later.
const saves = new WeakMap<
  Subscribable<PersonServices | null>,
  Subscribable<Device>
>();

/** A switch can leave the outgoing session committing its last edit. Keep its
 * signal until it drains, even during the gap with no current person. */
export function tabLocalSave(
  people: Subscribable<PersonServices | null>,
): Subscribable<Device> {
  const known = saves.get(people);
  if (known) return known;
  const state = createValue<Device>("ok");
  const watching = new Map<Subscribable<Device>, () => void>();
  const refresh = (): void => {
    const current = people.get()?.closing.localSave;
    if (current && !watching.has(current))
      watching.set(current, current.subscribe(refresh));
    let next: Device = "ok";
    for (const [source, stop] of watching) {
      const value = source.get();
      if (value === "ok" && source !== current) {
        stop();
        watching.delete(source);
      } else if (value !== "ok" && next !== "failing") next = value;
    }
    state.set(next);
  };
  people.subscribe(refresh);
  refresh();
  saves.set(people, state);
  return state;
}

interface Watched {
  since: number | null;
  device: Device;
  closing: boolean;
  discard: boolean;
  stop(): void;
}

/** The guard over the documents opened through it, which it passes on to `documents`, until each is closed. */
export function createCloseGuard(options: {
  documents: DocumentSource;
  dialog: (words: ConsequenceDialogProps) => Promise<Answer>;
  run: (commandId: string) => void;
  now: () => number;
  schedule: (fn: () => void, ms: number) => () => void;
  web: boolean;
  i18n?: Pick<WebI18nRuntime, "store" | "uiCatalog">;
}): CloseGuard &
  DocumentSource & {
    localSave: Subscribable<Device>;
    retire(dispose: () => void): void;
  } {
  const { documents } = options;
  const watched = new Map<string, Watched>();
  const localSave = createValue<Device>("ok");
  let retiring: (() => void) | null = null;
  const refresh = (): void => {
    let saving = false;
    for (const { device } of watched.values()) {
      if (device === "failing") return localSave.set("failing");
      if (device === "saving") saving = true;
    }
    localSave.set(saving ? "saving" : "ok");
  };
  const release = (docId: string): void => {
    watched.get(docId)?.stop();
    watched.delete(docId);
    documents.close(docId);
    refresh();
    if (retiring && watched.size === 0) {
      const dispose = retiring;
      retiring = null;
      dispose();
    }
  };
  // The underlying handle stops publishing as soon as it is closed. Keep it
  // through a refusal so the client's normal retry still has the text.
  const close = (docId: string): void => {
    const entry = watched.get(docId);
    if (!entry) return;
    if (options.web && entry.device !== "ok" && !entry.discard)
      entry.closing = true;
    else release(docId);
  };
  const watch = (docId: string, services: DocumentServices): Watched => {
    const follow = (): void => {
      const { device } = services.status.get();
      if (entry.device === device) return;
      entry.device = device;
      entry.discard = false;
      if (device !== "failing") entry.since = null;
      else entry.since ??= options.now();
      refresh();
      if (entry.closing && device === "ok") release(docId);
    };
    const { device } = services.status.get();
    const entry: Watched = {
      device,
      since: device === "failing" ? options.now() : null,
      closing: false,
      discard: false,
      stop: services.status.subscribe(follow),
    };
    return entry;
  };
  const failing = (): { docId: string; since: number } | null => {
    for (const [docId, { since }] of watched)
      if (since !== null) return { docId, since };
    return null;
  };
  return {
    localSave,
    open(docId) {
      const services = documents.open(docId);
      const entry = watched.get(docId);
      if (entry) entry.closing = false;
      else {
        watched.set(docId, watch(docId, services));
        refresh();
      }
      return services;
    },
    close,
    retire(dispose) {
      if (!options.web || watched.size === 0) return dispose();
      retiring = dispose;
      for (const docId of watched.keys()) close(docId);
    },
    failing,
    async ask() {
      // A person switch must offer recovery in the outgoing editor. Give a
      // stalled local write one retry interval, then stay on the script.
      if (options.web && localSave.get() === "saving") {
        await new Promise<void>((resolve) => {
          const finish = () => {
            stop();
            cancel();
            resolve();
          };
          const stop = localSave.subscribe(finish);
          const cancel = options.schedule(finish, STORE_RETRY_MS);
        });
        if (localSave.get() === "saving") return "stay";
      }
      const shown = failing();
      if (shown === null) return "leave";
      // the question's words load apart from the entry
      const { closeDialog } = await import("./close-dialog.ts");
      const answer = await options.dialog(
        closeDialog(shown.since, {
          catalog: options.i18n?.uiCatalog.get(),
          formatters: options.i18n?.store.getSnapshot().formatters,
        }),
      );
      if (answer === "cancel") return "stay";
      if (answer === "alternative") {
        const entry = watched.get(shown.docId);
        if (entry?.since === shown.since) {
          entry.discard = true;
          if (entry.closing) release(shown.docId);
        }
        return "leave";
      }
      options.run("doc.export");
      return "export";
    },
  };
}

/**
 * The question the guard asks, drawn by whoever reads `question`: each of its buttons answers `dialog`'s promise and
 * takes the question away.
 */
export function createCloseQuestion(): {
  question: Subscribable<ConsequenceDialogProps | null>;
  dialog: (words: ConsequenceDialogProps) => Promise<Answer>;
} {
  const question = createValue<ConsequenceDialogProps | null>(null);
  return {
    question,
    dialog: (words) =>
      new Promise((resolve) => {
        const answer = (choice: Answer) => (): void => {
          question.set(null);
          resolve(choice);
        };
        question.set({
          ...words,
          onAction: answer("action"),
          onCancel: answer("cancel"),
          alternative: words.alternative && {
            ...words.alternative,
            onAction: answer("alternative"),
          },
        });
      }),
  };
}
