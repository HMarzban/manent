// Pure TypeScript ShowcaseRunnerPorts factory (zero React hooks) bridging choreography actions to live services, EditorDemoPort and DOM adapters.
import { scaleDuration } from "@manent/demo";
import type {
  ActionTarget,
  ShowcaseChapter,
  ShowcaseRunnerPorts,
} from "@manent/demo";
import { SHOWCASE_WORDS, resolveWordDomain } from "@manent/ui";
import type { UiWordTables } from "@manent/ui";
import { closeBeside } from "../../beside/open-beside.ts";
import type { Environment, PersonServices } from "../../services/ports.ts";
import { paletteActions } from "../../state/palette.store.ts";
import {
  selectors as showcaseSelectors,
  showcaseActions,
} from "../../state/showcase.store.ts";
import type { ConnectionControl } from "../connection-transport.ts";
import { prefersReducedMotion } from "../dom-utils.ts";
import { SLACK_WATER_DOC_ID, hasChapterGuard } from "./chapter-cleanups.ts";
import {
  clickDomElement,
  dispatchShowcaseKey,
  moveLibraryProjectToFolder,
  resolveTargetElement,
  scrollAndMeasure,
  waitForDemoControls,
  shortAccessibleLabel,
  toggleDomElement,
  typeIntoDomControl,
} from "./dom-adapters.ts";
import type { ShowcasePointerHandle } from "./pointer-overlay.tsx";
import {
  createShowcaseEditorActions,
  waitForEditorPort,
} from "./showcase-editor-actions.ts";
import type { ShowcasePortRuntime } from "./showcase-editor-actions.ts";
import {
  applyShowcaseSettingsPatch,
  docIdFromPath,
  sleepAbortable,
  waitWithSignal,
} from "./showcase-entry.ts";
import { resolveOrWaitDomTarget, waitForDomTarget } from "./target-resolver.ts";

const DOM_WAIT_MS = 8_000;
const COMMAND_WAIT_MS = 12_000;

interface ShowcasePortsContext {
  readonly chapter: ShowcaseChapter;
  readonly epoch: number;
  readonly environment: Environment;
  readonly runtime: ShowcasePortRuntime;
  readonly navigateHref: (path: string) => Promise<void>;
  readonly getServices: () => PersonServices;
  readonly getConnection: () => ConnectionControl | null;
  readonly getPointer: () => ShowcasePointerHandle | null;
  readonly closePopovers: () => void;
}

function conciseCaption(
  key: string | null,
  words: UiWordTables["showcase"],
): string | null {
  if (!key || key.endsWith(":intro")) return null;
  const text = words.captions[key];
  return text && text.length <= 42 ? text : null;
}

const isCurrentEpoch = (check: number): boolean =>
  showcaseSelectors.get().runEpoch === check;

const glideMs = (ms: number): number =>
  scaleDuration(ms, showcaseSelectors.get().speed, prefersReducedMotion());

