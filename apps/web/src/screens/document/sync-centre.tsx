// The Sync centre: what is saved where, what waits by scene, what is to review and the receipts. It holds no state.
import {
  CommandButton,
  PopoverTitle,
  cn,
  statusText,
  useI18n,
  useSubscribable,
  useWords,
} from "@manent/ui";
import type { StatusFacts, UiWordTables } from "@manent/ui";
import {
  CloudCheckIcon,
  DownloadIcon,
  LogInIcon,
  MonitorDotIcon,
  SaveOffIcon,
  TriangleExclamationPointIcon,
} from "lucide-react";
import { useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import { useServices } from "../../services/context.tsx";
import type { DocumentServices } from "../../services/ports.ts";
import { personalDeskHeld } from "../../session.ts";
import { CommandAction } from "./status-bar.tsx";
import { isStatusSettled } from "./status-writer.ts";

/** The line under a status the person may not understand; null for every other status. */
function explanation(
  facts: StatusFacts,
  syncCentreWords: UiWordTables["syncCentre"],
): string | null {
  // Each explanation promises a saved device copy.
  if (facts.device !== "ok") return null;
  if (facts.neverSynced || facts.network === "offline") return null;
  if (facts.access === "view" || facts.access === "too_old") return null;
  switch (facts.server) {
    case "server_old":
      return syncCentreWords.serverOld;
    case "unreachable":
      return syncCentreWords.unreachable;
    case "app_old":
      return syncCentreWords.appOld;
    case "synced":
    case "syncing":
    case "sign_in":
    case "access_removed":
    case "deleted":
      return null;
  }
}

/** One part of the Sync centre, a hairline above every part but the first. */
function Part(props: { className?: string; children: ReactNode }): ReactNode {
  return (
    <div
      className={cn(
        "flex shrink-0 flex-col items-start gap-2 border-t border-line px-4 py-3 first:border-t-0",
        props.className,
      )}
    >
      {props.children}
    </div>
  );
}

/** In the design's order: the heading and its explanation, the alert, signing in, to review, what waits, the receipts. */
export function SyncCentre(props: { doc: DocumentServices }): ReactNode {
  const { doc } = props;
  const { messages, userId } = useServices();
  const recovery = useWords("preferences").personalRecovery;
  const statusWords = useWords("status");
  const syncCentreWords = useWords("syncCentre");
  const { formatters } = useI18n();
  const facts = useSubscribable(doc.status);
  const waiting = useSubscribable(doc.waitingByScene);
  const receipts = useSyncExternalStore(messages.subscribe, messages.receipts);
  const words = statusText(facts, statusWords, formatters);
  const line =
    facts.device === "saving"
      ? words.device
      : explanation(facts, syncCentreWords);
  const settled = isStatusSettled(facts) && waiting.length === 0;
  const signInExpired =
    !facts.neverSynced &&
    facts.network === "online" &&
    facts.server === "sign_in";
  return (
    <>
      <Part className="gap-1">
        <PopoverTitle className="text-title font-semibold">
          {syncCentreWords.title}
        </PopoverTitle>
        {line === null ? null : <p className="text-fg-muted">{line}</p>}
      </Part>
      {words.tone === "alert" ? (
        <Part>
          <div className="flex items-start gap-2">
            <SaveOffIcon
              aria-hidden="true"
              className="mt-0.5 size-icon shrink-0 text-danger"
            />
            <p role="alert" className="font-medium text-danger">
              {words.device ?? words.server}
            </p>
          </div>
          <CommandAction
            commandId="doc.export"
            label={syncCentreWords.exportCopy}
            icon={DownloadIcon}
          />
        </Part>
      ) : null}
      {facts.shell === "web" && userId === "you" && personalDeskHeld() ? (
        <Part>
          <p>{recovery}</p>
        </Part>
      ) : facts.neverSynced ? (
        <Part>
          <div className="flex items-start gap-2">
            <MonitorDotIcon
              aria-hidden="true"
              className="mt-0.5 size-icon shrink-0 text-fg-muted"
            />
            <p>{syncCentreWords.neverSynced(facts.shell === "desktop")}</p>
          </div>
          <CommandButton id="app.signInToSync" variant="outline" size="sm" />
        </Part>
      ) : signInExpired ? (
        <Part>
          <div className="flex items-start gap-2">
            <LogInIcon
              aria-hidden="true"
              className="mt-0.5 size-icon shrink-0 text-attention"
            />
            <p>{syncCentreWords.signInExpired}</p>
          </div>
          <CommandButton id="app.signInToSync" variant="outline" size="sm" />
        </Part>
      ) : null}
      {facts.toReview === 0 ? null : (
        <Part className="flex-row flex-wrap items-center justify-between">
          <div className="flex items-center gap-2">
            <TriangleExclamationPointIcon
              aria-hidden="true"
              className="size-icon shrink-0 text-attention"
            />
            <p className="text-attention">
              {syncCentreWords.toReview(facts.toReview)}
            </p>
          </div>
          <CommandAction
            commandId="history.review"
            label={syncCentreWords.review}
          />
        </Part>
      )}
      {settled ? (
        <Part>
          <div className="flex items-center gap-2">
            <CloudCheckIcon
              aria-hidden="true"
              className="size-icon shrink-0 text-ok"
            />
            <p className="text-fg-muted">{syncCentreWords.empty}</p>
          </div>
        </Part>
      ) : waiting.length === 0 ? null : (
        <Part>
          <ul className="flex flex-col gap-1 text-meta tabular-nums">
            {waiting.map((row) => (
              <li key={row.scene}>
                {syncCentreWords.waitingInScene(row.scene, row.count)}
              </li>
            ))}
          </ul>
        </Part>
      )}
      {receipts.length === 0 ? null : (
        <Part>
          <ul className="flex flex-col gap-2">
            {receipts.toReversed().map((receipt, index) => (
              <li key={`${receipt.id}-${index}`}>{receipt.text}</li>
            ))}
          </ul>
        </Part>
      )}
      {words.tone === "alert" ? null : (
        <Part className="sticky bottom-0 bg-chrome py-2">
          <CommandAction
            commandId="doc.export"
            label={syncCentreWords.exportCopy}
            icon={DownloadIcon}
          />
        </Part>
      )}
    </>
  );
}
