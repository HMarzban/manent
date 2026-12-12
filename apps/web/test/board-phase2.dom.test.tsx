import { withDom } from "@manent/testkit/dom";
import { createDoc, jsonMap } from "@manent/crdt";
import type { EpisodeEntry } from "@manent/crdt";
import type { BlockJSON } from "@manent/schema";
import { ASSIGNMENT_WORDS, BOARD_WORDS } from "@manent/ui";
import { afterEach, expect, test } from "bun:test";
import { act, useRef } from "react";
import { createRoot } from "react-dom/client";
import type { Root } from "react-dom/client";
import { scenesFromBlocks } from "../src/board/episode-scenes.ts";
import {
  addCard,
  addStoryline,
  cardsInCell,
  duplicateCard,
  readBoard,
  setCardFlagged,
  setCardLink,
} from "../src/board/model.ts";
import {
  AddCardInput,
  AddStorylineInput,
} from "../src/screens/board/board-inputs.tsx";
import { BoardPrintHeader } from "../src/screens/board/board-print-header.tsx";
import { BoardScenePeek } from "../src/screens/board/board-scene-peek.tsx";
import {
  filterBoardCards,
  useBoardViewport,
} from "../src/screens/board/use-board-viewport.ts";
import { useBoardLifecycle } from "../src/screens/board/use-board-shortcuts.ts";

withDom();

let root: Root | null = null;
afterEach(() => {
  act(() => root?.unmount());
  root = null;
  document.body.replaceChildren();
});

function mount(node: React.ReactNode): HTMLElement {
  const el = document.body.appendChild(document.createElement("div"));
  root = createRoot(el);
  act(() => root?.render(node));
  return el;
}

const EP_201: EpisodeEntry = {
  id: "ep-1",
  seasonId: "s-1",
  number: 201,
  title: "Low Tide",
  docIds: { script: "doc-1", outline: null, roomLog: null },
  writerUserId: null,
  stage: null,
  dueAt: null,
  pages: 52,
  openCount: null,
  locked: false,
};

test("Board model supports additive room flagging and card duplication without claiming links", () => {
  const doc = createDoc();
  const map = jsonMap(doc, "board");
  const sl = addStoryline(map, [], "sl-1", "A — Harbour");
  const first = addCard(map, [], {
    id: "c-1",
    storylineId: sl.id,
    episodeId: EP_201.id,
    text: "Ferry stalls at dawn",
  });
  setCardLink(map, first, { blockId: "b-7" });
  setCardFlagged(map, { ...first, link: { blockId: "b-7" } }, true);

  let snap = readBoard(map);
  expect(snap.cards[0]?.flagged).toBe(true);

  const dup = duplicateCard(
    map,
    cardsInCell(snap.cards, sl.id, EP_201.id),
    snap.cards[0]!,
    "c-2",
  );
  snap = readBoard(map);
  expect(dup.id).toBe("c-2");
  expect(snap.cards.map((c) => c.id)).toEqual(["c-1", "c-2"]);
  expect(snap.cards[1]?.text).toBe("Ferry stalls at dawn");
  expect(snap.cards[1]?.flagged).toBe(true);
  expect(snap.cards[1]?.link).toBeNull();

  const flaggedOnly = filterBoardCards({
    seasonCards: snap.cards,
    episodes: [EP_201],
    storylines: snap.storylines,
    scenesByScript: new Map(),
    query: "",
    selectedStorylineIds: new Set(),
    unlinkedOnly: false,
    flaggedOnly: true,
  });
  expect(flaggedOnly.length).toBe(2);

  setCardFlagged(map, snap.cards[1]!, false);
  const afterClear = filterBoardCards({
    seasonCards: readBoard(map).cards,
    episodes: [EP_201],
    storylines: snap.storylines,
    scenesByScript: new Map(),
    query: "",
    selectedStorylineIds: new Set(),
    unlinkedOnly: false,
    flaggedOnly: true,
  });
  expect(afterClear.map((c) => c.id)).toEqual(["c-1"]);
});

