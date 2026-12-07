// The state bar's words: what state the document is in (left) and what mode you are in (right).

import type {
  RevisionColour,
  StateLine,
} from "../components/state-bar/state-line.ts";
import { formatCount, joinNames } from "./format.ts";
import { OUTLINE_WORDS } from "./outline.ts";
import { PROMPTER_CONTROL_WORDS } from "./prompter-control.ts";
import { WRITING_WORDS } from "./writing.ts";

/** A fact the state bar may say. Dates and times arrive formatted ("12 Nov", "Mon 22:41"); `over` is negative ("-0:48") when the rundown runs under. */
export type StateFact =
  | { kind: "viewing_version"; name: string | null; date: string }
  | { kind: "showing_changes"; name: string; date: string | null }
  | { kind: "writing_privately" }
  | { kind: "writing_suggestions" }
  | { kind: "driving"; name: string }
  | { kind: "following"; name: string }
  | { kind: "reading_aloud" }
  | { kind: "sprint"; left: string }
  | { kind: "prompter_files"; path: string }
  | { kind: "scene_writer"; name: string }
  | { kind: "changes_since_opened"; count: number; names: readonly string[] }
  | { kind: "air_window" }
  | { kind: "rundown_timing"; air: string; target: string; over: string }
  | {
      kind: "recall";
      colour: RevisionColour;
      name: string;
      at: string;
      people: number;
    }
  | {
      kind: "revision";
      colour: RevisionColour;
      name: string;
      started: string;
      pages: number;
    }
  | {
      kind: "marks_not_collated";
      mode: "this_revision" | "since_full_draft";
      colour: RevisionColour;
      name: string;
    }
  | { kind: "marks_not_collated"; mode: "all" | "none" }
  | { kind: "role_comment" }
  | { kind: "reader_draft"; name: string; date: string }
  | { kind: "prompter_send" }
  | { kind: "prompter_ready" }
  | { kind: "prompter_held"; name: string; canTakeOver: boolean }
  | { kind: "outline_start"; beats: number };

type Kind = StateFact["kind"];

// Each side shows the first fact true in its order; the others wait.
const RIGHT_ORDER: readonly Kind[] = [
  "viewing_version",
  "showing_changes",
  "marks_not_collated",
  "writing_privately",
  "writing_suggestions",
  "driving",
  "following",
  "reading_aloud",
  "sprint",
  "prompter_files",
  "prompter_held",
  "prompter_ready",
  "scene_writer",
  "changes_since_opened",
];
const LEFT_ORDER: readonly Kind[] = [
  "air_window",
  "rundown_timing",
  "recall",
  "revision",
  "role_comment",
  "reader_draft",
  "prompter_send",
  "outline_start",
];

const AIR_WINDOW =
  "In the air window — prompter text changes only when you send it.";
const SHOW_COLLATED = {
  label: "Show collated",
  commandId: "view.marks.collated",
} as const;

type Action = StateLine["actions"][number];

const line = (
  sentence: string,
  actions: readonly Action[] = [],
): StateLine => ({
  sentence,
  chip: null,
  actions,
  dismiss: null,
  attention: false,
});

export interface StateBarWords {
  readonly rundown?: {
    readonly timingLine: (air: string, target: string, over: string) => string;
    readonly airWindow: string;
  };
  readonly prompterControl?: {
    readonly prompterReady: string;
    readonly takeControl: string;
    readonly takeOver: string;
    readonly controlsPrompter: (name: string) => string;
  };
  readonly writing?: {
    readonly rowLine: (n: number) => string;
    readonly positionLines: {
      readonly private: string;
      readonly suggestions: string;
    };
    readonly handIn: string;
  };
  readonly outline?: {
    readonly stateBar: (beats: number) => string;
    readonly startScript: string;
  };
  readonly reader?: {
    readonly canComment: string;
    readonly sinceLastRead: string;
  };
  readonly prompter?: {
    readonly sendToPrompter: string;
  };
  readonly history?: {
    readonly viewingVersion: (ref: string) => string;
    readonly showingChangesSince: (ref: string) => string;
  };
  readonly room?: {
    readonly pitchAction: string;
    readonly takeKeysAction: string;
  };
  readonly labelOf?: (commandId: string) => string | undefined;
}

