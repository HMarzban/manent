// EditorDemoPort choreography handlers (port/block waits, move, select, click, autocomplete, type) for the Live Demo Showcase.
import type {
  ActionTarget,
  ShowcaseChapter,
  ShowcaseRunnerPorts,
  ShowcaseSpeed,
} from "@manent/demo";
import { SHOWCASE_WORDS, resolveWordDomain } from "@manent/ui";
import {
  editorDemoPort,
  subscribeEditorDemoPorts,
} from "../../editor-host/demo-port.ts";
import type {
  DemoEditFence,
  DemoRect,
  EditorDemoPort,
} from "../../editor-host/demo-port.ts";
import type { Environment } from "../../services/ports.ts";
import {
  measureEditorBlockPoint,
  runTypingSteps,
  waitForDemoControls,
} from "./dom-adapters.ts";
import type { ShowcasePointerHandle } from "./pointer-overlay.tsx";
import { waitWithSignal } from "./showcase-entry.ts";
import type { Scheduler } from "./showcase-entry.ts";
import { editorBlockElement } from "./target-resolver.ts";

const PORT_WAIT_MS = 15_000;
const BLOCK_WAIT_MS = 4_500;

export interface TypedBlockState {
  readonly docId: string;
  readonly blockId: string;
  readonly prefix: string;
}

export interface ShowcasePortRuntime {
  activeCaptionKey: string | null;
  lastActionIndex: number;
  lastCaretBlockId: string | null;
  lastTypedBlock: TypedBlockState | null;
  readonly guards: Set<string>;
  readonly spawnedWriterDocs: Set<string>;
  getActiveDocId(): string | null;
  setExpectedDocId(docId: string | null): void;
  ensureFence(port: EditorDemoPort): DemoEditFence;
  captureOriginalIda(blockId: string | null): Promise<void>;
  pushCleanup(fn: () => void | Promise<void>): void;
}

/** Waits for the active document's `EditorDemoPort` to register (event-driven + bounded poll). */
export function waitForEditorPort(
  getDocId: () => string | null,
  signal: AbortSignal,
  schedule: Scheduler,
): Promise<EditorDemoPort | null> {
  const read = (): EditorDemoPort | null => {
    const id = getDocId();
    return id ? editorDemoPort(id) : null;
  };
  return waitWithSignal(
    read,
    (check) => {
      let open = true;
      const unsub = subscribeEditorDemoPorts(check);
      let cancel = schedule(function poll() {
        check();
        if (open) cancel = schedule(poll, 120);
      }, 120);
      return () => {
        open = false;
        unsub();
        cancel();
      };
    },
    PORT_WAIT_MS,
    signal,
    schedule,
  );
}

type TypeAction = Parameters<ShowcaseRunnerPorts["type"]>[0];
type GlideAndPressFn = (
  target: ActionTarget,
  ms: number,
  signal: AbortSignal,
  label: (el: HTMLElement) => string,
  requireEl?: boolean,
) => Promise<HTMLElement | null>;