test("scenesFromBlocks extracts synopsis, omitted state, progress, 3-line excerpt and unique cast", () => {
  const blocks: BlockJSON[] = [
    {
      type: "block",
      attrs: {
        id: "sc-7",
        type: "scene_heading",
        num: "7",
        synopsis: "Spring low strands the ferry.",
      },
      content: [{ type: "text", text: "EXT. MAINLAND SLIP - DAY" }],
    },
    {
      type: "block",
      attrs: { id: "b-1", type: "action" },
      content: [{ type: "text", text: "Fog hugs the slipway." }],
    },
    {
      type: "block",
      attrs: { id: "b-2", type: "character" },
      content: [{ type: "text", text: "CAL (CONT'D)" }],
    },
    {
      type: "block",
      attrs: { id: "b-3", type: "dialogue" },
      content: [{ type: "text", text: "She won't float until six." }],
    },
    {
      type: "block",
      attrs: { id: "b-4", type: "character" },
      content: [{ type: "text", text: "IDA" }],
    },
    {
      type: "block",
      attrs: { id: "b-5", type: "character" },
      content: [{ type: "text", text: "CAL" }],
    },
  ];
  const scenes = scenesFromBlocks(blocks, () => "drafting");
  expect(scenes).toEqual([
    {
      blockId: "sc-7",
      number: "7",
      heading: "EXT. MAINLAND SLIP - DAY",
      synopsis: "Spring low strands the ferry.",
      progress: "drafting",
      excerpt: [
        "Fog hugs the slipway.",
        "CAL (CONT'D)",
        "She won't float until six.",
      ],
      characters: ["CAL", "IDA"],
    },
  ]);
});

for (const kind of ["card", "storyline"] as const) {
  function draft() {
    const actions: string[] = [];
    const handlers = {
      onCommit: (value: string) => actions.push(value),
      onCancel: (reason: string) => actions.push(reason),
    };
    const host = mount(
      <div onKeyDown={() => actions.push("bubbled")}>
        {kind === "card" ? (
          <AddCardInput {...handlers} />
        ) : (
          <AddStorylineInput
            {...handlers}
            episodeCount={2}
            rowIndex={1}
            lane={1}
          />
        )}
      </div>,
    );
    const field = host.querySelector<HTMLInputElement | HTMLTextAreaElement>(
      "textarea,input",
    )!;
    const [cancel, add] = host.querySelectorAll("button");
    act(() => {
      Object.getOwnPropertyDescriptor(
        Object.getPrototypeOf(field),
        "value",
      )!.set!.call(field, "Maybe");
      field.dispatchEvent(new Event("input", { bubbles: true }));
      field.dispatchEvent(new KeyboardEvent("keyup", { bubbles: true }));
    });
    expect(add!.disabled).toBe(false);
    const outside = document.body.appendChild(document.createElement("button"));
    return { actions, field, cancel: cancel!, add: add!, outside };
  }

  test(`Moving focus to Cancel does not commit a ${kind} draft`, () => {
    const { actions, cancel } = draft();
    act(() => cancel.focus());
    expect(actions).toEqual([]);
    act(() => cancel.click());
    expect(actions).toEqual(["button"]);
  });

  for (const target of ["field", "cancel", "add"] as const) {
    test(`Escape on ${target} cancels a ${kind} draft before a click away`, () => {
      const composer = draft();
      const key = new KeyboardEvent("keydown", {
        key: "Escape",
        bubbles: true,
        cancelable: true,
      });
      act(() => composer[target].focus());
      expect(document.activeElement === composer[target]).toBe(true);
      act(() => {
        composer[target].dispatchEvent(key);
      });
      act(() => {
        composer.outside.focus();
        composer.outside.click();
      });
      expect([composer.actions, key.defaultPrevented]).toEqual([
        ["escape"],
        true,
      ]);
    });
  }

  test(`Leaving the ${kind} composer without cancelling still saves once`, () => {
    const { actions, add, outside } = draft();
    act(() => add.focus());
    expect(actions).toEqual([]);
    act(() => outside.focus());
    expect(actions).toEqual(["Maybe"]);
  });
}

test("Card arrival keeps focus in the open multi-card composer", () => {
  const pendingFocusCardIdRef = { current: "c1" };
  function Harness() {
    const viewportRef = useRef<HTMLElement | null>(null);
    useBoardLifecycle({
      projectId: "project",
      projectTitle: null,
      userId: "writer",
      notSeries: false,
      boardLoaded: true,
      focusedEpisodeId: null,
      cards: [],
      viewportRef,
      pendingFocusCardIdRef,
      scrolledToEpRef: useRef(null),
      onRedirectHome: () => {},
      onJumpEpisode: () => {},
    });
    return (
      <main ref={viewportRef}>
        <div tabIndex={0} data-board-card="c1" />
        <AddCardInput onCommit={() => {}} onCancel={() => {}} />
      </main>
    );
  }
  const host = mount(<Harness />);
  expect(pendingFocusCardIdRef.current).toBeNull();
  expect(document.activeElement === host.querySelector("textarea")).toBe(true);
});

