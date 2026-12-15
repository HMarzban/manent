// The Send screen's Export body for a rundown: What (Rows and Columns), As (six file types), Checks, preview tiles and counted export.
import { useI18n, useWords } from "@manent/ui";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { SendFormProps } from "../../screens/send/forms.ts";
import { SendFrame } from "../../screens/send/send-frame.tsx";
import type { SendRow } from "../../screens/send/send-frame.tsx";
import { save } from "../../send/script-file.ts";
import type { WrittenFile } from "../../send/script-file.ts";
import { useEnvironment, useServices } from "../../services/context.tsx";
import {
  settledApprovedBlocks,
  unapprovedCount,
  withApprovedText,
} from "./approved-text.ts";
import {
  buildRundownForExport,
  collectMissingRows,
  collectOutsideFontSentence,
  filterRundownRows,
  formatAirDateFile,
  formatAirDateFull,
  includedStoryIds,
  maxRowNumberOf,
  summaryLineOf,
} from "./rundown-export-model.ts";
import {
  STORY_HOLDING_FILE_TYPES,
  waitNextFrame,
} from "./rundown-file-work.ts";
import type {
  RundownFileTypeId,
  RundownFileWork,
} from "./rundown-file-work.ts";
import { writeRundownFile } from "./rundown-files.ts";
import { RundownPreviewTiles } from "./rundown-preview-tiles.tsx";
import type { StoryPageRef } from "./rundown-preview-tiles.tsx";
import {
  RundownWhatContent,
  buildRundownChecksRow,
  useRundownWhatState,
} from "./rundown-send-parts.tsx";
import {
  RundownTypeContent,
  useRundownTypeChoice,
} from "./rundown-type-choice.tsx";
import { useRundownSend } from "./use-rundown-send.ts";