/** Builds a pure `ShowcaseRunnerPorts` adapter for one chapter run at `ctx.epoch`. */
export function createShowcasePorts(
  ctx: ShowcasePortsContext,
): ShowcaseRunnerPorts {
  const { chapter, epoch, environment, runtime, getServices, getPointer } = ctx;
  const { schedule, now } = environment;
  const words = (): UiWordTables["showcase"] => {
    const catalog = environment.i18n?.uiCatalog.get();
    return catalog !== undefined
      ? resolveWordDomain(catalog, "showcase")
      : SHOWCASE_WORDS;
  };
  const isEpochCurrent = (): boolean => isCurrentEpoch(epoch);
  const live = (signal: AbortSignal): boolean =>
    !signal.aborted && isEpochCurrent();
  const sleep = (ms: number, signal: AbortSignal): Promise<void> =>
    sleepAbortable(ms, signal, schedule);
  const cue = (fallback: string): string =>
    conciseCaption(runtime.activeCaptionKey, words()) ?? fallback;
  const clickHereLabel = (): string => cue(words().spotlight.clickHere);

  const labelForTyping = (text: string): string => {
    const t = text.trim();
    const s = words().spotlight;
    return t && t.length <= 20 ? s.typing(t) : cue(s.typing(t.slice(0, 18)));
  };

  const labelForClick = (el: Element): string => {
    const short = shortAccessibleLabel(el);
    return short ? words().spotlight.clicking(short) : clickHereLabel();
  };

  const movePointerToDom = async (
    target: ActionTarget,
    ms: number,
    signal: AbortSignal,
    opts?: {
      readonly forTyping?: boolean;
      readonly label?: (el: HTMLElement) => string;
    },
  ): Promise<HTMLElement | null> => {
    const forTyping = opts?.forTyping ?? false;
    const el = await resolveOrWaitDomTarget(target, {
      forTyping,
      timeoutMs: DOM_WAIT_MS,
      signal,
      commentDocId: runtime.getActiveDocId() ?? SLACK_WATER_DOC_ID,
      now,
      sleep,
    });
    if (!el || signal.aborted) return null;
    const pt = await scrollAndMeasure(el, prefersReducedMotion(), signal);
    if (signal.aborted) return null;
    const label = opts?.label
      ? opts.label(el)
      : cue(words().spotlight.lookHere);
    getPointer()?.highlight(el, { label, pulse: true });
    await getPointer()?.moveTo(pt.x, pt.y, ms, signal);
    if (signal.aborted) return null;
    return el.isConnected ? el : resolveTargetElement(target, { forTyping });
  };

  const glideAndPress = async (
    target: ActionTarget,
    ms: number,
    signal: AbortSignal,
    label: (el: HTMLElement) => string,
    requireEl = false,
  ): Promise<HTMLElement | null> => {
    const el = await movePointerToDom(target, ms, signal, { label });
    if (signal.aborted || (requireEl && !el)) return null;
    await getPointer()?.press(signal);
    const wait = waitForDemoControls(signal);
    if (wait) await wait;
    if (!live(signal)) return null;
    return el && !el.isConnected ? resolveTargetElement(target) : el;
  };

  const editorActions = createShowcaseEditorActions({
    chapter,
    environment,
    runtime,
    isEpochCurrent,
    glideMs,
    sleep,
    cue,
    labelForTyping,
    getPointer,
  });

  return {
    isCurrentEpoch,
    getSpeed: () => showcaseSelectors.get().speed,
    isReducedMotion: prefersReducedMotion,
    sleep,
    onCaption(captionKey) {
      if (!isEpochCurrent()) return;
      runtime.activeCaptionKey = captionKey;
      showcaseActions.setCaptionKey(captionKey, epoch);
    },
    hasGuard: (guardId) => hasChapterGuard(guardId, runtime.guards),
    markGuard: (guardId) => void runtime.guards.add(guardId),
    onAction(actionIndex) {
      if (isEpochCurrent()) runtime.lastActionIndex = actionIndex;
    },
    async moveTo(target, durationMs, signal) {
      if (!live(signal)) return false;
      if (target.kind === "editorBlock")
        return editorActions.moveEditorBlock(target, durationMs, signal);
      if (target.kind === "editorText")
        return editorActions.selectEditorText(target, durationMs, signal);
      return (await movePointerToDom(target, durationMs, signal)) !== null;
    },
    async click(target, settleMs, signal) {
      if (!live(signal)) return false;
      if (target.kind === "editorBlock")
        return editorActions.clickEditorBlock(target, settleMs, signal);
      if (target.kind === "autocomplete")
        return editorActions.clickAutocomplete(
          target,
          settleMs,
          glideAndPress,
          signal,
        );
      if (
        target.kind === "demoTarget" &&
        target.id === "palette-gem" &&
        getServices().settings.get("appearance.gems") === false
      ) {
        return true;
      }
      if (
        chapter.id === "showcase-writers-room" &&
        target.kind === "demoTarget" &&
        target.id === "alt-use-1"
      ) {
        await runtime.captureOriginalIda(runtime.lastCaretBlockId);
        if (signal.aborted) return false;
      }
      const el = await glideAndPress(
        target,
        glideMs(420),
        signal,
        labelForClick,
        true,
      );
      if (!el) return false;
      clickDomElement(el, target);
      if (settleMs > 0) await sleep(settleMs, signal);
      return !signal.aborted;
    },
    async toggle(target, want, signal) {
      if (!live(signal)) return false;
      const label = () => cue(words().spotlight.toggling(want));
      const el = await glideAndPress(target, glideMs(380), signal, label, true);
      return el !== null && toggleDomElement(el, want);
    },
    async type(action, signal) {
      if (!live(signal)) return false;
      const speed = showcaseSelectors.get().speed;
      if (action.target.kind === "editorBlock") {
        return editorActions.typeEditorBlock(
          action,
          action.target,
          speed,
          signal,
        );
      }
      if (action.target.kind === "editorText") {
        return editorActions.typeEditorText(
          action,
          action.target,
          speed,
          signal,
        );
      }
      const el = await movePointerToDom(action.target, glideMs(320), signal, {
        forTyping: true,
        label: () => labelForTyping(action.text),
      });
      if (!el || signal.aborted) return false;
      return typeIntoDomControl({
        ...action,
        element: el,
        seedKey: `${chapter.id}:dom:${action.text.slice(0, 12)}`,
        speed,
        now,
        sleep,
        signal,
      });
    },
    async pressKey(key, target, signal) {
      if (!live(signal)) return false;
      const wait = waitForDemoControls(signal);
      if (wait) await wait;
      if (!live(signal)) return false;
      const el = target
        ? resolveTargetElement(target, { forTyping: true })
        : null;
      dispatchShowcaseKey(key, el);
      if (key === "Escape") {
        paletteActions.close();
        ctx.closePopovers();
      }
      return true;
    },
    select: async (target, signal) =>
      live(signal) &&
      editorActions.selectEditorText(target, glideMs(360), signal),
    async runCommand(id, fromTarget, signal) {
      if (!live(signal)) return false;
      if (fromTarget) {
        const label = (el: HTMLElement) =>
          conciseCaption(runtime.activeCaptionKey, words()) ??
          labelForClick(el);
        await glideAndPress(fromTarget, glideMs(380), signal, label);
        if (signal.aborted) return false;
      }
      const ready = await waitWithSignal(
        () => {
          const st = getServices().commands.state(id);
          return st.visible && st.enabled ? true : null;
        },
        (check) => getServices().commands.subscribe(check),
        COMMAND_WAIT_MS,
        signal,
        schedule,
        () => false,
      );
      if (!live(signal) || !ready) return false;
      getServices().commands.run(id, "control");
      return true;
    },
    async navigate(path, navOptions, signal) {
      if (!live(signal)) return false;
      getPointer()?.highlight(null);
      if (navOptions.teardownBeside) closeBeside();
      runtime.setExpectedDocId(docIdFromPath(path));
      await ctx.navigateHref(path);
      return !signal.aborted;
    },
    async writers(count, placement, signal) {
      if (!live(signal)) return false;
      const docId = runtime.getActiveDocId();
      if (!docId) return false;
      if (count > 0) runtime.spawnedWriterDocs.add(docId);
      const afterBlockId = count === 0 ? null : runtime.lastCaretBlockId;
      try {
        await getServices().api.writers({
          docId,
          count,
          afterBlockId,
          placement,
        });
        return !signal.aborted;
      } catch {
        return false;
      }
    },
    async moveProjectToFolder(params, signal) {
      if (!live(signal)) return false;
      if (params.fromTarget) {
        await glideAndPress(
          params.fromTarget,
          glideMs(400),
          signal,
          clickHereLabel,
        );
        if (signal.aborted) return false;
      }
      if (params.toTarget) {
        const toLabel = (el: HTMLElement) => {
          const dest = shortAccessibleLabel(el);
          return dest ? words().spotlight.movingTo(dest) : clickHereLabel();
        };
        await glideAndPress(params.toTarget, glideMs(480), signal, toLabel);
        if (signal.aborted) return false;
      }
      const services = getServices();
      const moved = await moveLibraryProjectToFolder(services, params);
      if (moved && params.folderId !== null) {
        const { workspaceId } = params;
        const { projectId, previousFolderId } = moved;
        runtime.pushCleanup(
          () =>
            void services.folders
              .moveProject(workspaceId, projectId, previousFolderId)
              .catch(() => {}),
        );
      }
      return moved !== null;
    },
    async setConfig(patch, signal) {
      if (!live(signal)) return false;
      applyShowcaseSettingsPatch({
        patch,
        services: getServices(),
        connection: ctx.getConnection(),
        activeDocId: runtime.getActiveDocId(),
        isLive: () => live(signal),
      });
      if (patch.scrollToPage !== undefined) {
        const getDoc = () => runtime.getActiveDocId();
        const port = await waitForEditorPort(getDoc, signal, schedule);
        if (port && !signal.aborted)
          await port.scrollToPage(patch.scrollToPage);
      }
      return !signal.aborted;
    },
    waitUntil: async (target, timeoutMs, signal) =>
      live(signal) &&
      (await waitForDomTarget(target, timeoutMs, signal)) !== null,
  };
}
