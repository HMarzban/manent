// Pure, port-injected behavioural runner for the 11-chapter live Demo Tour (zero DOM/Bun/Node globals).
import { createRng } from "../seed/rng.ts";
import type {
  ShowcaseAction,
  ShowcaseChapter,
  ShowcaseRunHandle,
  ShowcaseRunOptions,
  ShowcaseRunResult,
  ShowcaseRunnerPorts,
  ShowcaseSpeed,
  TeardownStack,
} from "./showcase-types.ts";

const DEFAULT_MOVE_MS = 480;
const DEFAULT_WAIT_UNTIL_TIMEOUT_MS = 4_000;
const TYPO_PAUSE_MS = 140;
const BACKSPACE_MS = 44;

export type TypingStep =
  | { readonly kind: "char"; readonly char: string; readonly delayMs: number }
  | { readonly kind: "backspace"; readonly delayMs: number };

/** Scales a base duration by playback speed; collapses pointer motion to 0 ms under reduced motion. */
export function scaleDuration(
  ms: number,
  speed: ShowcaseSpeed,
  reducedMotion = false,
): number {
  if (reducedMotion || ms <= 0) return 0;
  return Math.max(0, Math.round(ms / speed));
}

function hashSeedKey(key: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < key.length; i += 1) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash || 1;
}

function charDelay(
  char: string,
  cadence: "human" | "fast",
  baseMs: number,
): number {
  if (cadence === "fast") return baseMs;
  if (char === " ") return baseMs + 35;
  if (char === "," || char === "—" || char === ";") return baseMs + 90;
  if (char === "." || char === "?" || char === "!") return baseMs + 150;
  return baseMs;
}

/** Deterministic per-character typing schedule with natural punctuation pauses and optional typo correction. */
export function typingStepDelays(
  text: string,
  seedKey: string,
  cadence: "human" | "fast",
  speed: ShowcaseSpeed,
  typo?: { readonly at: number; readonly wrong: string },
): TypingStep[] {
  const rng = createRng(hashSeedKey(seedKey));
  const nextBase = (): number =>
    cadence === "fast" ? rng.int(18, 30) : rng.int(38, 66);
  const steps: TypingStep[] = [];
  const validTypo =
    typo !== undefined &&
    typo.at >= 0 &&
    typo.wrong.length > 0 &&
    typo.at + typo.wrong.length <= text.length;

  for (let i = 0; i < text.length; i += 1) {
    if (validTypo && i === typo.at) {
      for (const wrongChar of typo.wrong) {
        steps.push({
          kind: "char",
          char: wrongChar,
          delayMs: scaleDuration(
            charDelay(wrongChar, cadence, nextBase()),
            speed,
          ),
        });
      }
      for (let k = 0; k < typo.wrong.length; k += 1) {
        steps.push({
          kind: "backspace",
          delayMs: scaleDuration(k === 0 ? TYPO_PAUSE_MS : BACKSPACE_MS, speed),
        });
      }
    }
    const ch = text[i]!;
    steps.push({
      kind: "char",
      char: ch,
      delayMs: scaleDuration(charDelay(ch, cadence, nextBase()), speed),
    });
  }
  return steps;
}

/** LIFO teardown stack: idempotent, runs newest-first, isolates individual hook throws. */
export function createTeardownStack(): TeardownStack {
  const hooks: (() => void | Promise<void>)[] = [];
  let ran = false;
  return {
    register(fn) {
      if (ran) return;
      hooks.push(fn);
    },
    async runAll() {
      if (ran) return;
      ran = true;
      for (let i = hooks.length - 1; i >= 0; i -= 1) {
        try {
          await hooks[i]!();
        } catch {
          // One hook throwing must never stop remaining LIFO teardowns from restoring state.
        }
      }
      hooks.length = 0;
    },
  };
}

function guardOf(action: ShowcaseAction | undefined): string | undefined {
  if (action === undefined) return undefined;
  if (
    action.op === "click" ||
    action.op === "type" ||
    action.op === "checkpoint"
  ) {
    return action.idempotentGuard;
  }
  return undefined;
}

/**
 * Executes a declarative `ShowcaseChapter` against injected ports with strict monotonic epoch checking,
 * `AbortSignal` cancellation, dynamic speed scaling, idempotent replay guards, and LIFO teardown.
 */
