import { withDom } from "@manent/testkit/dom";
import { afterEach, expect, test } from "bun:test";
import {
  EMPTY_CORE_OVERLAY,
  createI18nStore,
  resolveLocale,
} from "@manent/i18n";
import {
  I18nProvider,
  createValue,
  MessageSlot,
  SettingsProvider,
  loadUiLocale,
  messageFor,
  resolveWordDomain,
} from "@manent/ui";
import type { Message } from "@manent/ui";
import { act } from "react";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";
import type { Root } from "react-dom/client";
import { registerLiveEditor } from "../src/editor-host/live-editor.ts";
import type { LiveEditor } from "../src/editor-host/live-editor.ts";
import { peopleAnnouncements } from "../src/editor-host/writing-announcer.ts";
import { WritingNotices } from "../src/screens/document/writing-notices.tsx";
import { ServicesProvider } from "../src/services/context.tsx";
import type { PersonServices } from "../src/services/ports.ts";
import { AnnouncerRegion } from "../src/shell/announcer-region.tsx";
import { FactsContext } from "../src/state/bridge-contexts.ts";
import { createFactsStore } from "../src/state/facts.store.ts";
import type { EditorFacts } from "../src/state/facts.store.ts";
import { bindGuard, createGuard } from "../src/state/guard.ts";
import { testServices } from "./services.fixtures.ts";

withDom();
bindGuard(createGuard({ flavour: "test" }));

let roots: Root[] = [];
let leaveLive = (): void => {};
afterEach(() => {
  leaveLive();
  for (const root of roots.splice(0)) act(() => root.unmount());
  document.body.replaceChildren();
});

/** The test's facts, written when `publish` is called and shown at once, as the next frame would. */
function factsRig() {
  let frame: (() => void) | null = null;
  const store = createFactsStore({
    guard: createGuard({ flavour: "test" }),
    frame: (fn) => {
      frame = fn;
      return () => {};
    },
  });
  return {
    selectors: store.selectors,
    publish(changed: Partial<EditorFacts>) {
      store.writer.publish(changed);
      act(() => frame?.());
    },
  };
}

/** The services of Leo, every message pushed recorded. */
function servicesRig(): { services: PersonServices; pushed: Message[] } {
  const base = testServices({ userId: "leo" });
  const pushed: Message[] = [];
  const services: PersonServices = {
    ...base,
    messages: {
      ...base.messages,
      push(message) {
        pushed.push(message);
        base.messages.push(message);
      },
    },
  };
  return { services, pushed };
}

function render(node: ReactNode): Root {
  const root = createRoot(
    document.body.appendChild(document.createElement("div")),
  );
  roots.push(root);
  act(() => root.render(node));
  return root;
}

function notices(
  services: PersonServices,
  facts: ReturnType<typeof factsRig>,
  docId = "d1",
  withSlot = true,
): ReactNode {
  return (
    <ServicesProvider services={services}>
      <SettingsProvider store={services.settings}>
        <FactsContext value={facts.selectors}>
          <AnnouncerRegion />
          {withSlot && (
            <MessageSlot
              queue={services.messages}
              run={() => {}}
              registered={() => false}
            />
          )}
          <WritingNotices docId={docId} />
        </FactsContext>
      </SettingsProvider>
    </ServicesProvider>
  );
}

/** Every text the polite region was given since `watch` began. */
function watchPolite(): () => string[] {
  const region = document.querySelector("[aria-live='polite']");
  if (region === null) throw new TypeError("the polite region is not drawn");
  const observer = new MutationObserver(() => {});
  observer.observe(region, { childList: true });
  return () =>
    observer
      .takeRecords()
      .flatMap((record) => [...record.addedNodes])
      .map((node) => node.textContent ?? "");
}

type People = Parameters<typeof peopleAnnouncements>[2];

/** An editor of d1 that draws no pages; its document and view are read by no test. */
const UNDRAWN: LiveEditor = {
  docId: "d1",
  doc: {} as LiveEditor["doc"],
  view: {} as LiveEditor["view"],
  scaffold: null,
  presence: {
    publish: () => {},
    subscribe: () => () => {},
    subscribePeople: () => () => {},
  },
  editable: true,
  pagination: () => null,
  zoom: () => 1,
  frontPages: () => null,
};

const DANA: People[number] = { userId: "dana", name: "Dana Reyes", colour: 1 };
const SAM: People[number] = { userId: "sam", name: "Sam Okafor", colour: 2 };

const NOTICE =
  "'Untitled script' is longer than this device handles comfortably, so typing may slow down.";

const plain = (count: number): string[] =>
  Array.from({ length: count }, (_, k) => String(k + 1));

/** Draws the document's pages with these labels and publishes their count; resolves once the notices have read them. */
async function pages(
  facts: ReturnType<typeof factsRig>,
  labels: readonly string[],
  docId = "d1",
): Promise<void> {
  leaveLive();
  const pagination = {
    pages: labels.map((label) => ({ label })),
  } as unknown as ReturnType<LiveEditor["pagination"]>;
  leaveLive = registerLiveEditor({
    ...UNDRAWN,
    docId,
    pagination: () => pagination,
  });
  facts.publish({ pageCount: labels.length });
  await act(() => import("../src/editor-host/live-editor.ts"));
}

