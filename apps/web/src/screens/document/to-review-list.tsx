// To review's rows: each entry's words, its wordings and its choices, read with the open script.
import type { CrdtDoc } from "@manent/crdt";
import type { BlockJSON } from "@manent/schema";
import { Button, Row, useI18n, useSubscribable, useWords } from "@manent/ui";
import type { UiWordTables } from "@manent/ui";
import { TriangleExclamationPointIcon } from "lucide-react";
import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { useEnvironment, useServices } from "../../services/context.tsx";
import { nameOf } from "../../services/sync/index-entries.ts";
import type { PersonReview } from "../../services/sync/later-index.ts";
import { sceneWords } from "../../services/sync/review-actions.ts";
import type { ReviewEntry } from "../../services/sync/review.ts";

type Entry = ReviewEntry & { id: string };

const textOf = (block: BlockJSON): string =>
  (block.content ?? []).map((run) => run.text).join("");

/** What the row says the passage is. */
function labelOf(
  entry: Entry,
  scene: string | null,
  reviewWords: UiWordTables["review"],
): string {
  if (entry.kind === "recovered") return reviewWords.recoveredRow(scene);
  const names = entry.otherUserIds.map(nameOf);
  const [only] = names;
  if (only !== undefined && names.length === 1)
    return reviewWords.bothChanged(scene, only);
  if (names.length > 1) return reviewWords.severalChanged(scene, names);
  return reviewWords.unknownChanged(scene);
}

/** The choices, in order: Keep as merged, Use mine, then the other side's wording for an overlap. */
function choicesOf(
  entry: Entry,
  doc: CrdtDoc,
  review: PersonReview,
  reviewWords: UiWordTables["review"],
): readonly { label: string; act(): void }[] {
  const keep = {
    label: reviewWords.keepAsMerged,
    act: () => review.keepAsMerged(entry.id),
  };
  const mine = {
    label: reviewWords.useMine,
    act: () => review.useMine(entry.id, doc),
  };
  if (entry.kind === "recovered") return [keep, mine];
  const names = entry.otherUserIds.map(nameOf);
  const theirs = {
    label:
      names.length > 0 && names.length < 3
        ? reviewWords.useNamed(names)
        : reviewWords.useOther,
    act: () => review.useTheirs(entry.id, doc),
  };
  return [keep, mine, theirs];
}

function EntryRow(props: {
  entry: Entry;
  doc: CrdtDoc;
  acted(): void;
}): ReactNode {
  const { entry, doc } = props;
  const { review } = useServices();
  const reviewWords = useWords("review");
  const names =
    entry.kind === "recovered" ? [] : entry.otherUserIds.map(nameOf);
  const wordings: readonly {
    readonly label: string;
    readonly tone: "mine" | "theirs" | "recovered";
    readonly text: string;
  }[] =
    entry.kind === "recovered"
      ? [
          {
            label: reviewWords.recoveredLabel,
            tone: "recovered",
            text: entry.text,
          },
        ]
      : [
          {
            label: reviewWords.mineLabel,
            tone: "mine",
            text: textOf(entry.mine),
          },
          {
            label: reviewWords.theirsLabel(names),
            tone: "theirs",
            text: textOf(entry.theirs),
          },
        ];
  const blockId = entry.blockId;
  return (
    <div
      data-review-block={blockId ?? entry.id}
      className="flex flex-col gap-2 border-b border-line pb-3"
    >
      <Row
        leading={
          <TriangleExclamationPointIcon
            aria-hidden="true"
            className="size-icon text-attention"
          />
        }
      >
        {labelOf(entry, sceneWords(doc, blockId), reviewWords)}
      </Row>
      {wordings.map((wording, index) => (
        // attribution label stays outside <p> so To review's quoted <p> cadence and textContent stay exact
        <div key={index} className="mx-3 flex flex-col gap-0.5">
          <span className="text-micro font-medium text-fg-muted">
            {wording.label}
          </span>
          <p
            data-tone={wording.tone}
            className="mn-review-quote ps-2 text-ui whitespace-pre-wrap"
          >
            {wording.text}
          </p>
        </div>
      ))}
      <div className="flex flex-wrap gap-1 px-3">
        {choicesOf(entry, doc, review, reviewWords).map((choice) => (
          <Button
            key={choice.label}
            variant="outline"
            size="sm"
            onClick={() => {
              choice.act();
              props.acted();
            }}
          >
            {choice.label}
          </Button>
        ))}
      </div>
    </div>
  );
}

/** The open entries, the first section of the History tab; an action moves focus to the next one, or to the caret. */
export function ToReviewList(props: {
  docId: string;
  /** Focuses the entry history.review asked for, once drawn. */
  focusPending: () => boolean;
}): ReactNode {
  const { docId } = props;
  const { review } = useServices();
  const { dom } = useEnvironment();
  const reviewWords = useWords("review");
  const { formatters } = useI18n();
  const entries = useSubscribable(review.entries(docId));
  const doc = review.docOf(docId);
  const list = useRef<HTMLDivElement | null>(null);
  // the place of the entry acted on, so focus goes to the one that takes it
  const acted = useRef<number | null>(null);
  const { focusPending } = props;
  useEffect(() => {
    focusPending();
    const at = acted.current;
    if (at === null) return;
    acted.current = null;
    const rows = list.current?.querySelectorAll("[data-review-block]") ?? [];
    const next = rows[Math.min(at, rows.length - 1)]?.querySelector("button");
    if (next == null) dom.focusPage();
    else next.focus();
  }, [entries, dom, focusPending]);
  if (doc === null || entries.length === 0) return null;
  return (
    <section aria-label={reviewWords.heading} data-tour="to_review">
      <h3 className="mn-group-label">
        {[reviewWords.heading, formatters.formatCount(entries.length)].join(
          " · ",
        )}
      </h3>
      <div ref={list}>
        {entries.map((entry, index) => (
          <EntryRow
            key={entry.id}
            entry={entry}
            doc={doc}
            acted={() => {
              // the last one takes the tab with it, so the caret has focus at once
              if (entries.length === 1) dom.focusPage();
              else acted.current = index;
            }}
          />
        ))}
      </div>
    </section>
  );
}
