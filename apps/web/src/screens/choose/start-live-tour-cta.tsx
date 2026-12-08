// Primary live-tour launch CTA on the /choose screen: Editorial Ink / Espresso-Slate surface with Studio Brass medallion.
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
      className="mn-choose-tour-cta flex w-full items-center gap-3.5 px-4 py-3 text-start disabled:cursor-not-allowed disabled:opacity-50"
    >
      <span
        aria-hidden="true"
        className="mn-choose-tour-icon flex size-9 shrink-0 items-center justify-center rounded-control"
      >
        <PlayIcon className="size-4 shrink-0 fill-current" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-title font-semibold">
          {showcaseWords.startLiveTour}
        </span>
        <span
          id={subtitleId}
          className="mn-choose-tour-sub text-meta font-normal"
        >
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
          className="mn-dir-icon mn-choose-tour-arrow size-icon-lg shrink-0"
        />
      )}
    </button>
  );
}