test("the notice is shown once per script on this device, its lettered pages not counted", async () => {
  const { services, pushed } = servicesRig();
  const facts = factsRig();
  const first = render(notices(services, facts));
  await pages(facts, plain(120));
  await pages(facts, [...plain(120), "120A", "A120B", "120C"]);
  expect(pushed).toEqual([]);
  await pages(facts, plain(121));
  await pages(facts, plain(100));
  await pages(facts, plain(125));
  act(() => first.unmount());
  render(notices(services, facts));
  await pages(facts, plain(130));
  expect(
    pushed.map((message) => [message.id, message.text, message.lifetime]),
  ).toEqual([["past_comfort_limit", NOTICE, "until_dismissed"]]);
});

test("a script without pages never gets the notice", () => {
  const { services, pushed } = servicesRig();
  const facts = factsRig();
  render(notices(services, facts));
  facts.publish({ element: "Ink line", pageCount: null });
  expect(pushed).toEqual([]);
});

test("typing that changes no fact announces nothing", () => {
  const { services } = servicesRig();
  const facts = factsRig();
  render(notices(services, facts));
  facts.publish({ element: "Action", page: "1" });
  const said = watchPolite();
  for (let key = 0; key < 20; key++)
    facts.publish({
      element: "Action",
      page: "1",
      canUndo: true,
      selectionEmpty: key % 2 === 0,
    });
  expect(said()).toEqual([]);
});

test("the element at the caret and a page start are said politely as they change", () => {
  const { services } = servicesRig();
  const facts = factsRig();
  render(notices(services, facts));
  facts.publish({ element: "Scene Heading", page: "1" });
  const said = watchPolite();
  facts.publish({ element: "Action" });
  facts.publish({ element: "Dialogue", page: "2" });
  expect(said()).toEqual(["Action", "Dialogue", "Page 2"]);
});

test("the first facts of a script opened after another are not said, nor its page count heard before", () => {
  const { services, pushed } = servicesRig();
  const facts = factsRig();
  facts.publish({ element: "Action", page: "3", pageCount: 130 });
  render(notices(services, facts));
  const said = watchPolite();
  facts.publish({ element: "Dialogue", page: "1" });
  expect([said(), pushed]).toEqual([[], []]);
});

