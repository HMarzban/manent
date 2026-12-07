// Primary live-tour launch CTA on the /choose screen.
import { useWords } from "@manent/ui";
import { ArrowRightIcon, LoaderCircleIcon, PlayIcon } from "lucide-react";
import { useId } from "react";
import type { ReactNode } from "react";

export function StartLiveTourCta(props: {
  readonly pending: boolean;
  readonly dimmed: boolean;
  readonly disabled: boolean;
  readonly onStart: () => void;
  readonly onSpotlight: (active: boolean) => void;
}): ReactNode {
  const { pending, dimmed, disabled, onStart, onSpotlight } = props;
  const showcaseWords = useWords("showcase");
  const chapterCount = Object.keys(showcaseWords.chapters).length;
  const subtitleId = useId();
  return (
    <div data-surface="demo" className="mt-4">
      <button
        type="button"
        disabled={disabled}
        aria-describedby={subtitleId}
        aria-busy={pending ? "true" : undefined}
        data-pending={pending ? "true" : undefined}
        data-dimmed={dimmed ? "true" : undefined}
        title={showcaseWords.startLiveTourLabel(chapterCount)}
        onClick={onStart}
        onMouseEnter={() => onSpotlight(true)}
        onMouseLeave={() => onSpotlight(false)}
        onFocus={() => onSpotlight(true)}
        onBlur={() => onSpotlight(false)}
        className="mn-choose-tour-cta flex w-full cursor-pointer items-center gap-3.5 rounded-surface border border-line bg-accent-solid p-4 text-start text-fg-on-accent focus-visible:outline-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-50"
      >
        <span
          aria-hidden="true"
          className="mn-choose-clean-cta-icon flex size-10 shrink-0 items-center justify-center rounded-control"
        >
          <PlayIcon className="size-5 shrink-0" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-title font-semibold">
            {showcaseWords.startLiveTour}
          </span>
          <span id={subtitleId} className="text-meta font-normal">
            {showcaseWords.startLiveTourSubtitle}
          </span>
        </span>
        {pending ? (
          <LoaderCircleIcon
            aria-hidden="true"
            className="size-icon-lg shrink-0 animate-spin"
          />
        ) : (
          <ArrowRightIcon
            aria-hidden="true"
            className="mn-choose-clean-cta-arrow size-icon-lg shrink-0"
          />
        )}
      </button>
    </div>
  );
}
