// The rundown screen in the document frame: title bar, timing state bar, grid and surface states, side panel, status bar and Columns menu.
import type { RundownColumnId } from "@manent/schema";
import type { DocKind } from "@manent/sync-protocol";
import {
  EditableGrid,
  SurfaceState,
  useI18n,
  useSubscribable,
  useWords,
} from "@manent/ui";
import type {
  EditableGridHandle,
  GridCommitResult,
  SurfaceStateValue,
} from "@manent/ui";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { CSSProperties, ReactNode } from "react";
import { useBeside } from "../beside/open-beside.ts";
import { personTitleName } from "../demo/demo-bridge.ts";
import { focusHeading } from "../focus.ts";
import { DocumentStateBar } from "../screens/document/document-state-bar.tsx";
import { SidePanel } from "../screens/document/side-panel.tsx";
import { StatusBar } from "../screens/document/status-bar.tsx";
import { STATUS_READOUTS } from "../screens/document/status-readouts.ts";
import { useDocumentTitle } from "../screens/document/title-bar.tsx";
import { useScreenAnnounce } from "../screens/document/use-screen-announce.ts";
import { useEnvironment, useServices } from "../services/context.tsx";
import type { DocumentServices } from "../services/ports.ts";
import { ShareDialog } from "../sharing/share-dialog.tsx";
import { usePageTitle } from "../shell/use-page-title.ts";
import { selectors as paletteSelectors } from "../state/palette.store.ts";
import { useLiveDuration } from "./beside.ts";
import {
  RundownColumnsMenu,
  columnMenuLabel,
  useRundownColumns,
} from "./columns.tsx";
import {
  columnsForRundown,
  formatAirDate,
  parseDurationMs,
  titleColumnOf,
} from "./dur-format.ts";
import { useCellPresence } from "./presence.ts";
import {
  PreviousValuePopover,
  useCornerMark,
  usePreviousValue,
} from "./previous-value.tsx";
import { PrompterControlBar } from "./prompter-control-bar.tsx";
import { useRundownRows } from "./rows.tsx";
import { buildGridColumns, buildGridRows } from "./rundown-cells.tsx";
import { RundownFooterBar } from "./rundown-footer-bar.tsx";
import { useRundownSession } from "./rundown-session.ts";
import {
  RundownEmpty,
  RundownLoading,
  RundownNoAccess,
  RundownProblem,
  useEffectiveStatus,
} from "./rundown-states.tsx";
import { RundownTitleBar } from "./rundown-title-bar.tsx";

const PAGE_AREA: CSSProperties = Object.freeze({ gridArea: "page" });
const OVERLAY_BREAKPOINT_PX = 1024;

function subscribeToResize(listener: () => void): () => void {
  window.addEventListener("resize", listener);
  return () => window.removeEventListener("resize", listener);
}

/** True on narrow windows where a docked side panel would crush the rundown grid. */
function useSidePanelOverPage(): boolean {
  const widthPx = useSyncExternalStore(
    subscribeToResize,
    () => window.innerWidth,
    () => OVERLAY_BREAKPOINT_PX,
  );
  return widthPx < OVERLAY_BREAKPOINT_PX;
}

export interface RundownScreenProps {
  readonly docId: string;
  readonly kind?: DocKind;
  readonly doc?: DocumentServices;
}