function timing(
  fact: Extract<StateFact, { kind: "rundown_timing" }>,
  words?: StateBarWords,
): string {
  if (words?.rundown !== undefined) {
    return words.rundown.timingLine(fact.air, fact.target, fact.over);
  }
  const over = fact.over.startsWith("-")
    ? `Under ${fact.over.slice(1)}`
    : `Over ${fact.over}`;
  return `Air ${fact.air} · Target ${fact.target} · ${over}`;
}

function marks(
  fact: Extract<StateFact, { kind: "marks_not_collated" }>,
): string {
  switch (fact.mode) {
    case "this_revision":
      return `Showing ${fact.name} only`;
    case "all":
      return "Showing all revisions";
    case "since_full_draft":
      return `Showing revisions since ${fact.name}, the last full draft`;
    case "none":
      return "Revision marks hidden";
  }
}

/** The line for `fact`; `facts` is every fact, which the air window joins to the rundown's timing. */
function lineFor(
  fact: StateFact,
  facts: readonly StateFact[],
  words?: StateBarWords,
): StateLine {
  const prompterControl = words?.prompterControl ?? PROMPTER_CONTROL_WORDS;
  const airWindowText = words?.rundown?.airWindow ?? AIR_WINDOW;
  switch (fact.kind) {
    case "viewing_version":
      return line(
        words?.history !== undefined
          ? words.history.viewingVersion(
              fact.name === null ? fact.date : `${fact.name}, ${fact.date}`,
            )
          : fact.name === null
            ? `Viewing the version from ${fact.date}`
            : `Viewing ${fact.name}, ${fact.date}`,
        [{ label: "Back to Working", commandId: "history.backToWorking" }],
      );
    case "showing_changes":
      return line(
        words?.history !== undefined
          ? words.history.showingChangesSince(
              fact.date === null ? fact.name : `${fact.name}, ${fact.date}`,
            )
          : fact.date === null
            ? `Showing changes since ${fact.name}`
            : `Showing changes since ${fact.name}, ${fact.date}`,
        [{ label: "Hide", commandId: "history.hideChanges" }],
      );
    case "writing_privately":
      if (words?.writing !== undefined && words.writing !== WRITING_WORDS) {
        return line(
          `${words.writing.rowLine(0)} — ${words.writing.positionLines.private}`,
          [{ label: `${words.writing.handIn}…`, commandId: "writing.handIn" }],
        );
      }
      return line("Writing privately — only you can see this", [
        { label: "Hand in…", commandId: "writing.handIn" },
      ]);
    case "writing_suggestions":
      return line("Writing as suggestions — others accept or decline", [
        { label: "Stop", commandId: "writing.stopSuggestions" },
      ]);
    case "driving":
      return line(`${fact.name} is driving`, [
        { label: words?.room?.pitchAction ?? "Pitch", commandId: "room.pitch" },
        {
          label: words?.room?.takeKeysAction ?? "Take keys",
          commandId: "room.takeKeys",
        },
      ]);
    case "following":
      return line(`Following ${fact.name}`, [
        { label: "Stop", commandId: "room.stopFollowing" },
      ]);
    case "reading_aloud":
      return line("Reading aloud", [
        { label: "Stop", commandId: "readAloud.stop" },
      ]);
    case "sprint":
      return line(`Sprint ${fact.left} left`, [
        { label: "End", commandId: "sprint.end" },
      ]);
    case "prompter_files": {
      const held = facts.find((f) => f.kind === "prompter_held");
      const ready = facts.some((f) => f.kind === "prompter_ready");
      const actions: Action[] = [
        { label: "Stop", commandId: "prompter.stopFiles" },
      ];
      if (held !== undefined && held.canTakeOver) {
        actions.push({
          label: prompterControl.takeOver,
          commandId: "prompter.takeOver",
        });
      } else if (held === undefined && ready) {
        actions.push({
          label: prompterControl.takeControl,
          commandId: "prompter.takeControl",
          tourTarget: "prompter:take_control",
        });
      }
      return line(`Writing prompter files to ${fact.path}`, actions);
    }
    case "scene_writer":
      return line(`${fact.name} is writing this scene`);
    case "changes_since_opened":
      return {
        ...line(
          fact.count === 1
            ? `1 change by ${joinNames(fact.names)} since you last opened`
            : `${formatCount(fact.count)} changes by ${joinNames(fact.names)} since you last opened`,
          [{ label: "Show", commandId: "history.showSinceOpened" }],
        ),
        dismiss: "history.dismissSinceOpened",
      };
    case "air_window": {
      const rundown = facts.find((f) => f.kind === "rundown_timing");
      return {
        ...line(
          rundown
            ? `${timing(rundown, words)} · ${airWindowText}`
            : airWindowText,
        ),
        attention: true,
      };
    }
    case "rundown_timing":
      return line(timing(fact, words));
    case "recall": {
      const revision = facts.find((f) => f.kind === "revision");
      return {
        ...line(
          fact.people === 1
            ? `${fact.name.toUpperCase()} issued ${fact.at} to 1 person`
            : `${fact.name.toUpperCase()} issued ${fact.at} to ${formatCount(fact.people)} people`,
          [
            ...(revision !== undefined && revision.pages > 0
              ? [
                  {
                    label: `Issue ${revision.name}…`,
                    commandId: "production.issue",
                  },
                ]
              : []),
            { label: `Recall ${fact.name}…`, commandId: "production.recall" },
          ],
        ),
        chip: fact.colour,
      };
    }
    case "revision":
      return {
        ...line(
          fact.pages === 1
            ? `${fact.name.toUpperCase()} revision · started ${fact.started} · 1 page revised`
            : `${fact.name.toUpperCase()} revision · started ${fact.started} · ${formatCount(fact.pages)} pages revised`,
          [{ label: `Issue ${fact.name}…`, commandId: "production.issue" }],
        ),
        chip: fact.colour,
      };
    case "marks_not_collated":
      return line(marks(fact), [SHOW_COLLATED]);
    case "role_comment":
      return line(words?.reader?.canComment ?? "View only — you can comment");
    case "reader_draft":
      return line(`${fact.name}, ${fact.date}`, [
        {
          label: words?.reader?.sinceLastRead ?? "Changes since you last read",
          commandId: "history.sinceLastRead",
        },
        { label: "Read aloud", commandId: "readAloud.start" },
      ]);
    case "prompter_send":
      return line("", [
        {
          label: words?.prompter?.sendToPrompter ?? "Send to prompter",
          commandId: "prompter.send",
        },
      ]);
    case "prompter_ready":
      return line(prompterControl.prompterReady, [
        {
          label: prompterControl.takeControl,
          commandId: "prompter.takeControl",
          tourTarget: "prompter:take_control",
        },
      ]);
    case "prompter_held":
      return line(
        prompterControl.controlsPrompter(fact.name),
        fact.canTakeOver
          ? [
              {
                label: prompterControl.takeOver,
                commandId: "prompter.takeOver",
              },
            ]
          : [],
      );
    case "outline_start": {
      const outline = words?.outline ?? OUTLINE_WORDS;
      return line(outline.stateBar(fact.beats), [
        { label: outline.startScript, commandId: "outline.startScript" },
      ]);
    }
  }
}

function first(
  order: readonly Kind[],
  facts: readonly StateFact[],
  words?: StateBarWords,
): StateLine | null {
  for (const kind of order) {
    const fact = facts.find((f) => f.kind === kind);
    if (!fact) continue;
    const built = lineFor(fact, facts, words);
    const labelOf = words?.labelOf;
    if (labelOf === undefined || built.actions.length === 0) return built;
    return {
      ...built,
      actions: built.actions.map((a) => ({
        ...a,
        label: labelOf(a.commandId) ?? a.label,
      })),
    };
  }
  return null;
}

/** One sentence a side: the first true fact in each side's order, or null when none is. */
export function stateBarLines(
  facts: readonly StateFact[],
  words?: StateBarWords,
): { left: StateLine | null; right: StateLine | null } {
  return {
    left: first(LEFT_ORDER, facts, words),
    right: first(RIGHT_ORDER, facts, words),
  };
}
