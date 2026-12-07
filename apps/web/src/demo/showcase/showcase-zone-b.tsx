// Declarative Zone B priority caption renderer for the unified Demo Showcase Rail.
// Priority: pop-up recovery > server stopped > offline > takeover > feedback > heavy book > ambient > playing > idle.
import { Button, useWords } from "@manent/ui";
import type { UiWordTables } from "@manent/ui";
import { ExternalLinkIcon, XIcon } from "lucide-react";
import type { ReactNode } from "react";
import { tourActions, useTourBlockedUrl } from "../../state/tour.store.ts";
import type { ShowcaseController } from "./use-showcase.ts";

type CaptionTone = "attention" | "danger" | "takeover" | "ok";
type DotTone = "attention" | "danger" | "accent" | "default" | "none";
type ChapterCopyId = keyof UiWordTables["showcase"]["chapters"];

function clearBlocked(): void {
  tourActions.setBlockedWindow(null);
}

function CaptionRow(props: {
  readonly tone?: CaptionTone;
  readonly dot?: DotTone;
  readonly text: string;
  readonly live?: boolean;
  readonly children?: ReactNode;
}): ReactNode {
  const { tone, dot = "default", text, live = true, children } = props;
  return (
    <div className="mn-demo-caption" data-tone={tone}>
      {dot !== "none" ? (
        <span
          aria-hidden="true"
          className="mn-demo-dot"
          data-tone={dot === "default" ? undefined : dot}
        />
      ) : null}
      <span
        aria-live={live ? "polite" : undefined}
        className="mn-demo-caption-text"
        title={text}
      >
        {text}
      </span>
      {children}
    </div>
  );
}

function CaptionBtn(props: {
  readonly variant: "outline" | "ghost";
  readonly onClick: () => void;
  readonly children: ReactNode;
}): ReactNode {
  const weight =
    props.variant === "outline" ? "shrink-0 font-semibold" : "font-medium";
  return (
    <Button
      variant={props.variant}
      size="sm"
      className={`h-6 rounded-full px-2 text-micro ${weight}`}
      onClick={props.onClick}
    >
      {props.children}
    </Button>
  );
}

interface ShowcaseZoneBProps {
  readonly showcase: ShowcaseController;
  readonly serverStopped: boolean;
  readonly hasControl: boolean;
  readonly offline: boolean;
  readonly isScriptedOffline: boolean;
  readonly hasConnection: boolean;
  readonly onReconnect: () => void;
  readonly onEnterCleanWorkspace: () => void;
}

export function ShowcaseZoneB(props: ShowcaseZoneBProps): ReactNode {
  const { showcase } = props;
  const demoWords = useWords("demo");
  const showcaseWords = useWords("showcase");
  const blockedWindowUrl = useTourBlockedUrl();
  const { state: sc, chapter, totalChapters } = showcase;
  const isActive = sc.mode === "active";
  const isLastChapter = sc.chapterIndex >= totalChapters - 1;

  if (blockedWindowUrl !== null) {
    return (
      <CaptionRow
        tone="attention"
        dot="attention"
        text={showcaseWords.popupBlocked}
        live={false}
      >
        <a
          href={blockedWindowUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={clearBlocked}
          className="inline-flex shrink-0 items-center gap-1 text-micro font-semibold text-attention underline underline-offset-2"
        >
          <span>{demoWords.openInNewTab}</span>
          <ExternalLinkIcon aria-hidden="true" className="size-3" />
        </a>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={demoWords.stop}
          onClick={clearBlocked}
          className="h-5 w-5 shrink-0 rounded-full text-fg-muted hover:text-fg"
        >
          <XIcon aria-hidden="true" className="size-3" />
        </Button>
      </CaptionRow>
    );
  }

  if (props.serverStopped && props.hasControl) {
    return (
      <CaptionRow
        tone="danger"
        dot="danger"
        text={showcaseWords.serverStopped}
      />
    );
  }

  if (props.offline && !props.isScriptedOffline && props.hasConnection) {
    return (
      <CaptionRow
        tone="attention"
        dot="attention"
        text={showcaseWords.offlineLocal}
      >
        <CaptionBtn variant="outline" onClick={props.onReconnect}>
          {demoWords.reconnect}
        </CaptionBtn>
      </CaptionRow>
    );
  }

  if (isActive && sc.phase === "paused_user_takeover") {
    return (
      <CaptionRow
        tone="takeover"
        dot="accent"
        text={showcaseWords.pausedYourTurn}
      >
        <div className="flex shrink-0 items-center gap-1">
          <CaptionBtn variant="outline" onClick={showcase.resume}>
            {showcaseWords.resume}
          </CaptionBtn>
          <CaptionBtn variant="ghost" onClick={showcase.next}>
            {isLastChapter ? showcaseWords.restart : showcaseWords.next}
          </CaptionBtn>
        </div>
      </CaptionRow>
    );
  }

  if (sc.feedbackText !== null) {
    return <CaptionRow tone="ok" text={sc.feedbackText} />;
  }

  if (isActive && sc.heavyFallbackActive) {
    return (
      <CaptionRow
        tone={sc.heavyReady ? "ok" : undefined}
        dot={sc.heavyReady ? "default" : "accent"}
        text={
          sc.heavyReady
            ? showcaseWords.heavyReady
            : showcaseWords.heavyPreparing
        }
      >
        {sc.heavyReady ? (
          <CaptionBtn variant="outline" onClick={showcase.upgradeHeavyBook}>
            {showcaseWords.openHeavyBook}
          </CaptionBtn>
        ) : null}
      </CaptionRow>
    );
  }

  if (isActive && sc.phase === "ambient") {
    if (!isLastChapter) return <CaptionRow text={showcaseWords.settled} />;
    return (
      <CaptionRow tone="ok" text={showcaseWords.curtainCall}>
        <div className="flex shrink-0 items-center gap-1">
          <CaptionBtn variant="outline" onClick={showcase.start}>
            {showcaseWords.restart}
          </CaptionBtn>
          <CaptionBtn variant="ghost" onClick={props.onEnterCleanWorkspace}>
            {showcaseWords.cleanWorkspace}
          </CaptionBtn>
        </div>
      </CaptionRow>
    );
  }

  if (isActive) {
    const copy =
      showcaseWords.chapters[chapter.id as ChapterCopyId] ??
      showcaseWords.chapters["showcase-true-pages"];
    const caption =
      sc.captionKey !== null
        ? (showcaseWords.captions[sc.captionKey] ?? copy.caption)
        : copy.caption;
    return <CaptionRow dot="accent" text={caption} />;
  }

  return <CaptionRow dot="none" text={showcaseWords.idleHint} live={false} />;
}
