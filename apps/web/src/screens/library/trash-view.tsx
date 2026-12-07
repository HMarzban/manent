// Library Trash view and the shared Move to Trash consequence dialog.
import type { I18nFormatters } from "@manent/i18n";
import type { TrashListItem } from "@manent/sync-protocol";
import {
  Button,
  ConsequenceDialog,
  Skeleton,
  dayNumber,
  useCommandState,
  useI18n,
  useWords,
} from "@manent/ui";
import type { UiWordTables } from "@manent/ui";
import { useNavigate } from "@tanstack/react-router";
import {
  CircleAlertIcon,
  CloudOffIcon,
  Trash2Icon,
  TriangleAlertIcon,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { EmptyHeroCard } from "../../empty-hero-card.tsx";
import {
  executeMoveToTrash,
  restoreTrashedDocument,
} from "../../handlers/library-files.ts";
import { useEnvironment, useServices } from "../../services/context.tsx";
import {
  trashActions,
  useTrashConfirm,
  useTrashRevision,
} from "../../state/trash.store.ts";
import { LibraryViewHeader } from "./library-view-header.tsx";
import { LibraryViewSection } from "./view-section.tsx";
import type { LibraryViewProps } from "./views.ts";

export { MoveToTrashRowItem } from "./move-to-trash-item.tsx";

const DAY_MS = 86_400_000;
const WEEK_DAYS = 7;
const SKELETON_ROWS = ["w-48", "w-36", "w-56"] as const;

const ARABIC_PREFIXES = new Set(["عبد", "أبو", "أبي", "أم", "بن", "بنت", "آل"]);

const firstNameOf = (name: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2 && ARABIC_PREFIXES.has(parts[0]!)) {
    return `${parts[0]} ${parts[1]}`;
  }
  return parts[0] ?? name;
};

function formatMovedWhen(
  at: number,
  now: number,
  formatters: I18nFormatters,
): string {
  const daysAgo = dayNumber(now) - dayNumber(at);
  return daysAgo >= 0 && daysAgo < WEEK_DAYS
    ? formatters.formatDayTime(at, now)
    : formatters.formatDate(at);
}

function formatDaysLeft(
  purgeAfterAt: number,
  now: number,
  filesWords: UiWordTables["libraryFiles"],
): string {
  const remainingMs = purgeAfterAt - now;
  const underOneDay = remainingMs < DAY_MS;
  const days = Math.max(1, Math.ceil(remainingMs / DAY_MS));
  return filesWords.daysLeft(days, underOneDay);
}

function TrashSkeleton(): ReactNode {
  return (
    <div aria-busy="true" className="mn-table flex flex-col">
      <div aria-hidden="true" className="flex flex-col">
        {SKELETON_ROWS.map((width, index) => (
          <div
            key={index}
            className="flex min-h-row items-center gap-3 border-t border-line px-3 py-2 first:border-t-0"
          >
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <Skeleton className={`h-3.5 max-w-full ${width}`} />
              <Skeleton className="h-3 w-40" />
            </div>
            <Skeleton className="h-3 w-20 shrink-0" />
            <Skeleton className="h-control-sm w-16 shrink-0" />
          </div>
        ))}
      </div>
    </div>
  );
}

function TrashRow(props: {
  readonly item: TrashListItem;
  readonly now: number;
  readonly restoring: boolean;
  readonly refusal: string | null;
  readonly onRestore: (item: TrashListItem) => void;
}): ReactNode {
  const { item, now, restoring, refusal, onRestore } = props;
  const { formatters } = useI18n();
  const filesWords = useWords("libraryFiles");
  const movedBy = filesWords.movedBy(
    firstNameOf(item.deletedByName),
    formatMovedWhen(item.deletedAt, now, formatters),
  );
  const remaining = formatDaysLeft(item.purgeAfterAt, now, filesWords);

  return (
    <li className="border-t border-line first:border-t-0">
      {refusal === null ? null : (
        <p
          role="alert"
          className="flex items-start gap-2 bg-subtle px-3 py-2 text-ui text-fg"
        >
          <TriangleAlertIcon
            aria-hidden="true"
            className="mt-0.5 size-icon shrink-0 text-attention"
          />
          <span>{refusal}</span>
        </p>
      )}
      <div className="flex min-h-row items-center gap-4 px-3 py-2">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate text-ui font-medium text-fg">
            <bdi>{item.title}</bdi>
          </span>
          <span className="truncate text-meta text-fg-muted">{movedBy}</span>
        </div>
        <span className="shrink-0 text-meta text-fg-muted tabular-nums">
          {remaining}
        </span>
        <Button
          variant="outline"
          size="sm"
          disabled={restoring}
          data-tour="library.restore"
          className="shrink-0 cursor-pointer"
          onClick={() => onRestore(item)}
        >
          {filesWords.restore}
        </Button>
      </div>
    </li>
  );
}

type LoadState =
  | { readonly kind: "loading" }
  | { readonly kind: "problem" }
  | { readonly kind: "ready"; readonly items: readonly TrashListItem[] };

