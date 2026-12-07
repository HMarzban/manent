// Chapters jump popover for the unified 11-chapter live Demo Tour rail.
// Groups all 11 chapters into 3 editorial acts with quiet visited dots, Replay and an opt-in "All 93 checks…" link.
import { DEMO_SHOWCASE_CHAPTERS, SHOWCASE_ACTS } from "@manent/demo";
import type { ShowcaseActId, ShowcaseChapter } from "@manent/demo";
import {
  Button,
  Popover,
  PopoverContent,
  PopoverTrigger,
  useWords,
} from "@manent/ui";
import { ArrowRightIcon, ChevronDownIcon, RotateCcwIcon } from "lucide-react";
import type { ReactNode } from "react";
import type { ShowcaseMode } from "../../state/showcase.store.ts";

type ShowcaseWords = ReturnType<typeof useWords<"showcase">>;
type ChapterCopyId = keyof ShowcaseWords["chapters"];

function copyForChapter(
  chapter: ShowcaseChapter,
  words: ShowcaseWords,
): {
  readonly title: string;
  readonly caption: string;
} {
  const id = chapter.id as ChapterCopyId;
  return (
    words.chapters[id] ?? {
      title: chapter.titleKey,
      caption: chapter.initialCaptionKey,
    }
  );
}

const CHAPTERS_BY_ACT: Readonly<
  Record<ShowcaseActId, readonly ShowcaseChapter[]>
> = Object.freeze({
  craft: DEMO_SHOWCASE_CHAPTERS.filter((c) => c.act === "craft"),
  formats: DEMO_SHOWCASE_CHAPTERS.filter((c) => c.act === "formats"),
  scale: DEMO_SHOWCASE_CHAPTERS.filter((c) => c.act === "scale"),
});

export function ChapterJumpSheet(props: {
  readonly mode: ShowcaseMode;
  readonly chapterIndex: number;
  readonly visitedMask: number;
  readonly totalLegacyChecks: number;
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly onSelectChapter: (index: number) => void;
  readonly onReplay: () => void;
  readonly onOpenAllChecks: () => void;
}): ReactNode {
  const {
    mode,
    chapterIndex,
    visitedMask,
    totalLegacyChecks,
    open,
    onOpenChange,
    onSelectChapter,
    onReplay,
    onOpenAllChecks,
  } = props;

  const words = useWords("showcase");
  const total = DEMO_SHOWCASE_CHAPTERS.length;
  const activeChapter =
    DEMO_SHOWCASE_CHAPTERS[chapterIndex] ?? DEMO_SHOWCASE_CHAPTERS[0]!;
  const activeCopy = copyForChapter(activeChapter, words);

  const triggerText =
    mode === "active"
      ? words.chapterPill(chapterIndex, total, activeCopy.title)
      : words.idlePill(total);
  const triggerAriaLabel =
    mode === "active"
      ? words.chooseChapterOf(chapterIndex + 1, total)
      : words.chooseChapter;

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger
        render={
          <button
            type="button"
            data-tone={open ? "active" : "raised"}
            aria-label={triggerAriaLabel}
            className="mn-demo-rail-btn min-w-0 max-w-[6rem] focus-visible:outline-2 focus-visible:outline-focus sm:max-w-[15rem] md:max-w-[17rem]"
          />
        }
      >
        <span className="truncate tabular-nums">{triggerText}</span>
        <ChevronDownIcon
          aria-hidden="true"
          className="size-3 shrink-0 text-fg-muted"
        />
      </PopoverTrigger>

      <PopoverContent
        data-surface="demo"
        align="start"
        className="max-h-[82dvh] w-[min(22.5rem,calc(100vw-1.5rem))] overflow-y-auto p-3.5 data-closed:hidden"
      >
        <div className="flex flex-col gap-3 text-ui">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-fg">
              {words.liveTourHeading}
            </span>
            {mode === "active" ? (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 gap-1.5 px-2 text-meta text-fg-muted hover:text-fg"
                onClick={() => {
                  onOpenChange(false);
                  onReplay();
                }}
              >
                <RotateCcwIcon aria-hidden="true" className="size-3.5" />
                <span>{words.replayChapter}</span>
              </Button>
            ) : null}
          </div>

          <div className="flex flex-col gap-3">
            {SHOWCASE_ACTS.map((act) => {
              const chapters = CHAPTERS_BY_ACT[act];
              return (
                <div key={act} className="flex flex-col gap-1">
                  <span className="px-1.5 text-micro font-semibold tracking-wide text-fg-muted uppercase">
                    {words.acts[act]}
                  </span>
                  <div className="flex flex-col gap-0.5">
                    {chapters.map((chapter) => {
                      const copy = copyForChapter(chapter, words);
                      const isCurrent =
                        mode === "active" && chapter.index === chapterIndex;
                      const visited =
                        (visitedMask & (1 << chapter.index)) !== 0;
                      const num = String(chapter.index + 1).padStart(2, "0");
                      return (
                        <button
                          key={chapter.id}
                          type="button"
                          aria-current={isCurrent ? "step" : undefined}
                          data-active={isCurrent ? "true" : undefined}
                          onClick={() => {
                            onOpenChange(false);
                            onSelectChapter(chapter.index);
                          }}
                          className="mn-demo-proof-card items-start py-2"
                        >
                          <span className="mt-0.5 flex shrink-0 items-center gap-1.5 tabular-nums">
                            <span
                              aria-hidden="true"
                              className="mn-demo-chapter-dot"
                              data-visited={visited ? "true" : undefined}
                              data-current={isCurrent ? "true" : undefined}
                            />
                            <span className="w-5 text-micro font-semibold text-fg-muted">
                              {num}
                            </span>
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-semibold text-fg">
                              {copy.title}
                            </span>
                            <span className="line-clamp-1 block text-micro text-fg-muted">
                              {copy.caption}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="border-t border-line pt-2">
            <Button
              variant="ghost"
              size="sm"
              aria-label={words.allChecksLabel(totalLegacyChecks)}
              className="w-full justify-between text-fg-muted hover:text-fg"
              onClick={() => {
                onOpenChange(false);
                onOpenAllChecks();
              }}
            >
              <span>{words.allChecks(totalLegacyChecks)}</span>
              <ArrowRightIcon
                aria-hidden="true"
                className="mn-dir-icon size-3.5"
              />
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
