// Live Studio Desk folio preview for Choose who you are.
import type { SignInChoice } from "@manent/sync-protocol";
import { ActivePaletteGem, useI18n, useWords } from "@manent/ui";
import type { ChooseSpotlightCopy } from "@manent/ui";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { loadDemoLocaleFolio } from "../../demo/demo-bridge.ts";
import type {
  LocaleFolioPersonaSpec,
  LocaleFolioRundownRow,
  LocaleFolioSpec,
} from "../../demo/demo-bridge.ts";
import { initialsOf } from "../../initials.ts";
import { useEnvironment } from "../../services/context.tsx";
import { StudioPillars } from "./studio-pillars.tsx";
import { useStablePreview } from "./use-stable-preview.ts";

const ASCII_LABEL = /^[A-Za-z0-9.\s:-]+$/;
const BIDI_ISOLATES = /[\u2066-\u2069]/g;

function stripBidi(text: string): string {
  return text.replace(BIDI_ISOLATES, "").trim();
}

function pickNonEmpty(preferred: string | undefined, fallback: string): string {
  return preferred !== undefined && preferred !== "" ? preferred : fallback;
}

function mergeFolioCopy(
  base: ChooseSpotlightCopy,
  override: LocaleFolioPersonaSpec | undefined,
): ChooseSpotlightCopy {
  if (override === undefined) return base;
  return {
    deskTitle: pickNonEmpty(override.deskTitle, base.deskTitle),
    revisionLabel: pickNonEmpty(override.revisionLabel, base.revisionLabel),
    workspaceSummary: pickNonEmpty(
      override.workspaceSummary,
      base.workspaceSummary,
    ),
    craftLine: base.craftLine,
    tags: base.tags,
    sheetPage: pickNonEmpty(override.sheetPage, base.sheetPage),
    sheetHeading: pickNonEmpty(override.sheetHeading, base.sheetHeading),
    sheetLine: pickNonEmpty(override.sheetLine, base.sheetLine),
    sheetSpeaker: pickNonEmpty(override.sheetSpeaker, base.sheetSpeaker),
    sheetDialogue: pickNonEmpty(override.sheetDialogue, base.sheetDialogue),
    sheetNote: pickNonEmpty(override.sheetNote, base.sheetNote),
  };
}

function copyFor(
  choice: SignInChoice,
  words: ReturnType<typeof useWords<"choose">>,
  folio: LocaleFolioSpec | null,
): ChooseSpotlightCopy {
  const base = words.personas[choice.userId] ?? words.fallback;
  if (folio === null) return base;
  const personas = folio.personas as Readonly<
    Record<string, LocaleFolioPersonaSpec | undefined>
  >;
  return mergeFolioCopy(base, personas[choice.userId]);
}

function revisionFor(userId: string): "white" | "blue" | "yellow" | "green" {
  switch (userId) {
    case "priya":
      return "blue";
    case "leo":
      return "yellow";
    case "ana":
      return "green";
    default:
      return "white";
  }
}

function useActiveLocaleFolio(locale: string): LocaleFolioSpec | null {
  const [loaded, setLoaded] = useState<{
    readonly locale: string;
    readonly folio: LocaleFolioSpec | null;
  }>({ locale: "en", folio: null });

  useEffect(() => {
    if (locale === "en") return;
    let active = true;
    void loadDemoLocaleFolio(locale).then((folio) => {
      if (active) setLoaded({ locale, folio });
    });
    return () => {
      active = false;
    };
  }, [locale]);

  return loaded.locale === locale ? loaded.folio : null;
}

