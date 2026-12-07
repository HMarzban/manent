// The sign-out guard dialog: asks before signing out when changes are waiting, and offers sequential Export a copy.
import {
  Button,
  ConsequenceDialog,
  TimingProvider,
  useSubscribable,
  useWords,
} from "@manent/ui";
import {
  CheckIcon,
  DownloadIcon,
  LoaderCircleIcon,
  TriangleExclamationPointIcon,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";
import type { Root } from "react-dom/client";
import { focusHeading } from "../focus.ts";
import { useEnvironment, useServices } from "../services/context.tsx";
import {
  closeSignOutPrompt,
  primarySignOutHost,
  registerSignOutHost,
  signOutPrompt,
} from "./sign-out-store.ts";
import type { SignOutPrompt } from "./sign-out-store.ts";

type ExportStatus =
  | { readonly kind: "idle" }
  | { readonly kind: "exporting"; readonly count: number }
  | { readonly kind: "done"; readonly text: string }
  | { readonly kind: "refused"; readonly text: string };

const IDLE: ExportStatus = Object.freeze({ kind: "idle" });
const WAITING_PREVIEW_LIMIT = 4;

function SignOutGuardDialog(props: { active: SignOutPrompt }): ReactNode {
  const { active } = props;
  const accountWords = useWords("account");
  const [status, setStatus] = useState<ExportStatus>(IDLE);
  const { scripts } = active;
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    setStatus(IDLE);
  }, [active]);

  const busy = status.kind === "exporting";

  const exportAll = async (): Promise<void> => {
    if (busy || scripts.length === 0) return;
    setStatus({ kind: "exporting", count: scripts.length });
    const { exportWaitingScripts } = await import("./export-waiting.ts");
    const outcome = await exportWaitingScripts(
      active.services,
      scripts,
      active.now,
    );
    if (!mountedRef.current) return;
    if (outcome.ok) {
      setStatus({
        kind: "done",
        text: accountWords.exportedScripts(outcome.titles),
      });
    } else {
      setStatus({
        kind: "refused",
        text: accountWords.exportFailed(outcome.failedTitle),
      });
    }
  };

  const shownScripts = scripts.slice(0, WAITING_PREVIEW_LIMIT);
  const remainingCount = scripts.length - shownScripts.length;

  return (
    <ConsequenceDialog
      open
      title={accountWords.signOutWaitingTitle(active.totalWaiting)}
      body={accountWords.signOutWaitingBody(active.totalWaiting)}
      action={accountWords.signOut}
      busyLabel={null}
      refusal={null}
      destructive={false}
      actionTour="workspace:sign_out"
      onAction={() => {
        if (!busy) active.onConfirm();
      }}
      onCancel={active.onCancel}
    >
      {scripts.length === 0 ? null : (
        <div className="flex flex-col items-start gap-2 rounded-surface border border-line bg-subtle p-3">
          <ul className="flex w-full flex-col gap-0.5 text-meta text-fg-muted">
            {shownScripts.map((script) => (
              <li key={script.docId} className="truncate text-fg">
                {script.title}
              </li>
            ))}
            {remainingCount > 0 ? (
              <li className="tabular-nums">
                {accountWords.waitingMore(remainingCount)}
              </li>
            ) : null}
          </ul>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={() => void exportAll()}
          >
            {busy ? (
              <LoaderCircleIcon
                aria-hidden="true"
                className="size-icon animate-spin"
              />
            ) : (
              <DownloadIcon aria-hidden="true" className="size-icon" />
            )}
            <span>{accountWords.exportCopy}</span>
          </Button>
          {status.kind === "exporting" ? (
            <p role="status" className="text-ui text-fg-muted">
              {accountWords.exportingFiles(status.count)}
            </p>
          ) : null}
          {status.kind === "done" ? (
            <p
              role="status"
              className="flex items-start gap-1.5 text-ui text-fg-muted"
            >
              <CheckIcon
                aria-hidden="true"
                className="mt-0.5 size-icon shrink-0 text-ok"
              />
              <span>{status.text}</span>
            </p>
          ) : null}
          {status.kind === "refused" ? (
            <p
              role="alert"
              className="flex items-start gap-1.5 text-ui text-fg"
            >
              <TriangleExclamationPointIcon
                aria-hidden="true"
                className="mt-0.5 size-icon shrink-0 text-attention"
              />
              <span>{status.text}</span>
            </p>
          ) : null}
        </div>
      )}
    </ConsequenceDialog>
  );
}

function useRestoreDialogOpener(isOpen: boolean, fallback: () => void): void {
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
    fallback();
  }, [isOpen, fallback]);
}

/** Renders the sign-out guard dialog when active for the current person; only the first mounted host draws it. */
export function SignOutDialogHost(): ReactNode {
  const services = useServices();
  const { dom } = useEnvironment();
  const hostToken = useRef<symbol | null>(null);
  hostToken.current ??= Symbol("sign-out-host");
  const primary = useSubscribable(primarySignOutHost);
  const active = useSubscribable(signOutPrompt);
  const isPrimary = primary === hostToken.current;
  const isOpen = isPrimary && active !== null && active.services === services;
  useRestoreDialogOpener(isOpen, dom.restoreFocus);
  useEffect(() => registerSignOutHost(hostToken.current!), []);
  useEffect(() => {
    const current = signOutPrompt.get();
    if (current !== null && current.services !== services) closeSignOutPrompt();
  }, [services]);
  if (!isOpen) return null;
  return <SignOutGuardDialog active={active} />;
}

let fallbackRoot: Root | null = null;
let fallbackContainer: HTMLElement | null = null;

function unmountFallbackHost(): void {
  fallbackRoot?.unmount();
  fallbackRoot = null;
  fallbackContainer?.remove();
  fallbackContainer = null;
}

const fallbackFocusHeading = (): void => {
  focusHeading(document);
};

function FallbackHost(props: { now: () => number }): ReactNode {
  const active = useSubscribable(signOutPrompt);
  useRestoreDialogOpener(active !== null, fallbackFocusHeading);
  const timing = useMemo(
    () => ({
      now: props.now,
      schedule: (fn: () => void, delayMs: number) => {
        const id = globalThis.setTimeout(fn, delayMs);
        return () => globalThis.clearTimeout(id);
      },
    }),
    [props.now],
  );
  useEffect(() => {
    if (active === null) queueMicrotask(unmountFallbackHost);
  }, [active]);
  if (active === null) return null;
  return (
    <TimingProvider timing={timing}>
      <SignOutGuardDialog active={active} />
    </TimingProvider>
  );
}

/** Mounts a temporary host when sign-out is invoked from a screen that renders neither PersonMenu nor AccountPane. */
export function ensureFallbackSignOutHost(now: () => number): void {
  if (typeof document === "undefined" || fallbackRoot !== null) return;
  const container = document.createElement("div");
  document.body.append(container);
  fallbackContainer = container;
  fallbackRoot = createRoot(container);
  fallbackRoot.render(<FallbackHost now={now} />);
}