/** Export form body for a rundown document on the Send screen. */
export function RundownExport(props: SendFormProps): ReactNode {
  const { docId } = props;
  const { messages, history, prompter } = useServices();
  const { frame, now, schedule } = useEnvironment();
  const { formatters } = useI18n();
  const editorWords = useWords("editor");
  const prompterWords = useWords("prompter");
  const approvalWords = useWords("prompterApproval");
  const rundownWords = useWords("rundown");
  const rundownSendWords = useWords("rundownSend");
  const state = useRundownSend(docId);

  const choice = useRundownTypeChoice();
  const tickedSet = choice.ticked;
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const left = useRef(new AbortController());
  useEffect(() => {
    const controller = new AbortController();
    left.current = controller;
    return () => controller.abort();
  }, []);

  const maxRowNumber = maxRowNumberOf(state.clock);
  const what = useRundownWhatState(
    state.allColumns,
    state.defaultHiddenColumns,
    maxRowNumber,
  );
  const rangeInvalid =
    what.rowMode === "range" &&
    (what.rangeValidation === null || !what.rangeValidation.ok);

  const filteredRows = useMemo(() => {
    if (state.rundown === null || state.clock === null || rangeInvalid)
      return [];
    return filterRundownRows(state.rundown.rows, state.clock, what.activeRange);
  }, [state.rundown, state.clock, rangeInvalid, what.activeRange]);

  const rundownForExport = useMemo(() => {
    if (state.rundown === null || state.clock === null || rangeInvalid)
      return null;
    return buildRundownForExport({
      title: state.projectTitle,
      rundown: state.rundown,
      clock: state.clock,
      rows: filteredRows,
      allColumns: state.allColumns,
      titleColumn: state.titleColumn,
      stories: state.stories,
      missingDocIds: state.missingDocIds,
      rundownWords,
      prompterWords,
      approvalWords,
      formatters,
    });
  }, [
    state.projectTitle,
    state.rundown,
    state.clock,
    rangeInvalid,
    filteredRows,
    state.allColumns,
    state.titleColumn,
    state.stories,
    state.missingDocIds,
    rundownWords,
    prompterWords,
    approvalWords,
    formatters,
  ]);

  const dateLabelFull =
    state.rundown === null
      ? ""
      : formatAirDateFull(state.rundown.rundown.airDate, formatters);
  const airDateFileLabel =
    state.rundown === null
      ? ""
      : formatAirDateFile(state.rundown.rundown.airDate);
  const summaryLine =
    state.rundown === null || state.clock === null
      ? null
      : summaryLineOf(state.rundown, state.clock, rundownWords, formatters);

  const missingRows = useMemo(
    () =>
      state.clock === null || rangeInvalid
        ? []
        : collectMissingRows(
            filteredRows,
            state.clock,
            state.missingDocIds,
            rundownWords.dash,
          ),
    [
      filteredRows,
      state.clock,
      rangeInvalid,
      state.missingDocIds,
      rundownWords,
    ],
  );

  const outsideFont = useMemo(
    () =>
      rundownForExport === null || state.loadingStories
        ? null
        : collectOutsideFontSentence(
            rundownForExport,
            dateLabelFull,
            summaryLine,
            editorWords,
            formatters,
          ),
    [
      rundownForExport,
      state.loadingStories,
      dateLabelFull,
      summaryLine,
      editorWords,
      formatters,
    ],
  );

  const orderedTicked = choice.offered.filter(({ id }) => tickedSet.has(id));
  const approvedTextOnly =
    tickedSet.has("prompter_text") && state.rundown?.approvalRequired === true;

  const rundownPages = useMemo(() => {
    if (
      !tickedSet.has("rundown_pdf") ||
      rundownForExport === null ||
      state.layoutRundownPages === null
    )
      return null;
    return state.layoutRundownPages(rundownForExport, {
      paper: state.paper,
      dateLabel: dateLabelFull,
      summaryLine,
      columnIds: what.selectedColumns,
      formatPageNumber: formatters.formatPosition,
    });
  }, [
    tickedSet,
    rundownForExport,
    state.layoutRundownPages,
    state.paper,
    dateLabelFull,
    summaryLine,
    what.selectedColumns,
    formatters,
  ]);

  const storyPages = useMemo<readonly StoryPageRef[] | null>(() => {
    const showStories =
      tickedSet.has("rundown_scripts") ||
      (!tickedSet.has("rundown_pdf") && tickedSet.has("variety_two_column"));
    if (!showStories || rundownForExport === null || state.loadingStories)
      return null;
    const list: StoryPageRef[] = [];
    for (let r = 0; r < rundownForExport.rows.length; r += 1) {
      const row = rundownForExport.rows[r]!;
      if (row.kind !== "story" || row.story === null) continue;
      for (const page of row.story.pages.pages) {
        list.push({
          key: `${r}:${page.index}`,
          pagination: row.story.pages,
          pageIndex: page.index,
          label: page.label,
        });
      }
    }
    return list;
  }, [tickedSet, rundownForExport, state.loadingStories]);

  const toggleType = (id: RundownFileTypeId, on: boolean): void => {
    setProblem(null);
    choice.toggle(id, on);
  };

  const count = orderedTicked.length;
  const heading = rundownSendWords.exportTitle(count);

  const runExport = async (): Promise<void> => {
    if (rundownForExport === null || state.rundown === null || count === 0)
      return;
    const { signal } = left.current;
    setBusy(true);
    setProblem(null);

    const { airAt, targetMs } = state.rundown.rundown;
    const work: RundownFileWork = {
      rundown: rundownForExport,
      paper: state.paper,
      dateLabel: dateLabelFull,
      summaryLine,
      columnIds: what.selectedColumns,
      airAt: airAt === null ? null : formatters.formatTime(airAt),
      target: targetMs === null ? null : formatters.formatDuration(targetMs),
      projectTitle: state.projectTitle,
      airDateFileLabel,
      now,
    };

    const written: { readonly file: WrittenFile; readonly mime: string }[] = [];
    try {
      await waitNextFrame(frame, signal);
      const approved = approvedTextOnly
        ? await prompter(docId)
            .then((handle) => settledApprovedBlocks(handle, schedule))
            .catch(() => null)
        : null;
      signal.throwIfAborted();
      if (approvedTextOnly && approved === null) {
        setProblem(approvalWords.textNeedsConnection);
        setBusy(false);
        return;
      }
      for (const type of orderedTicked) {
        const file = await writeRundownFile(
          type.id,
          type.id === "prompter_text" && approved !== null
            ? {
                ...work,
                rundown: withApprovedText(
                  rundownForExport,
                  filteredRows,
                  approved,
                ),
              }
            : work,
        );
        signal.throwIfAborted();
        written.push({ file, mime: type.mime });
      }
    } catch {
      if (signal.aborted) return;
      setProblem(rundownSendWords.exportFailed(state.displayTitle));
      setBusy(false);
      return;
    }

    for (const entry of written) {
      save(entry.file.bytes, entry.file.name, entry.mime);
    }

    const holdsStories = orderedTicked.some((type) =>
      STORY_HOLDING_FILE_TYPES.has(type.id),
    );
    if (holdsStories) {
      for (const storyId of includedStoryIds(
        filteredRows,
        state.stories,
        state.missingDocIds,
      )) {
        void history.save(storyId, "export");
      }
    }

    messages.push({
      id: "exported",
      text: rundownSendWords.exported(state.displayTitle),
      actions: [],
      lifetime: "brief",
      ownWork: false,
    });
    state.back();
  };

  const unapproved = approvedTextOnly ? unapprovedCount(filteredRows) : 0;
  const checksRow = state.loadingStories
    ? null
    : buildRundownChecksRow(
        missingRows,
        [
          outsideFont,
          unapproved === 0 ? null : approvalWords.leftOutOfText(unapproved),
        ],
        rundownSendWords,
      );

  const rows: SendRow[] = [
    ...(checksRow === null ? [] : [checksRow]),
    {
      id: "what",
      content: (
        <RundownWhatContent
          state={what}
          allColumns={state.allColumns}
          maxRowNumber={maxRowNumber}
        />
      ),
    },
    {
      id: "as",
      content: <RundownTypeContent choice={choice} onToggle={toggleType} />,
    },
  ];

  const canRun =
    state.ready &&
    !state.loadingStories &&
    rundownForExport !== null &&
    !rangeInvalid &&
    count > 0;

  return (
    <SendFrame
      title={heading}
      aside={null}
      rows={rows}
      pages={
        <RundownPreviewTiles
          rundownPages={rundownPages}
          storyPages={storyPages}
        />
      }
      action={{
        label: heading,
        busyLabel: count > 0 ? rundownSendWords.exporting(count) : heading,
        busy,
        progress: null,
        cancel: null,
        disabledReason: count === 0 ? rundownSendWords.needsFileType : null,
        problem,
        run: canRun ? () => void runExport() : null,
      }}
    />
  );
}