export function RundownScreen(props: RundownScreenProps): ReactNode {
  const { docId } = props;
  const services = useServices();
  const { dom, now } = useEnvironment();
  const fallbackDoc = useMemo(
    () => (props.doc === undefined ? services.documents.open(docId) : null),
    [props.doc, services.documents, docId],
  );
  useEffect(() => {
    if (fallbackDoc === null) return;
    return () => services.documents.close(docId);
  }, [fallbackDoc, services.documents, docId]);
  const baseDoc = props.doc ?? fallbackDoc!;

  const liveDuration = useLiveDuration(docId);
  const cellPresence = useCellPresence(docId);
  const cornerMark = useCornerMark(docId);
  const session = useRundownSession(docId, baseDoc, liveDuration);
  const { view, online } = session;

  const statusSource = useEffectiveStatus(baseDoc.status, view.access);
  const status = useSubscribable(statusSource);
  const effectiveDoc = useMemo(
    () => ({ ...baseDoc, status: statusSource }),
    [baseDoc, statusSource],
  );

  const projectKindSource = useMemo(
    () => services.library.documentKind(docId),
    [services.library, docId],
  );
  const projectKind = useSubscribable(projectKindSource);
  const storedColumns = view.rundown?.columns ?? [];
  const allColumns = useMemo(
    () => columnsForRundown(projectKind, storedColumns),
    [projectKind, storedColumns],
  );
  const titleColumn = titleColumnOf(projectKind, storedColumns);
  const columnsState = useRundownColumns(docId, allColumns);

  const { formatters } = useI18n();
  const rundownWords = useWords("rundown");
  const libraryWords = useWords("library");
  const fallbackTitle = useDocumentTitle(docId);
  const rawDate = view.rundown?.rundown.airDate || fallbackTitle;
  const formattedDate =
    rawDate === "" ? "" : formatAirDate(rawDate, now(), formatters);
  const dateLabel = formattedDate !== "" ? formattedDate : fallbackTitle;
  const displayTitle =
    view.projectTitle !== null && dateLabel !== ""
      ? rundownWords.titleBar(view.projectTitle, dateLabel)
      : dateLabel;

  usePageTitle(
    displayTitle,
    personTitleName(services.userId, services.personName),
  );

  useEffect(() => {
    if (!paletteSelectors.isOpen()) focusHeading(document);
  }, [docId]);
  useScreenAnnounce(
    docId,
    dom,
    displayTitle,
    !view.ready ||
      view.projectTitle === null ||
      displayTitle === "" ||
      displayTitle === libraryWords.untitledScript,
  );

  const [loadingSince] = useState(() => now());

  const surfaceState: SurfaceStateValue = useMemo(() => {
    if (status.server === "access_removed" || status.server === "deleted")
      return { kind: "no_access" };
    if (!view.ready) return { kind: "loading", sinceMs: loadingSince };
    if (view.rundown === null)
      return { kind: "problem", reason: "unavailable" };
    if (view.rundown.rows.length === 0) return { kind: "empty" };
    if (!online) return { kind: "offline" };
    return { kind: "ready" };
  }, [status.server, view.ready, view.rundown, loadingSince, online]);

  const gridColumns = useMemo(
    () =>
      buildGridColumns({
        columnIds: allColumns,
        prefs: columnsState.prefs,
        people: view.people,
        words: rundownWords,
      }),
    [allColumns, columnsState.prefs, view.people, rundownWords],
  );

  const gridRef = useRef<EditableGridHandle | null>(null);
  const gridContainerRef = useRef<HTMLDivElement | null>(null);
  const previousValue = usePreviousValue({ docId, session, titleColumn });
  const rowsBinding = useRundownRows({
    docId,
    session,
    columnIds: allColumns,
    titleColumn,
    gridRef,
    gridContainerRef,
  });

  const onOpenBeside = (rowId: string): void => {
    session.setSelection([rowId]);
    services.commands.run("rundown.openBeside", "control");
  };

  const readOnly = view.access !== "edit";
  const beside = useBeside();
  const besideDocId = beside?.docId ?? null;
  const gridRows = useMemo(() => {
    if (view.rundown === null || view.clock === null) return [];
    return buildGridRows({
      docId,
      rundown: view.rundown,
      clock: view.clock,
      columnIds: allColumns,
      titleColumn,
      online,
      readOnly,
      besideDocId,
      onDevice: view.onDevice,
      liveDuration,
      cellPresence,
      cornerMark,
      activeCell: view.activeCell,
      tourCell: previousValue.tourCell,
      onBeforeMenuOpen: rowsBinding.onBeforeMenuOpen,
      onOpenBeside,
      onOpenPrevious: previousValue.openFor,
      words: rundownWords,
      formatters,
    });
  }, [
    docId,
    view.rundown,
    view.clock,
    view.activeCell,
    allColumns,
    titleColumn,
    online,
    readOnly,
    besideDocId,
    view.onDevice,
    liveDuration,
    cellPresence,
    cornerMark,
    previousValue.tourCell,
    previousValue.openFor,
    rowsBinding.onBeforeMenuOpen,
    rundownWords,
    formatters,
  ]);

  const onReadOnlyKey = (): void => {
    if (view.access !== "view_only") return;
    services.messages.push({
      id: `rundown.readonly.${now()}`,
      text: rundownWords.needsEditRundowns,
      lifetime: "brief",
      ownWork: false,
      actions: [],
    });
  };

  const onCommitCell = (
    rowId: string,
    columnId: string,
    raw: string,
  ): GridCommitResult => {
    if (readOnly || view.rundown === null || view.clock === null) return;
    const row = view.rundown.rows.find((candidate) => candidate.id === rowId);
    if (row === undefined) return;
    const targetCol: RundownColumnId =
      row.kind === "header"
        ? titleColumn
        : (allColumns.find((col) => col === columnId) ?? titleColumn);
    const timing = view.clock.rows.find((entry) => entry.id === rowId);
    const colLabel = columnMenuLabel(targetCol, rundownWords);

    if (targetCol === "dur") {
      const trimmed = raw.trim();
      if (trimmed === "") {
        session.writeCell(rowId, "dur", null, colLabel, timing?.number ?? null);
        return { ok: true };
      }
      const parsed = parseDurationMs(trimmed);
      if (parsed === null) {
        return { ok: false, message: rundownWords.invalidDuration(trimmed) };
      }
      session.writeCell(rowId, "dur", parsed, colLabel, timing?.number ?? null);
      return { ok: true };
    }

    session.writeCell(rowId, targetCol, raw, colLabel, timing?.number ?? null);
    return { ok: true };
  };

  const gridElement = (
    <EditableGrid
      ref={gridRef}
      label={rundownWords.gridLabel(dateLabel)}
      columns={gridColumns}
      rows={gridRows}
      activeCell={view.activeCell}
      onActiveCellChange={session.setActiveCell}
      selectedRowIds={view.selectedRowIds}
      onSelectionChange={session.setSelection}
      onEditingChange={session.setEditingCell}
      onCommitCell={onCommitCell}
      onMoveRow={rowsBinding.onMoveRow}
      onMoveRows={rowsBinding.onMoveRows}
      onColumnResize={(columnId, widthPx) => {
        const matched = allColumns.find((col) => col === columnId);
        if (matched !== undefined) columnsState.resizeColumn(matched, widthPx);
      }}
      onReadOnlyKey={onReadOnlyKey}
      headerPlaceholder={rundownWords.headerPlaceholder}
      announcements={{
        movedAfter: rundownWords.movedAfter,
        movedToTop: rundownWords.movedToTop,
      }}
      readOnly={readOnly}
      className="h-full"
    />
  );

  const sideOverPage = useSidePanelOverPage();

  return (
    <>
      <RundownTitleBar docId={docId} doc={effectiveDoc} title={displayTitle} />
      <DocumentStateBar docId={docId} facts={effectiveDoc.stateFacts} />
      <div
        ref={gridContainerRef}
        data-rundown-page=""
        className="z-10 flex min-h-0 flex-col overflow-hidden bg-chrome"
        style={PAGE_AREA}
      >
        <PrompterControlBar docId={docId} />
        <div className="min-h-0 flex-1 overflow-hidden">
          <SurfaceState
            surface="rundown_grid"
            state={surfaceState}
            render={{
              ready: () => gridElement,
              offline: () => gridElement,
              empty: () => <RundownEmpty canEdit={!readOnly} />,
              loading: () => <RundownLoading />,
              read_only: () => gridElement,
              no_access: () => (
                <RundownNoAccess
                  title={displayTitle}
                  notSent={status.notSent}
                />
              ),
              problem: (_state, reload) => <RundownProblem onReload={reload} />,
            }}
          />
        </div>
        <RundownFooterBar
          approvalRequired={view.rundown?.approvalRequired === true}
          readOnly={readOnly}
          hasRows={view.rundown !== null && view.rundown.rows.length > 0}
          clock={view.clock}
          rows={view.rundown?.rows ?? []}
        />
      </div>
      <SidePanel docId={docId} overlay={sideOverPage} />
      <StatusBar
        readouts={STATUS_READOUTS.flatMap(({ id, kinds, Readout }) =>
          kinds.includes("rundown") ? [<Readout key={id} docId={docId} />] : [],
        )}
      />
      <RundownColumnsMenu
        columns={allColumns}
        hidden={columnsState.prefs.hidden}
        hasCustomPrefs={
          columnsState.prefs.hidden.length > 0 ||
          Object.keys(columnsState.prefs.widthsPx).length > 0
        }
        onToggle={columnsState.toggleColumn}
        onReset={columnsState.resetColumns}
      />
      <PreviousValuePopover
        docId={docId}
        state={previousValue}
        canEdit={!readOnly}
        gridContainerRef={gridContainerRef}
      />
      <ShareDialog docId={docId} doc={effectiveDoc} />
    </>
  );
}
