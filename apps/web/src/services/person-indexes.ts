// The person's private index, their Library and their review over their sync, each loaded apart from the entry.
import type { WorkspaceRef } from "@manent/sync-protocol";
import { createValue } from "@manent/ui";
import type { MessageQueue } from "@manent/ui";
import { POLL_MS } from "../demo/use-demo.ts";
import type { TabPerson } from "../session.ts";
import { subscribeLocaleSeeded } from "./api-cache.ts";
import type { CommandsOptions } from "./person-commands.ts";
import type { PersonSync } from "./sync/create-sync.ts";
import type { SyncLibrary, onOwnChange } from "./sync/library-index.ts";
import type { checkCleared, keepOnDevice } from "./sync/on-device.ts";
import type { PrivateIndex } from "./sync/private-index.ts";
import type { ReviewStore } from "./sync/review.ts";

export type PersonOptions = CommandsOptions & { person: TabPerson };

export interface Indexes {
  privateIndex: PrivateIndex;
  library: SyncLibrary;
  review: ReviewStore;
  onOwnChange: typeof onOwnChange;
  keepOnDevice: typeof keepOnDevice;
  checkCleared: typeof checkCleared;
  /** Stops asking the server for the person's workspaces. */
  stopAsking: () => void;
}

/** Asks for the person's workspaces for the active locale, again every POLL_MS while seeding or unreachable; returns the stop. */
function askWorkspaces(
  options: PersonOptions,
  getLocale: () => string,
  heard: (workspaces: readonly WorkspaceRef[], locale: string) => void,
  onLocaleChange: (nextLocale: string) => void,
): () => void {
  let stopped = false;
  let cancel: (() => void) | null = null;
  let lastLocale = getLocale();
  const ask = (locale: string): void => {
    const req = locale !== "en" ? { locale } : undefined;
    void options.api
      .me(req)
      .catch(() => ({ ok: false, reason: "unreachable" }) as const)
      .then((answer) => {
        if (stopped || locale !== getLocale()) return;
        // Never apply a mid-switch /api/me response belonging to another person to this person's Library.
        if (answer.ok && answer.me.userId !== options.person.userId) return;
        if (answer.ok) heard(answer.me.workspaces, locale);
        const again = answer.ok
          ? answer.me.workspaces.some((w) => w.seeding?.failed === false)
          : answer.reason === "unreachable";
        if (again) cancel = options.schedule(() => ask(locale), POLL_MS);
      });
  };
  const stopLocale = options.i18n?.store.subscribe(() => {
    if (stopped) return;
    const nextLocale = getLocale();
    if (nextLocale === lastLocale) return;
    lastLocale = nextLocale;
    cancel?.();
    cancel = null;
    onLocaleChange(nextLocale);
    ask(nextLocale);
  });
  const stopSeeded = subscribeLocaleSeeded(options.api, (seededLocale) => {
    if (stopped || seededLocale !== getLocale()) return;
    cancel?.();
    cancel = null;
    ask(seededLocale);
  });
  ask(lastLocale);
  return () => {
    stopped = true;
    cancel?.();
    stopLocale?.();
    stopSeeded();
  };
}

/** The person's private index and Library over `sync`, each loaded apart from the entry. */
export async function openIndexes(
  sync: PersonSync,
  options: PersonOptions,
  messages: MessageQueue,
): Promise<Indexes> {
  const { person } = options;
  const [privateParts, libraryParts, onDevice, reviewParts] = await Promise.all(
    [
      import("./sync/private-index.ts"),
      import("./sync/library-index.ts"),
      import("./sync/on-device.ts"),
      import("./sync/review.ts"),
    ],
  );
  const { userId } = person;
  const privateIndex = await privateParts.openPrivateIndex({
    sync,
    userId,
    memory: sync.memory,
  });
  const getLocale = (): string =>
    options.i18n?.store.getSnapshot().resolved.id ?? "en";
  const workspaces = createValue(
    sync.memory.workspaces(userId, getLocale()) ?? [],
  );
  const stopAsking =
    person.token === null
      ? () => {}
      : askWorkspaces(
          options,
          getLocale,
          (heard, locale) => {
            sync.memory.setWorkspaces(userId, heard, locale);
            workspaces.set(heard);
          },
          (nextLocale) => {
            const remembered = sync.memory.workspaces(userId, nextLocale);
            if (remembered !== null) workspaces.set(remembered);
          },
        );
  const library = libraryParts.createSyncLibrary({
    sync,
    privateIndex,
    userId,
    workspaces,
    localWorkspaceId: person.token === null ? userId : null,
    language: options.language,
    now: options.now,
    newId: options.randomId,
  });
  const review = reviewParts.createReviewStore({
    privateIndex,
    sync,
    // the server answers for at most 64 ids at once
    names: async (docId, clientIds) => {
      const asked = await sync.throughConnection(() =>
        options.api.docClients(docId, clientIds.slice(0, 64)),
      );
      return asked.clients.map((client) => client.userId);
    },
    messages,
    announce: (text) => options.dom.announce(text),
    now: options.now,
    i18n: options.i18n,
  });
  return {
    privateIndex,
    library,
    review,
    onOwnChange: libraryParts.onOwnChange,
    keepOnDevice: onDevice.keepOnDevice,
    checkCleared: onDevice.checkCleared,
    stopAsking,
  };
}
