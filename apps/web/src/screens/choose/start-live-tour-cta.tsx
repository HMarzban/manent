// Primary live-tour launch CTA on the /choose screen.
import { SHOWCASE_WORDS } from "@manent/ui";
import { ArrowRightIcon, LoaderCircleIcon, PlayIcon } from "lucide-react";
import { useId } from "react";
import type { ReactNode } from "react";

const SHOWCASE_CHAPTER_COUNT = Object.keys(SHOWCASE_WORDS.chapters).length;

export function StartLiveTourCta(props: {
  readonly pending: boolean;
  readonly dimmed: boolean;
  readonly disabled: boolean;
  readonly onStart: () => void;
  readonly onSpotlight: (active: boolean) => void;
}): ReactNode {
  const { pending, dimmed, disabled, onStart, onSpotlight } = props;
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
        title={SHOWCASE_WORDS.startLiveTourLabel(SHOWCASE_CHAPTER_COUNT)}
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
            {SHOWCASE_WORDS.startLiveTour}
          </span>
          <span id={subtitleId} className="text-meta font-normal">
            {SHOWCASE_WORDS.startLiveTourSubtitle}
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