function BoardViewportHarness({ shown }: { shown: boolean }) {
  const ref = useRef<HTMLElement | null>(null);
  const board = useBoardViewport(ref, {
    episodeCount: 4,
    storylineCount: 2,
    density: "fit",
  });
  return shown ? (
    <main
      ref={board.bindViewport}
      data-scrolled={String(board.scrollState.scrolledX)}
    />
  ) : null;
}
const pan = () =>
  Object.assign(new Event("wheel", { cancelable: true }), {
    shiftKey: true,
    deltaY: 110,
    deltaX: 0,
  });
test("Board pan and edge controls follow the viewport through loading and no-match filters", () => {
  const host = mount(<BoardViewportHarness shown={false} />);
  for (let attempt = 0; attempt < 2; attempt++) {
    act(() => root!.render(<BoardViewportHarness shown />));
    const viewport = host.querySelector("main")!;
    expect(viewport.dataset.scrolled).toBe("false");
    Object.defineProperties(viewport, {
      scrollWidth: { value: 900 },
      clientWidth: { value: 300 },
    });
    act(() => {
      viewport.dispatchEvent(pan());
    });
    expect(viewport.scrollLeft).toBe(110);
    act(() => {
      viewport.dispatchEvent(new Event("scroll"));
    });
    expect(viewport.dataset.scrolled).toBe("true");
    act(() => root!.render(<BoardViewportHarness shown={false} />));
    viewport.dispatchEvent(pan());
    expect(viewport.scrollLeft).toBe(110);
  }
});

test("AddCardInput supports Mod+Enter rapid multi-card entry without closing", () => {
  const continued: string[] = [];
  const committed: string[] = [];
  const host = mount(
    <AddCardInput
      onCommit={(t) => committed.push(t)}
      onCommitAndContinue={(t) => continued.push(t)}
      onCancel={() => {}}
    />,
  );
  const textarea = host.querySelector("textarea")!;
  const setVal = (value: string) => {
    const setter = Object.getOwnPropertyDescriptor(
      HTMLTextAreaElement.prototype,
      "value",
    )?.set;
    act(() => {
      setter?.call(textarea, value);
      textarea.dispatchEvent(new window.Event("input", { bubbles: true }));
      textarea.dispatchEvent(
        new window.KeyboardEvent("keyup", { bubbles: true }),
      );
    });
  };

  setVal("Beat one");
  act(() => {
    textarea.dispatchEvent(
      new window.KeyboardEvent("keydown", {
        key: "Enter",
        metaKey: true,
        bubbles: true,
        cancelable: true,
      }),
    );
  });
  expect(continued).toEqual(["Beat one"]);
  expect(committed).toEqual([]);
  expect(textarea.value).toBe("");

  setVal("Beat two");
  act(() => {
    textarea.dispatchEvent(
      new window.KeyboardEvent("keydown", {
        key: "Enter",
        bubbles: true,
        cancelable: true,
      }),
    );
  });
  expect(committed).toEqual(["Beat two"]);
});

test("BoardPrintHeader and BoardScenePeek render print metadata and scene preview details", () => {
  let opened = 0;
  const host = mount(
    <div>
      <BoardPrintHeader
        projectTitle="Harbour Lights"
        activeSeason={{ id: "s-2", number: 2, title: "Winter" }}
        summary="4 storylines · 6 episodes · 12 cards · 8 linked"
        hasActiveFilter={true}
      />
      <BoardScenePeek
        open={true}
        episode={EP_201}
        scene={{
          blockId: "sc-7",
          number: "7",
          heading: "EXT. MAINLAND SLIP - DAY",
          synopsis: "Spring low strands the ferry.",
          progress: "handed_in",
          excerpt: ["Fog hugs the slipway."],
          characters: ["CAL", "IDA"],
        }}
        compact={false}
        onOpenChange={() => {}}
        onOpenScene={() => {
          opened += 1;
        }}
        onRestoreFocus={() => {}}
      />
    </div>,
  );
  expect(host.textContent).toContain("Harbour Lights · Board");
  expect(host.textContent).toContain(BOARD_WORDS.printFilteredNote);
  expect(document.body.textContent).toContain("Spring low strands the ferry.");
  expect(document.body.textContent).toContain(
    ASSIGNMENT_WORDS.progressNames.handed_in,
  );
  expect(document.body.textContent).toContain("Fog hugs the slipway.");
  expect(document.body.textContent).toContain("CAL");

  const openBtn = [...document.body.querySelectorAll("button")].find(
    (b) => b.textContent === BOARD_WORDS.openScene,
  )!;
  act(() => openBtn.click());
  expect(opened).toBe(1);
  act(() => {
    root?.render(null);
  });
});
