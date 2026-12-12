// What the open script says without being asked: the element, the page and the people as they change, and, once,
// that it is longer than this device handles comfortably.
import { messageFor, useI18n, useSetting, useWords } from "@manent/ui";
import type { Message, UiLocaleCatalog, UiWordTables } from "@manent/ui";
import { useContext, useEffect, useRef } from "react";
import { pastComfortLimit } from "../../editor-host/comfort.ts";
import type { LiveEditor } from "../../editor-host/live-editor.ts";
import {
  announcementsFor,
  peopleAnnouncements,
} from "../../editor-host/writing-announcer.ts";
import type {
  AnnounceSetting,
  WritingFacts,
} from "../../editor-host/writing-announcer.ts";
import { useServices } from "../../services/context.tsx";
import type { PersonServices } from "../../services/ports.ts";
import { readPerson, tabStorage } from "../../session.ts";
import { useAnnouncer } from "../../shell/announcer-region.tsx";
import { FactsContext } from "../../state/bridge-contexts.ts";
import type { FactsSelectors } from "../../state/facts.store.ts";
import { productionContextActions } from "../../state/production-context.store.ts";

type Say = (text: string) => void;
// the people present, as the editor names them; a component never imports the editor's package
type People = Parameters<typeof peopleAnnouncements>[2];

const NO_FACTS: WritingFacts = Object.freeze({ element: null, page: null });

const noop = (): void => {};

/**
 * Says the element and the page as their facts change; returns the stop. The facts outlive an editor, so what they
 * hold when a script opens may be another script's: the first facts heard are its own, and are not said.
 */
function announceFacts(
  facts: FactsSelectors,
  setting: AnnounceSetting,
  say: Say,
  getWords: () => UiWordTables["editor"],
): () => void {
  let last = NO_FACTS;
  const follow = (): void => {
    const now = { element: facts.get("element"), page: facts.get("page") };
    for (const text of announcementsFor(setting, last, now, getWords()))
      say(text);
    last = now;
  };
  const stops = [
    facts.subscribe("element", follow),
    facts.subscribe("page", follow),
  ];
  return () => {
    for (const stop of stops) stop();
  };
}

/**
 * Says who arrives at and leaves the open editor of `docId`, following it through each rebuild; returns the stop. The
 * editors' registry is loaded apart, as the editor is: it holds the editor's code, which the frame never waits for.
 */
function announcePeople(
  docId: string,
  setting: AnnounceSetting,
  say: Say,
  getWords: () => UiWordTables["editor"],
): () => void {
  let last: People = [];
  let watched: LiveEditor | null = null;
  let stopWatching = noop;
  let stopFollowing = noop;
  let stopped = false;
  void import("../../editor-host/live-editor.ts").then((registry) => {
    if (stopped) return;
    const follow = (): void => {
      const live = registry.liveEditor(docId);
      if (live === watched) return;
      stopWatching();
      watched = live;
      stopWatching =
        live?.presence.subscribePeople((people) => {
          for (const text of peopleAnnouncements(
            setting,
            last,
            people,
            getWords(),
          ))
            say(text);
          last = people;
        }) ?? noop;
    };
    follow();
    stopFollowing = registry.subscribeLiveEditors(follow);
  });
  return () => {
    stopped = true;
    stopFollowing();
    stopWatching();
  };
}

/** Whether `docId`'s page numbers are locked; null until this device knows. A tab with no session has only scripts that are never locked. */
function pagesLocked(docId: string): boolean | null {
  const production = productionContextActions.get(docId);
  if (production !== null) return production.locked;
  return (readPerson(tabStorage())?.token ?? null) === null ? false : null;
}

/** Only the live editor can confirm a count left in the shared facts. Wait for
 * the locks and a free slot, then recheck the current document before posting. */
function noticeComfort(
  facts: FactsSelectors,
  docId: string,
  services: PersonServices,
  getLocale: () => { untitledScript: string; catalog: UiLocaleCatalog },
): () => void {
  let stopped = false;
  let owned: Message | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const stops: (() => void)[] = [];
  void import("../../editor-host/live-editor.ts").then((registry) => {
    if (stopped) return;
    let locked = pagesLocked(docId);
    const judge = (): void => {
      if (
        stopped ||
        timer !== undefined ||
        locked === null ||
        !pastComfortLimit(facts.get("pageCount")) ||
        services.messages.current() !== null ||
        services.place.noticeShown(docId) ||
        !pastComfortLimit(registry.liveContentPageCount(docId))
      )
        return;
      const { untitledScript, catalog } = getLocale();
      const title =
        services.library.documentTitle(docId).get() ?? untitledScript;
      owned = {
        ...messageFor(
          { kind: "past_comfort_limit", title },
          { words: catalog },
        ),
        onShown() {
          if (!stopped && !services.place.noticeShown(docId))
            services.place.markNoticeShown(docId);
        },
      };
      services.messages.push(owned);
    };
    const check = () => queueMicrotask(judge);
    const followLocks = (): void => {
      const now = pagesLocked(docId);
      if (now === locked) return;
      locked = now;
      clearTimeout(timer);
      // The editor lays its pages out under the locks once this update ends.
      timer = setTimeout(() => {
        timer = undefined;
        judge();
      });
    };
    stops.push(
      facts.subscribe("pageCount", check),
      productionContextActions.subscribe(followLocks),
      registry.subscribeLiveEditors(check),
      services.messages.subscribe(check),
    );
    judge();
  });
  return () => {
    stopped = true;
    for (const stop of stops) stop();
    clearTimeout(timer);
    // The id names a kind of message, not the instance owned by this screen.
    if (owned !== null && services.messages.current() === owned)
      services.messages.dismiss(owned.id);
  };
}

/** Draws nothing: says what changes while `docId` is written in, through the shell's polite announcer, and tells once when it passes the comfort limit. */
export function WritingNotices(props: { docId: string }): null {
  const { docId } = props;
  const services = useServices();
  const { uiCatalog } = useI18n();
  const editorWords = useWords("editor");
  const libraryWords = useWords("library");
  const editorWordsRef = useRef(editorWords);
  editorWordsRef.current = editorWords;
  const localeRef = useRef({
    untitledScript: libraryWords.untitledScript,
    catalog: uiCatalog,
  });
  localeRef.current = {
    untitledScript: libraryWords.untitledScript,
    catalog: uiCatalog,
  };
  const facts = useContext(FactsContext);
  const setting = useSetting("writing.announce");
  const announcer = useAnnouncer();
  useEffect(() => {
    if (facts === null) return;
    const say: Say = (text) => announcer.announce(text, "polite");
    const getWords = (): UiWordTables["editor"] => editorWordsRef.current;
    const stops = [
      announceFacts(facts, setting, say, getWords),
      announcePeople(docId, setting, say, getWords),
    ];
    return () => {
      for (const stop of stops) stop();
    };
  }, [facts, setting, announcer, docId]);
  useEffect(
    () =>
      facts === null
        ? undefined
        : noticeComfort(facts, docId, services, () => localeRef.current),
    [facts, docId, services],
  );
  return null;
}
