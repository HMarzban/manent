// The pitch popover's own React root, anchored to the state bar's Pitch button.
import { ROOM_WORDS, resolveWordDomain } from "@manent/ui";
import type { UiWordTables } from "@manent/ui";
import { createElement } from "react";
import { createRoot } from "react-dom/client";
import type { Root } from "react-dom/client";
import type { WebI18nRuntime } from "../boot/i18n-runtime.ts";
import { PitchPopover } from "./pitch-popover.tsx";
import { submitPitch } from "./pitch.ts";

let root: Root | null = null;
let container: HTMLDivElement | null = null;
let nextSession = 0;

function ensureRoot(): Root {
  if (root !== null) return root;
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  return root;
}

function stateBarPitchPlace(
  words: Pick<UiWordTables["room"], "pitchAction"> = ROOM_WORDS,
): { left: number; top: number } {
  const bar = document.querySelector("[data-region='state_bar']");
  const buttons = bar?.querySelectorAll("button") ?? [];
  let anchor: Element | null = null;
  for (const button of buttons) {
    if (button.textContent?.trim() === words.pitchAction) {
      anchor = button;
      break;
    }
  }
  const target = anchor ?? bar;
  if (target === null) return { left: 24, top: 64 };
  const rect = target.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) return { left: 24, top: 64 };
  return {
    left: Math.round(rect.left),
    top: Math.round(rect.bottom + 6),
  };
}

export function openPitchPopover(options: {
  docId: string;
  blockId: string;
  authorUserId: string;
  i18n?: WebI18nRuntime;
  words?: UiWordTables["room"];
  onRestoreFocus(): void;
}): void {
  const sessionId = ++nextSession;
  const currentRoot = ensureRoot();
  const words =
    options.words ??
    (options.i18n !== undefined
      ? resolveWordDomain(options.i18n.uiCatalog.get(), "room")
      : ROOM_WORDS);
  const place = stateBarPitchPlace(words);

  const close = (): void => {
    if (sessionId !== nextSession) return;
    currentRoot.render(null);
    options.onRestoreFocus();
  };

  currentRoot.render(
    createElement(PitchPopover, {
      key: sessionId,
      place,
      words,
      onSubmit(text) {
        submitPitch({
          docId: options.docId,
          blockId: options.blockId,
          text,
          authorUserId: options.authorUserId,
        });
        close();
      },
      onClose: close,
    }),
  );
}