/** The Library's Trash view: newest-first scripts moved to Trash, days left, and Restore. */
export function TrashView(props: LibraryViewProps): ReactNode {
  const { workspaceId } = props;
  const services = useServices();
  const { now, where } = useEnvironment();
  const filesWords = useWords("libraryFiles");
  const online = useCommandState("library.restore").enabled;
  const revision = useTrashRevision();
  const [state, setState] = useState<LoadState>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [refusals, setRefusals] = useState<Readonly<Record<string, string>>>(
    {},
  );

  const cloudAvailable = where.shell !== "desktop" && online;

  useEffect(() => {
    if (!cloudAvailable || workspaceId === null) return;
    let active = true;
    setState((prev) => (prev.kind === "ready" ? prev : { kind: "loading" }));
    void services.trash.list(workspaceId).then((result) => {
      if (!active) return;
      if (!result.ok) {
        setState({ kind: "problem" });
        return;
      }
      setState({ kind: "ready", items: result.items });
    });
    return () => {
      active = false;
    };
  }, [cloudAvailable, workspaceId, services.trash, revision, attempt]);

  const handleRestore = useCallback(
    (item: TrashListItem): void => {
      setRestoringId(item.docId);
      setRefusals((prev) => {
        if (!(item.docId in prev)) return prev;
        const next = { ...prev };
        delete next[item.docId];
        return next;
      });
      void restoreTrashedDocument({
        services,
        docId: item.docId,
        title: item.title,
        reportInline: true,
      }).then((ok) => {
        setRestoringId((current) => (current === item.docId ? null : current));
        if (ok) {
          setState((prev) =>
            prev.kind === "ready"
              ? {
                  kind: "ready",
                  items: prev.items.filter(
                    (entry) => entry.docId !== item.docId,
                  ),
                }
              : prev,
          );
          return;
        }
        setRefusals((prev) => ({
          ...prev,
          [item.docId]: filesWords.restoreRefused(item.title),
        }));
      });
    },
    [services, filesWords],
  );

  if (!cloudAvailable) {
    return (
      <section
        aria-label={filesWords.trashHeading}
        className="flex min-h-0 flex-1 flex-col"
      >
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="flex min-h-full flex-col items-center justify-center p-6">
            <EmptyHeroCard
              headingAs="h2"
              icon={<CloudOffIcon aria-hidden="true" className="size-5" />}
              title={filesWords.trashHeading}
              description={filesWords.trashOffline}
            />
          </div>
        </div>
      </section>
    );
  }

  if (workspaceId === null || state.kind === "loading") {
    return (
      <LibraryViewSection heading={filesWords.trashHeading} sentence={null}>
        <TrashSkeleton />
      </LibraryViewSection>
    );
  }

  if (state.kind === "problem") {
    return (
      <section
        aria-label={filesWords.trashHeading}
        className="flex min-h-0 flex-1 flex-col"
      >
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="flex min-h-full flex-col items-center justify-center p-6">
            <EmptyHeroCard
              headingAs="h2"
              icon={<CircleAlertIcon aria-hidden="true" className="size-5" />}
              title={filesWords.trashHeading}
              description={filesWords.trashProblem}
              descriptionRole="alert"
              actions={
                <Button
                  variant="outline"
                  size="sm"
                  className="cursor-pointer"
                  onClick={() => setAttempt((count) => count + 1)}
                >
                  {filesWords.tryAgain}
                </Button>
              }
            />
          </div>
        </div>
      </section>
    );
  }

  if (state.items.length === 0) {
    return (
      <LibraryViewSection
        heading={filesWords.trashHeading}
        sentence={filesWords.trashEmpty}
      />
    );
  }

  const instant = now();
  return (
    <section
      aria-label={filesWords.trashHeading}
      className="flex min-h-0 flex-1 flex-col gap-6"
    >
      <LibraryViewHeader
        icon={<Trash2Icon aria-hidden="true" className="size-icon" />}
        title={filesWords.trashHeading}
        subtitle={filesWords.trashNote}
      />
      <ul className="mn-table flex flex-col">
        {state.items.map((item) => (
          <TrashRow
            key={item.docId}
            item={item}
            now={instant}
            restoring={restoringId === item.docId}
            refusal={refusals[item.docId] ?? null}
            onRestore={handleRestore}
          />
        ))}
      </ul>
    </section>
  );
}

/** Shared consequence dialog for Move to Trash when other people hold a role on the script. */
export function TrashConfirmDialog(): ReactNode {
  const confirm = useTrashConfirm();
  const services = useServices();
  const { dom } = useEnvironment();
  const { formatters } = useI18n();
  const filesWords = useWords("libraryFiles");
  const navigate = useNavigate();
  const isOpen = confirm !== null;
  const wasOpen = useRef(false);
  const opener = useRef<Element | null>(null);

  if (isOpen && !wasOpen.current && typeof document !== "undefined") {
    const active = document.activeElement;
    if (
      active !== null &&
      active !== document.body &&
      active.closest("[role='dialog'], [role='alertdialog']") === null
    ) {
      opener.current = active;
    }
  }

  useEffect(() => {
    if (isOpen) {
      wasOpen.current = true;
      return;
    }
    if (!wasOpen.current) return;
    wasOpen.current = false;
    const prev = opener.current;
    opener.current = null;
    if (
      prev instanceof HTMLElement &&
      prev.isConnected &&
      prev.closest("[inert]") === null
    ) {
      prev.focus({ preventScroll: true });
      if (document.activeElement === prev) return;
    }
    dom.restoreFocus();
  }, [isOpen, dom]);

  if (confirm === null) return null;
  return (
    <ConsequenceDialog
      open
      title={filesWords.moveToTrashTitle(confirm.title)}
      body={filesWords.moveToTrashBody(
        formatters.joinNames(confirm.otherNames),
      )}
      action={filesWords.moveToTrashConfirm(confirm.title)}
      destructive
      busyLabel={confirm.busy ? filesWords.moveToTrash : null}
      refusal={confirm.refusal}
      onCancel={() => trashActions.closeConfirm()}
      onAction={() =>
        void executeMoveToTrash({
          services,
          navigate: (href) => void navigate({ href }),
          docId: confirm.docId,
          title: confirm.title,
          workspaceId: confirm.workspaceId,
          navigateToLibrary: confirm.navigateToLibrary,
          fromDialog: true,
        })
      }
    />
  );
}
