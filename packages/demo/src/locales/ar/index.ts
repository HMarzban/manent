// GCC Arabic demo studio bundle stub — populated in full by the Arabic content author.
import { localeWorkspaceMeta } from "../meta.ts";
import type { LocaleFolioPersonaSpec, LocaleSeedBundle } from "../types.ts";

const EMPTY_PERSONA: LocaleFolioPersonaSpec = Object.freeze({
  deskTitle: "",
  revisionLabel: "",
  workspaceSummary: "",
  sheetPage: "",
  sheetHeading: "",
  sheetLine: "",
  sheetSpeaker: "",
  sheetDialogue: "",
  sheetNote: "",
});

export const LOCALE_SEED_BUNDLE: LocaleSeedBundle = Object.freeze({
  locale: "ar",
  workspace: localeWorkspaceMeta("ar"),
  folders: Object.freeze([]),
  projects: Object.freeze([]),
  writerLines: Object.freeze([]),
  folio: Object.freeze({
    studioSummaryBadge: "",
    blankOpening: "",
    rundownRows: Object.freeze([]),
    rundownTotal: "",
    rundownBadge: "",
    personas: Object.freeze({
      dana: EMPTY_PERSONA,
      sam: EMPTY_PERSONA,
      priya: EMPTY_PERSONA,
      leo: EMPTY_PERSONA,
      ana: EMPTY_PERSONA,
      you: EMPTY_PERSONA,
    }),
  }),
});