export function runShowcaseChapter(
  chapter: ShowcaseChapter,
  ports: ShowcaseRunnerPorts,
  options: ShowcaseRunOptions,
): ShowcaseRunHandle {
  const { epoch, signal } = options;
  const useFallback = options.useFallback ?? false;
  const startAt = Math.max(0, options.startAt ?? 0);
  const stack = createTeardownStack();
  let cancelled = false;

  const isAlive = (): boolean =>
    !cancelled && !signal.aborted && ports.isCurrentEpoch(epoch);

  const executeAction = async (
    action: ShowcaseAction,
    index: number,
  ): Promise<boolean> => {
    const speed = ports.getSpeed();
    const reduced = ports.isReducedMotion?.() ?? false;

    switch (action.op) {
      case "moveTo":
        return ports.moveTo(
          action.target,
          scaleDuration(action.durationMs ?? DEFAULT_MOVE_MS, speed, reduced),
          signal,
        );
      case "click":
        return ports.click(
          action.target,
          scaleDuration(action.settleMs ?? 0, speed),
          signal,
        );
      case "toggle":
        return ports.toggle(action.target, action.want, signal);
      case "type": {
        const text =
          useFallback && action.fallbackText !== undefined
            ? action.fallbackText
            : action.text;
        return ports.type(
          {
            target: action.target,
            text,
            newBlock: action.newBlock,
            cadence: action.cadence ?? "human",
            typo:
              useFallback && action.fallbackText !== undefined
                ? undefined
                : action.typo,
            replace: action.replace,
            submit: action.submit,
          },
          signal,
        );
      }
      case "pressKey":
        return ports.pressKey(action.key, action.target, signal);
      case "select":
        return ports.select(action.target, signal);
      case "runCommand":
        return ports.runCommand(action.id, action.fromTarget, signal);
      case "navigate":
        return ports.navigate(
          action.path,
          { teardownBeside: action.teardownBeside ?? false },
          signal,
        );
      case "writers":
        return ports.writers(action.count, action.placement, signal);
      case "moveProjectToFolder":
        return ports.moveProjectToFolder(
          {
            workspaceId: action.workspaceId,
            projectKey: action.projectKey,
            folderId: action.folderId,
            fromTarget: action.fromTarget,
            toTarget: action.toTarget,
          },
          signal,
        );
      case "setConfig": {
        const { fallbackScrollToPage, scrollToPage, ...rest } = action.patch;
        const resolvedScroll =
          useFallback && fallbackScrollToPage !== undefined
            ? fallbackScrollToPage
            : scrollToPage;
        return ports.setConfig(
          resolvedScroll === undefined
            ? rest
            : { ...rest, scrollToPage: resolvedScroll },
          signal,
        );
      }
      case "wait": {
        if (action.until !== undefined && ports.waitUntil !== undefined) {
          return ports.waitUntil(
            action.until,
            action.timeoutMs ?? DEFAULT_WAIT_UNTIL_TIMEOUT_MS,
            signal,
          );
        }
        const ms = scaleDuration(action.ms ?? 0, speed);
        if (ms > 0) await ports.sleep(ms, signal);
        return true;
      }
      case "checkpoint":
        ports.onCaption(action.captionKey, index);
        return true;
    }
  };

  const done: Promise<ShowcaseRunResult> = (async () => {
    let lastActionIndex = startAt - 1;
    let lastCaptionKey = chapter.initialCaptionKey;

    if (!isAlive()) {
      return { status: "aborted", lastActionIndex, lastCaptionKey };
    }
    if (startAt === 0) {
      ports.onCaption(chapter.initialCaptionKey, -1);
    }

    for (let i = startAt; i < chapter.actions.length; i += 1) {
      if (!isAlive()) {
        return { status: "aborted", lastActionIndex, lastCaptionKey };
      }

      const action = chapter.actions[i]!;
      const guard = guardOf(action);
      if (
        guard !== undefined &&
        action.op !== "checkpoint" &&
        ports.hasGuard?.(guard) === true
      ) {
        lastActionIndex = i;
        continue;
      }

      const ok = await executeAction(action, i);
      if (!isAlive()) {
        return { status: "aborted", lastActionIndex, lastCaptionKey };
      }
      if (action.op === "checkpoint") {
        lastCaptionKey = action.captionKey;
      }
      if (ok && guard !== undefined) {
        const nextGuard = guardOf(chapter.actions[i + 1]);
        if (nextGuard !== guard) {
          ports.markGuard?.(guard);
        }
      }
      lastActionIndex = i;
      ports.onAction?.(i, action);
    }

    return {
      status: isAlive() ? "completed" : "aborted",
      lastActionIndex,
      lastCaptionKey,
    };
  })();

  return {
    epoch,
    chapterId: chapter.id,
    done,
    registerTeardown: (fn) => stack.register(fn),
    teardown: () => stack.runAll(),
    async cancel() {
      cancelled = true;
      await stack.runAll();
    },
  };
}