/** A live editor of d1 whose people the test sets. */
function liveRig(): {
  offer(people: People): void;
  leave(): void;
} {
  const listeners = new Set<(people: People) => void>();
  const leave = registerLiveEditor({
    ...UNDRAWN,
    presence: {
      ...UNDRAWN.presence,
      subscribePeople(listener) {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
    },
  });
  return {
    offer(people) {
      for (const listener of listeners) act(() => listener(people));
    },
    leave,
  };
}

test("people arriving and leaving are said politely when the person chose to hear them", async () => {
  const { services } = servicesRig();
  services.settings.set("writing.announce", "elements_pages_people");
  const live = liveRig();
  render(notices(services, factsRig()));
  // the notices load the editors' registry apart from the frame
  await act(() => import("../src/editor-host/live-editor.ts"));
  const said = watchPolite();
  live.offer([DANA]);
  live.offer([DANA, SAM]);
  live.offer([SAM]);
  live.leave();
  expect(said()).toEqual([
    "Dana Reyes arrived",
    "Sam Okafor arrived",
    "Dana Reyes left",
  ]);
});

test("WritingNotices announces page starts, presence, and past-comfort-limit notices in the active locale", async () => {
  const arCatalog = await loadUiLocale("ar");
  const arEditor = resolveWordDomain(arCatalog, "editor");
  const arLibrary = resolveWordDomain(arCatalog, "library");
  const store = createI18nStore({
    preference: "ar",
    resolved: resolveLocale("ar", ["ar-SA"]),
    overlay: EMPTY_CORE_OVERLAY,
  });
  const { services, pushed } = servicesRig();
  services.settings.set("writing.announce", "elements_pages_people");
  const facts = factsRig();
  const live = liveRig();
  render(
    <I18nProvider store={store} uiCatalog={arCatalog}>
      {notices(services, facts)}
    </I18nProvider>,
  );
  await act(() => import("../src/editor-host/live-editor.ts"));
  facts.publish({ element: "مشهد", page: "1" });
  const said = watchPolite();
  facts.publish({ element: "حركة", page: "2" });
  live.offer([DANA]);
  live.offer([]);
  live.leave();
  expect(said()).toEqual([
    "حركة",
    arEditor.pageStart("2"),
    arEditor.personArrived("Dana Reyes"),
    arEditor.personLeft("Dana Reyes"),
  ]);

  await pages(facts, plain(121));
  expect(
    pushed.map((m) => [m.id, m.text, m.actions.map((a) => a.label)]),
  ).toEqual([
    [
      "past_comfort_limit",
      arEditor.pastComfortLimit(arLibrary.untitledScript),
      [arEditor.splitIntoParts],
    ],
  ]);
});

test("an already published long script is checked against its own live editor on mount", async () => {
  const { services, pushed } = servicesRig();
  const facts = factsRig();
  await pages(facts, plain(121));
  render(notices(services, facts));
  await act(() => import("../src/editor-host/live-editor.ts"));
  expect(pushed.map((m) => m.text)).toEqual([NOTICE]);
});

test("a live editor arriving after its count is checked without a second count change", async () => {
  const { services, pushed } = servicesRig();
  const facts = factsRig();
  render(notices(services, facts));
  facts.publish({ pageCount: 121 });
  await act(() => import("../src/editor-host/live-editor.ts"));
  expect(pushed).toEqual([]);
  await pages(facts, plain(121));
  expect(pushed.map((m) => m.text)).toEqual([NOTICE]);
});

test("an earlier sync receipt stays visible and a waiting comfort notice is not marked seen", async () => {
  const { services, pushed } = servicesRig();
  const facts = factsRig();
  const receipt = messageFor({
    kind: "reconnected",
    synced: 1,
    overlaps: 0,
    unplaced: 0,
  });
  services.messages.push(receipt);
  render(notices(services, facts));
  await pages(facts, plain(121));
  await pages(facts, plain(123));
  expect(services.messages.current()).toBe(receipt);
  expect(services.place.noticeShown("d1")).toBe(false);
  act(() => services.messages.dismiss(receipt.id));
  await act(() => import("../src/editor-host/live-editor.ts"));
  expect(services.messages.current()?.text).toBe(NOTICE);
  expect(services.place.noticeShown("d1")).toBe(true);
  expect(pushed.map((m) => m.id)).toEqual([receipt.id, "past_comfort_limit"]);
});

test("a pending comfort check cannot announce or mark a script after its screen closes", async () => {
  const { services, pushed } = servicesRig();
  const facts = factsRig();
  const screen = render(notices(services, facts));
  const pending = pages(facts, plain(121));
  act(() => screen.unmount());
  await pending;
  expect(pushed).toEqual([]);
  expect(services.place.noticeShown("d1")).toBe(false);
});

test("the device flag is written only once the message slot renders the notice", async () => {
  const { services } = servicesRig();
  const facts = factsRig();
  const shown: (string | null | undefined)[] = [];
  const tracked = {
    ...services,
    place: {
      ...services.place,
      markNoticeShown(docId: string) {
        shown.push(
          document.querySelector('[data-tour="message_slot"] p')?.textContent,
        );
        services.place.markNoticeShown(docId);
      },
    },
  };
  render(notices(tracked, facts));
  await pages(facts, plain(121));
  expect(shown).toEqual([NOTICE]);
});

test("leaving a long script behind a review message cannot queue a warning for the next screen", async () => {
  const { services, pushed } = servicesRig();
  const facts = factsRig();
  const review = messageFor({
    kind: "reconnected",
    synced: 1,
    overlaps: 1,
    unplaced: 0,
  });
  services.messages.push(review);
  const screen = render(notices(services, facts));
  await pages(facts, plain(121));
  act(() => screen.unmount());
  expect(services.messages.current()).toBe(review);
  expect(pushed.map((m) => m.id)).toEqual([review.id]);
  expect(services.place.noticeShown("d1")).toBe(false);
});

test("leaving a displayed notice releases the slot to the next script, then to its queued review", async () => {
  const { services } = servicesRig();
  const facts = factsRig();
  const named = {
    ...services,
    library: {
      ...services.library,
      documentTitle: (id: string) => createValue<string | null>(id),
    },
  };
  const root = render(notices(named, facts));
  await pages(facts, plain(121));
  expect(services.messages.current()?.text).toBe(
    NOTICE.replace("Untitled script", "d1"),
  );
  await pages(facts, plain(121), "d2");
  await act(async () => root.render(notices(named, facts, "d2")));
  expect(services.messages.current()?.text).toBe(
    NOTICE.replace("Untitled script", "d2"),
  );
  const review = messageFor({
    kind: "reconnected",
    synced: 2,
    overlaps: 1,
    unplaced: 0,
  });
  act(() => services.messages.push(review));
  act(() => root.unmount());
  expect(services.messages.current()).toBe(review);
});

test("a different message sharing the warning id survives unmount", async () => {
  const { services } = servicesRig();
  const facts = factsRig();
  const root = render(notices(services, facts));
  await pages(facts, plain(121));
  const first = services.messages.current()!;
  const second = messageFor({ kind: "past_comfort_limit", title: "Other" });
  act(() => {
    services.messages.push(second);
    services.messages.dismiss(first.id);
  });
  act(() => root.unmount());
  expect(services.messages.current()).toBe(second);
});

test("posting without a message slot never marks a warning as seen", async () => {
  const { services } = servicesRig();
  const facts = factsRig();
  const root = render(notices(services, facts, "d1", false));
  await pages(facts, plain(121));
  expect(services.messages.current()?.text).toBe(NOTICE);
  expect(services.place.noticeShown("d1")).toBe(false);
  act(() => root.render(notices(services, facts)));
  expect(services.place.noticeShown("d1")).toBe(true);
});
