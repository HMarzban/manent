// Locale-aware default workspace resolver and calm inline Demo Studio switch banner for the Library.
import type { WorkspaceRef } from "@manent/sync-protocol";
import { Button, useCommandState, useI18n, useWords } from "@manent/ui";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { GlobeIcon, XIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { Api } from "../../api.ts";
import {
  demoWorkspaceIdForLocale,
  demoWorkspaceMetaForLocale,
  localeForDemoWorkspace,
} from "../../demo/demo-bridge.ts";

/**
 * Resolves the default workspace id when the Library URL carries no `?w=`: prefers the active locale's demo studio
 * when present, else the first non-locale workspace (English default), else the first known workspace or `userId`.
 */
export function defaultWorkspaceForLocale(
  known: readonly WorkspaceRef[] | null,
  locale: string,
  userId: string,
): string {
  if (known === null || known.length === 0) return userId;
  const expectedLocaleWs = demoWorkspaceIdForLocale(locale);
  if (expectedLocaleWs !== null) {
    const matched = known.find((ws) => ws.id === expectedLocaleWs);
    if (matched !== undefined) return matched.id;
  }
  const nonLocale = known.find((ws) => localeForDemoWorkspace(ws.id) === null);
  return nonLocale?.id ?? known[0]?.id ?? userId;
}

interface StudioOffer {
  readonly targetId: string;
  readonly studioName: string;
  readonly needsSeed: boolean;
}

function resolveStudioOffer(
  locale: string,
  userId: string,
  workspaceId: string,
  workspaces: readonly WorkspaceRef[],
): StudioOffer | null {
  const expectedLocaleWs = demoWorkspaceIdForLocale(locale);
  if (expectedLocaleWs !== null) {
    if (workspaceId === expectedLocaleWs) return null;
    const existing = workspaces.find((ws) => ws.id === expectedLocaleWs);
    const meta = demoWorkspaceMetaForLocale(locale);
    const isMember =
      existing !== undefined ||
      (meta?.memberUserIds.some((id) => id === userId) ?? false);
    if (!isMember) return null;
    return {
      targetId: expectedLocaleWs,
      studioName: existing?.name ?? meta?.name ?? expectedLocaleWs,
      needsSeed: existing === undefined,
    };
  }
  const shownWsLocale = localeForDemoWorkspace(workspaceId);
  if (shownWsLocale === null) return null;
  const englishWs = workspaces.find(
    (ws) => localeForDemoWorkspace(ws.id) === null,
  );
  if (englishWs === undefined) return null;
  return {
    targetId: englishWs.id,
    studioName: englishWs.name,
    needsSeed: false,
  };
}

/**
 * Calm inline notice shown in demo mode when the user switched interface language (e.g. via Preferences -> Language)
 * while viewing a workspace from another language, offering a 1-click jump without discarding open work.
 */
export function LocaleStudioBanner(props: {
  api: Api;
  userId: string;
  workspaceId: string | null;
  workspaces: readonly WorkspaceRef[] | null;
}): ReactNode {
  const { api, userId, workspaceId, workspaces } = props;
  const { locale } = useI18n();
  const demo = useCommandState("demo.tour").visible;
  const libraryWords = useWords("library");
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [dismissedKey, setDismissedKey] = useState<string | null>(null);
  const [opening, setOpening] = useState(false);
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  if (!demo || workspaceId === null || workspaces === null) return null;
  const bannerKey = `${locale}:${workspaceId}`;
  if (dismissedKey === bannerKey) return null;
  const offer = resolveStudioOffer(locale, userId, workspaceId, workspaces);
  if (offer === null) return null;

  const handleOpen = async (): Promise<void> => {
    if (opening) return;
    if (!offer.needsSeed) {
      await navigate({ href: `/?w=${encodeURIComponent(offer.targetId)}` });
      return;
    }
    if (api.ensureDemoLocaleSeed === undefined) return;
    setOpening(true);
    let targetId: string | null = null;
    try {
      const res = await api.ensureDemoLocaleSeed(locale);
      if (res.ok && res.workspaceId !== null) {
        await queryClient.refetchQueries({ queryKey: ["me", userId] });
        targetId = res.workspaceId;
      }
    } catch {
      // stay on the current workspace when seeding cannot complete
    } finally {
      if (mountedRef.current) setOpening(false);
    }
    if (targetId !== null && mountedRef.current) {
      await navigate({ href: `/?w=${encodeURIComponent(targetId)}` });
    }
  };

  return (
    <div
      role="status"
      data-locale-studio-banner=""
      className="flex flex-wrap items-center justify-between gap-2.5 rounded-surface border border-line bg-raised px-3.5 py-2.5 text-meta text-fg"
    >
      <span className="flex min-w-0 items-center gap-2">
        <GlobeIcon
          aria-hidden="true"
          className="size-icon shrink-0 text-fg-accent"
        />
        <span className="truncate">
          {opening
            ? libraryWords.preparingStudio(offer.studioName)
            : libraryWords.localeStudioBanner(offer.studioName)}
        </span>
      </span>
      <div className="flex shrink-0 items-center gap-1.5">
        <Button
          type="button"
          variant="outline"
          size="xs"
          disabled={opening}
          onClick={() => void handleOpen()}
        >
          {libraryWords.openStudio(offer.studioName)}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={libraryWords.dismissNotice}
          className="size-7 text-fg-muted hover:text-fg"
          onClick={() => setDismissedKey(bannerKey)}
        >
          <XIcon aria-hidden="true" className="size-icon" />
        </Button>
      </div>
    </div>
  );
}
