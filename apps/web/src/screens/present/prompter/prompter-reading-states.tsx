// Loading skeleton, scrollable EmptyHeroCard states, and stories column for the prompter reading surface.
import { Button, Skeleton, useWords } from "@manent/ui";
import { useMemo } from "react";
import type { CSSProperties, ReactNode } from "react";
import { EmptyHeroCard } from "../../../empty-hero-card.tsx";
import { hasArabicScript, storiesHavePersian } from "./prompter-blocks.ts";
import type {
  PrompterBlockKind,
  PrompterReadingStory,
} from "./prompter-blocks.ts";
import type { PrompterTextSize } from "./prompter-storage.ts";

export const PROMPTER_LINE_HEIGHT = 1.35;
export const PROMPTER_ARABIC_LINE_HEIGHT = 1.55;
export const PROMPTER_COLUMN_MAX_WIDTH = "32ch";

const BLOCK_STYLES: Readonly<Record<PrompterBlockKind, CSSProperties>> =
  Object.freeze({
    character: Object.freeze({
      fontSize: "0.45em",
      lineHeight: 1.4,
      marginTop: "1.1em",
      marginBottom: "0.25em",
    }),
    parenthetical: Object.freeze({
      fontSize: "0.75em",
      lineHeight: PROMPTER_LINE_HEIGHT,
      marginTop: "0.15em",
      marginBottom: "0.15em",
    }),
    dialogue: Object.freeze({
      lineHeight: PROMPTER_LINE_HEIGHT,
      marginTop: "0.1em",
      marginBottom: "0.1em",
    }),
  });
const FIRST_CHARACTER_STYLE: CSSProperties = Object.freeze({
  ...BLOCK_STYLES.character,
  marginTop: 0,
});
const ARABIC_BLOCK_STYLES: Readonly<Record<PrompterBlockKind, CSSProperties>> =
  Object.freeze({
    character: Object.freeze({
      ...BLOCK_STYLES.character,
      letterSpacing: 0,
      lineHeight: PROMPTER_ARABIC_LINE_HEIGHT,
    }),
    parenthetical: Object.freeze({
      ...BLOCK_STYLES.parenthetical,
      letterSpacing: 0,
      lineHeight: PROMPTER_ARABIC_LINE_HEIGHT,
    }),
    dialogue: Object.freeze({
      ...BLOCK_STYLES.dialogue,
      letterSpacing: 0,
      lineHeight: PROMPTER_ARABIC_LINE_HEIGHT,
    }),
  });
const FIRST_CHARACTER_ARABIC_STYLE: CSSProperties = Object.freeze({
  ...ARABIC_BLOCK_STYLES.character,
  marginTop: 0,
});
const CHARACTER_ARABIC_CLASS = "font-semibold text-fg-muted";
const BLOCK_CLASSES: Readonly<Record<PrompterBlockKind, string>> =
  Object.freeze({
    character: "font-semibold uppercase tracking-[0.06em] text-fg-muted",
    parenthetical: "italic font-normal text-fg-muted",
    dialogue: "font-medium text-fg",
  });

function blockStyle(
  kind: PrompterBlockKind,
  arabic: boolean,
  firstCharacter: boolean,
): CSSProperties {
  if (arabic) {
    return firstCharacter
      ? FIRST_CHARACTER_ARABIC_STYLE
      : ARABIC_BLOCK_STYLES[kind];
  }
  return firstCharacter ? FIRST_CHARACTER_STYLE : BLOCK_STYLES[kind];
}

export function PrompterStoriesBody(props: {
  readonly stories: readonly PrompterReadingStory[];
  readonly textSize: PrompterTextSize;
  readonly mirror: boolean;
  readonly rtl: boolean;
}): ReactNode {
  const { stories, textSize, mirror, rtl } = props;
  const rtlLang = useMemo(
    () => (rtl ? (storiesHavePersian(stories) ? "fa" : "ar") : undefined),
    [rtl, stories],
  );
  const wrapperStyle = useMemo<CSSProperties>(
    () => ({
      fontSize: `${textSize}px`,
      maxWidth: PROMPTER_COLUMN_MAX_WIDTH,
      gap: "2.7em",
      paddingTop: "30vh",
      paddingBottom: "70vh",
      transform: mirror ? "scaleX(-1)" : undefined,
    }),
    [textSize, mirror],
  );
  return (
    <div
      dir={rtl ? "rtl" : "ltr"}
      lang={rtlLang}
      data-prompter-mirror={mirror ? "on" : "off"}
      data-prompter-dir={rtl ? "rtl" : "ltr"}
      className="mx-auto flex w-full shrink-0 flex-col px-4 sm:px-12"
      style={wrapperStyle}
    >
      {stories.map((story) => (
        <section key={story.rowId} data-prompter-story={story.rowId}>
          {story.blocks.map((block, index) => {
            const arabic = hasArabicScript(block.text);
            const firstCharacter = index === 0 && block.kind === "character";
            return (
              <p
                key={block.key}
                dir="auto"
                data-prompter-block={block.key}
                data-prompter-row={story.rowId}
                data-block-kind={block.kind}
                className={
                  arabic && block.kind === "character"
                    ? CHARACTER_ARABIC_CLASS
                    : BLOCK_CLASSES[block.kind]
                }
                style={blockStyle(block.kind, arabic, firstCharacter)}
              >
                {block.text}
              </p>
            );
          })}
        </section>
      ))}
    </div>
  );
}

export function PrompterLoadingBody(): ReactNode {
  const windowWords = useWords("prompterWindow");
  return (
    <div
      className="mx-auto flex w-full flex-col gap-6 px-4 py-12 sm:px-12"
      style={{ maxWidth: PROMPTER_COLUMN_MAX_WIDTH }}
    >
      <p role="status" className="text-ui text-fg-muted">
        {windowWords.opening}
      </p>
      <div aria-busy="true" aria-hidden="true" className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-7 w-full" />
          <Skeleton className="h-7 w-11/12" />
          <Skeleton className="h-7 w-4/5" />
        </div>
        <div className="flex flex-col gap-2">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="mt-2 h-4 w-20" />
          <Skeleton className="h-7 w-full" />
          <Skeleton className="h-7 w-5/6" />
        </div>
      </div>
    </div>
  );
}

export function PrompterHero(props: {
  readonly icon: ReactNode;
  readonly title: string;
  readonly description?: string;
  readonly actionLabel?: string;
  readonly onAction?: () => void;
}): ReactNode {
  const { icon, title, description, actionLabel, onAction } = props;
  const actions =
    actionLabel !== undefined && onAction !== undefined ? (
      <Button variant="outline" onClick={onAction}>
        {actionLabel}
      </Button>
    ) : null;
  return (
    <div className="flex min-h-0 flex-1 overflow-y-auto p-6">
      <div className="flex min-h-full w-full flex-col items-center justify-center">
        <EmptyHeroCard
          icon={icon}
          title={title}
          description={description}
          actions={actions}
        />
      </div>
    </div>
  );
}
