// Feed status indicator for the prompter window's top bar.
import { Skeleton, useI18n, useWords } from "@manent/ui";
import { TriangleExclamationPointIcon } from "lucide-react";
import type { ReactNode } from "react";

export type PrompterBarStatus =
  | { readonly kind: "loading" }
  | { readonly kind: "live" }
  | { readonly kind: "nothing_sent" }
  | { readonly kind: "lost"; readonly lastReceivedAt: number | null }
  | { readonly kind: "refused" };

export function PrompterFeedStatus(props: {
  readonly status: PrompterBarStatus;
  readonly remotePausedOnLoss: boolean;
}): ReactNode {
  const { status, remotePausedOnLoss } = props;
  const { formatters } = useI18n();
  const controlWords = useWords("prompterControl");
  const windowWords = useWords("prompterWindow");
  switch (status.kind) {
    case "loading":
      return (
        <span aria-busy="true" className="flex items-center gap-2">
          <Skeleton
            aria-hidden="true"
            className="size-2 shrink-0 rounded-full"
          />
          <Skeleton aria-hidden="true" className="h-4 w-24" />
        </span>
      );
    case "live":
      return (
        <>
          <span
            aria-hidden="true"
            className="size-2 shrink-0 rounded-full bg-ok"
          />
          <span className="font-medium text-fg">{windowWords.live}</span>
        </>
      );
    case "nothing_sent":
      return <span className="text-fg-muted">{windowWords.nothingSent}</span>;
    case "lost":
      return (
        <>
          <TriangleExclamationPointIcon
            aria-hidden="true"
            className="size-icon shrink-0 text-attention"
          />
          <span className="font-medium text-attention tabular-nums">
            {remotePausedOnLoss
              ? status.lastReceivedAt === null
                ? controlWords.offlinePaused
                : controlWords.feedLostPaused(
                    formatters.formatClockTime(status.lastReceivedAt),
                  )
              : status.lastReceivedAt === null
                ? windowWords.feedLostNothing
                : windowWords.feedLost(
                    formatters.formatClockTime(status.lastReceivedAt),
                  )}
          </span>
        </>
      );
    case "refused":
      return (
        <>
          <TriangleExclamationPointIcon
            aria-hidden="true"
            className="size-icon shrink-0 text-attention"
          />
          <span className="font-medium text-attention">
            {windowWords.linkRefused}
          </span>
        </>
      );
    default:
      status satisfies never;
      return null;
  }
}