/** Miniature screenplay, rundown or blank sheet styled strictly via theme.css inside `.mn-pages`. */
function MiniatureSheet(props: {
  choice: SignInChoice;
  copy: ChooseSpotlightCopy;
  coWriters: readonly string[];
  rundownRows: readonly LocaleFolioRundownRow[];
  rundownTotal: string;
  rundownBadge: string;
  blankOpening: string;
  blankOverride?: boolean;
}): ReactNode {
  const {
    choice,
    copy,
    coWriters,
    rundownRows,
    rundownTotal,
    rundownBadge,
    blankOpening,
    blankOverride = false,
  } = props;
  const { dir, resolved } = useI18n();
  const id = choice.userId;
  const pageDir =
    dir === "rtl" && !ASCII_LABEL.test(copy.sheetPage) ? "rtl" : "ltr";

  if (!blankOverride && id === "ana") {
    return (
      <div className="mn-choose-sheet" dir={dir} lang={resolved.bcp47}>
        <div className="mn-choose-sheet-top">
          <span>{copy.sheetHeading}</span>
          <span
            dir={pageDir}
            className={pageDir === "ltr" ? "mn-choose-bidi-ltr" : undefined}
          >
            {copy.sheetPage}
          </span>
        </div>
        <div className="mn-choose-rundown">
          {rundownRows.map((row, index) => (
            <div
              key={row.code}
              className="mn-choose-rundown-row"
              data-live={index === 0 ? "true" : undefined}
            >
              <span>{row.code}</span>
              <span>{row.label}</span>
              <span dir="ltr" className="mn-choose-bidi-ltr">
                {row.time}
              </span>
            </div>
          ))}
          <div className="mn-choose-rundown-foot">
            <span>{rundownBadge}</span>
            <span dir="ltr" className="mn-choose-bidi-ltr">
              {rundownTotal}
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (blankOverride || !choice.registered || id === "you") {
    return (
      <div
        className="mn-choose-sheet"
        dir={dir}
        lang={resolved.bcp47}
        data-blank="true"
      >
        <div className="mn-choose-sheet-top">
          <span />
          <span
            dir={pageDir}
            className={pageDir === "ltr" ? "mn-choose-bidi-ltr" : undefined}
          >
            {copy.sheetPage}
          </span>
        </div>
        <div className="mn-choose-slug">
          {blankOpening}
          <span className="mn-choose-caret" />
        </div>
        <div className="mn-choose-action">{copy.sheetLine}</div>
      </div>
    );
  }

  return (
    <div
      className="mn-choose-sheet"
      dir={dir}
      lang={resolved.bcp47}
      data-rev={id === "priya" ? "blue" : undefined}
    >
      <div className="mn-choose-sheet-top">
        {id === "dana" && coWriters.length > 0 ? (
          <span className="mn-choose-collab-row">
            {coWriters.slice(0, 2).map((initials, idx) => (
              <span
                key={initials}
                className="mn-choose-collab-pill"
                data-who={idx === 0 ? "1" : "2"}
              >
                {initials}
              </span>
            ))}
          </span>
        ) : (
          <span />
        )}
        <span
          dir={pageDir}
          className={pageDir === "ltr" ? "mn-choose-bidi-ltr" : undefined}
        >
          {copy.sheetPage}
        </span>
      </div>
      <div className="mn-choose-slug">{copy.sheetHeading}</div>
      <div className="mn-choose-action">
        {id === "priya" ? (
          <span className="mn-proof-removed">{copy.sheetLine}</span>
        ) : (
          copy.sheetLine
        )}
      </div>
      {copy.sheetSpeaker !== "" && (
        <div className="mn-choose-char">{copy.sheetSpeaker}</div>
      )}
      {copy.sheetDialogue !== "" && (
        <div className="mn-choose-dial">
          {id === "dana" ? (
            <>
              <span className="mn-proof-sel">{copy.sheetDialogue}</span>
              <span className="mn-choose-remote-caret" />
            </>
          ) : id === "sam" || id === "priya" ? (
            <>
              <span className="mn-proof-added">{copy.sheetDialogue}</span>
              {id === "sam" && <span className="mn-choose-caret" />}
            </>
          ) : id === "leo" ? (
            <span className="mn-proof-comment">{copy.sheetDialogue}</span>
          ) : (
            copy.sheetDialogue
          )}
        </div>
      )}
      {id === "leo" && copy.sheetNote !== "" && (
        <div className="mn-choose-comment-card">{copy.sheetNote}</div>
      )}
    </div>
  );
}

/** Reactive right-column Editorial Studio Desk showcase: eyebrow, canonical studio badge, live folio and ledger. */
export function PersonaSpotlight(props: {
  choice: SignInChoice;
  choices: readonly SignInChoice[];
  studioSummary: string;
  cleanSpotlight?: boolean;
}): ReactNode {
  const { choice, choices, studioSummary, cleanSpotlight = false } = props;
  const onDesktop = useEnvironment().where.shell === "desktop";
  const { locale, dir } = useI18n();
  const words = useWords("choose");
  const folio = useActiveLocaleFolio(locale);
  const preview = useStablePreview(locale);

  const copy = cleanSpotlight
    ? onDesktop
      ? words.cleanSpotlightDesktop
      : words.cleanSpotlightWeb
    : copyFor(choice, words, folio);
  const rev = cleanSpotlight ? "white" : revisionFor(choice.userId);
  const spotlightKey = `${locale}:${cleanSpotlight ? "__clean__" : choice.userId}`;
  const spotlightName = cleanSpotlight
    ? words.cleanWorkspaceName
    : choice.userId === "you"
      ? words.youName
      : choice.name;
  const showWorkspaceSummary =
    copy.workspaceSummary !== "" &&
    stripBidi(copy.workspaceSummary) !== stripBidi(studioSummary);
  const coWriters = choices
    .filter((c) => c.registered)
    .slice(0, 2)
    .map((c) => initialsOf(c.name));
  const rundownRows =
    folio !== null && folio.rundownRows.length > 0
      ? folio.rundownRows
      : words.rundownRows;
  const rundownTotal = pickNonEmpty(folio?.rundownTotal, words.rundownTotal);
  const rundownBadge = pickNonEmpty(folio?.rundownBadge, words.rundownBadge);
  const blankOpening = pickNonEmpty(folio?.blankOpening, words.blankOpening);

  return (
    <aside
      aria-label={words.deskRegion}
      className="mn-choose-folio-wrap flex min-w-0 flex-col"
    >
      <div className="mn-choose-step-head mb-2">
        <span className="mn-choose-step-label">
          <span aria-hidden="true" className="mn-choose-live-dot" />
          <span>{words.deskRegion}</span>
        </span>
        <span className="mn-choose-studio-badge" data-studio-badge="">
          {studioSummary}
        </span>
      </div>

      <div ref={preview} className="mn-choose-folio">
        <div className="flex items-center justify-between gap-2 border-b border-line bg-chrome px-3.5 py-2">
          <div className="flex min-w-0 items-center gap-2">
            <span aria-hidden="true" className="flex shrink-0 gap-1">
              <span className="size-1.5 rounded-full bg-control" />
              <span className="size-1.5 rounded-full bg-control" />
              <span className="size-1.5 rounded-full bg-control" />
            </span>
            <span className="truncate text-micro font-medium text-fg-muted">
              {copy.deskTitle}
            </span>
          </div>
          <span className="flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-raised px-2 py-0.5 text-micro text-fg-muted">
            <span
              aria-hidden="true"
              className="mn-choose-rev-chip"
              data-rev={rev}
            />
            <span>{copy.revisionLabel}</span>
          </span>
        </div>

        <div className="mn-choose-desk" aria-hidden="true" dir={dir}>
          <div className="mn-pages">
            <div
              key={spotlightKey}
              dir={dir}
              className="mn-choose-stack animate-in fade-in-0 slide-in-from-bottom-1 duration-(--dur-fast) ease-out"
            >
              <div className="mn-choose-sheet-back-2" />
              <div className="mn-choose-sheet-back-1" />
              <MiniatureSheet
                choice={choice}
                copy={copy}
                coWriters={coWriters}
                rundownRows={rundownRows}
                rundownTotal={rundownTotal}
                rundownBadge={rundownBadge}
                blankOpening={blankOpening}
                blankOverride={cleanSpotlight}
              />
            </div>
          </div>
        </div>

        <div
          key={spotlightKey}
          className="flex flex-col gap-1.5 border-t border-line bg-raised px-3.5 py-2.5 animate-in fade-in-0 duration-(--dur-fast) ease-out"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
            <span className="truncate text-ui font-semibold text-fg">
              {spotlightName}
            </span>
            {showWorkspaceSummary ? (
              <span className="min-w-0 text-micro text-fg-muted">
                {copy.workspaceSummary}
              </span>
            ) : null}
          </div>
          <p className="text-meta text-fg-muted">{copy.craftLine}</p>
          <div className="flex items-end justify-between gap-2 pt-0.5">
            <ul className="flex flex-wrap gap-1.5">
              {copy.tags.map((tag) => (
                <li key={tag} className="mn-tag">
                  {tag}
                </li>
              ))}
            </ul>
            <span className="shrink-0 self-end">
              <ActivePaletteGem />
            </span>
          </div>
        </div>
      </div>

      <StudioPillars />
    </aside>
  );
}