/** Builds editor-focused action handlers (block move/click/type, text selection/replace, autocomplete) for `createShowcasePorts`. */
export function createShowcaseEditorActions(deps: {
  readonly chapter: ShowcaseChapter;
  readonly environment: Environment;
  readonly runtime: ShowcasePortRuntime;
  readonly isEpochCurrent: () => boolean;
  readonly glideMs: (baseMs: number) => number;
  readonly sleep: (ms: number, signal: AbortSignal) => Promise<void>;
  readonly cue: (fallback: string) => string;
  readonly labelForTyping: (text: string) => string;
  readonly getPointer: () => ShowcasePointerHandle | null;
}) {
  const { chapter, environment, runtime, isEpochCurrent, glideMs, sleep } =
    deps;
  const { cue, labelForTyping, getPointer } = deps;
  const { schedule, now } = environment;
  const spotlight = () => {
    const catalog = environment.i18n?.uiCatalog.get();
    return (
      catalog !== undefined
        ? resolveWordDomain(catalog, "showcase")
        : SHOWCASE_WORDS
    ).spotlight;
  };

  const resolveEditor = async (
    match: Parameters<EditorDemoPort["findBlock"]>[0],
    signal: AbortSignal,
  ) => {
    const port = await waitForEditorPort(
      () => runtime.getActiveDocId(),
      signal,
      schedule,
    );
    if (!port || signal.aborted) return null;
    let found = port.findBlock(match);
    const deadline = now() + BLOCK_WAIT_MS;
    while (!found && !signal.aborted && now() < deadline) {
      await sleep(100, signal);
      if (!signal.aborted) found = port.findBlock(match);
    }
    if (!found || signal.aborted) return null;
    runtime.lastCaretBlockId = found.blockId;
    return { port, found };
  };

  const aimBlock = async (
    blockId: string,
    rect: DemoRect,
    label: string,
    x: number,
    y: number,
    ms: number,
    signal: AbortSignal,
  ): Promise<boolean> => {
    getPointer()?.highlight(editorBlockElement(blockId), {
      rect,
      label,
      pulse: true,
    });
    await getPointer()?.moveTo(x, y, ms, signal);
    return !signal.aborted;
  };

  const selectEditorText = async (
    target: Extract<ActionTarget, { readonly kind: "editorText" }>,
    ms: number,
    signal: AbortSignal,
  ): Promise<boolean> => {
    const hit = await resolveEditor({ includes: target.blockIncludes }, signal);
    if (!hit) return false;
    const { port, found } = hit;
    const pt = port.selectText(found.blockId, target.substring);
    const x = pt?.x ?? found.rect.x + found.rect.width / 2;
    const y = pt?.y ?? found.rect.y + found.rect.height / 2;
    return aimBlock(
      found.blockId,
      found.rect,
      spotlight().selecting(target.substring),
      x,
      y,
      ms,
      signal,
    );
  };

  return {
    selectEditorText,

    async moveEditorBlock(
      target: Extract<ActionTarget, { readonly kind: "editorBlock" }>,
      durationMs: number,
      signal: AbortSignal,
    ): Promise<boolean> {
      const hit = await resolveEditor(target.match, signal);
      if (!hit) return false;
      const { rect, blockId } = hit.found;
      return aimBlock(
        blockId,
        rect,
        cue(spotlight().lookHere),
        rect.x + rect.width / 2,
        rect.y + rect.height / 2,
        durationMs,
        signal,
      );
    },

    async clickEditorBlock(
      target: Extract<ActionTarget, { readonly kind: "editorBlock" }>,
      settleMs: number,
      signal: AbortSignal,
    ): Promise<boolean> {
      const hit = await resolveEditor(target.match, signal);
      if (!hit) return false;
      const { port, found } = hit;
      if (
        chapter.id === "showcase-writers-room" &&
        target.match.afterCharacter === "IDA"
      ) {
        await runtime.captureOriginalIda(found.blockId);
        if (signal.aborted) return false;
      }
      const wait = waitForDemoControls(signal);
      if (wait) await wait;
      if (signal.aborted || !isEpochCurrent()) return false;
      const pt = port.placeCaret(
        found.blockId,
        target.edge ?? "end",
        target.match.includes || undefined,
      );
      const x = pt?.x ?? found.rect.x + found.rect.width * 0.7;
      const y = pt?.y ?? found.rect.y + found.rect.height / 2;
      const ok = await aimBlock(
        found.blockId,
        found.rect,
        cue(spotlight().putCaret),
        x,
        y,
        glideMs(420),
        signal,
      );
      if (!ok) return false;
      await getPointer()?.press(signal);
      if (settleMs > 0) await sleep(settleMs, signal);
      return !signal.aborted;
    },

    async clickAutocomplete(
      target: Extract<ActionTarget, { readonly kind: "autocomplete" }>,
      settleMs: number,
      glideAndPress: GlideAndPressFn,
      signal: AbortSignal,
    ): Promise<boolean> {
      const el = await glideAndPress(target, glideMs(320), signal, () =>
        spotlight().clicking(target.label),
      );
      if (signal.aborted) return false;
      const typed = runtime.lastTypedBlock;
      const port = typed ? editorDemoPort(typed.docId) : null;
      const rem =
        typed &&
        target.label.toLowerCase().startsWith(typed.prefix.toLowerCase())
          ? target.label.slice(typed.prefix.length)
          : "";
      if (typed && port && rem) {
        port.acceptAutocomplete(typed.blockId, rem, runtime.ensureFence(port));
      } else {
        el?.click();
      }
      if (settleMs > 0) await sleep(settleMs, signal);
      return !signal.aborted;
    },

    async typeEditorBlock(
      action: TypeAction,
      target: Extract<ActionTarget, { readonly kind: "editorBlock" }>,
      speed: ShowcaseSpeed,
      signal: AbortSignal,
    ): Promise<boolean> {
      const hit = await resolveEditor(target.match, signal);
      if (!hit) return false;
      const { port, found } = hit;
      const fence = runtime.ensureFence(port);
      const blockId =
        action.newBlock !== undefined
          ? port.insertBlockAfter(found.blockId, action.newBlock, fence)
          : found.blockId;
      if (!blockId) return false;
      runtime.lastCaretBlockId = blockId;
      runtime.lastTypedBlock = {
        docId: port.docId,
        blockId,
        prefix: action.text,
      };
      const label = labelForTyping(action.text);
      const anchor = measureEditorBlockPoint(blockId, found.rect);
      const aimed = await aimBlock(
        blockId,
        found.rect,
        label,
        anchor.x,
        anchor.y,
        glideMs(280),
        signal,
      );
      if (!aimed || !isEpochCurrent()) return false;
      let bound = anchor.element !== null;
      const bindMounted = (): void => {
        if (bound) return;
        const mounted = editorBlockElement(blockId);
        if (mounted) {
          bound = true;
          getPointer()?.highlight(mounted, { label, pulse: false });
        }
      };
      return runTypingSteps({
        text: action.text,
        seedKey: `${chapter.id}:${blockId}:${action.text.slice(0, 12)}`,
        cadence: action.cadence,
        speed,
        typo: action.typo,
        sleep,
        signal,
        now,
        isLive: isEpochCurrent,
        onChars: (text) => {
          port.insertText(blockId, text, fence);
          bindMounted();
        },
        onBackspace: (count) => {
          port.deleteBack(blockId, count, fence);
          bindMounted();
        },
      });
    },

    async typeEditorText(
      action: TypeAction,
      target: Extract<ActionTarget, { readonly kind: "editorText" }>,
      speed: ShowcaseSpeed,
      signal: AbortSignal,
    ): Promise<boolean> {
      const hit = await resolveEditor(
        { includes: target.blockIncludes },
        signal,
      );
      if (!hit) return false;
      const { port, found } = hit;
      getPointer()?.highlight(editorBlockElement(found.blockId), {
        rect: found.rect,
        label: labelForTyping(action.text),
        pulse: true,
      });
      const fence = runtime.ensureFence(port);
      await sleep(Math.round(280 / speed), signal);
      if (signal.aborted || !isEpochCurrent()) return false;
      return port.replaceRange(
        found.blockId,
        target.substring,
        action.text,
        fence,
      );
    },
  };
}
