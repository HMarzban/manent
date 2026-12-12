// The Send screen's words: its row labels, its pages and its way back.

export const SEND_WORDS = {
  checks: "Checks",
  name: "Name",
  what: "What",
  as: "As",
  to: "To",
  colour: "Colour",
  memo: "Memo",
  credits: "Title page",
  includeCredits: "Include",
  omitCredits: "Leave out",
  originalCredits: "Original",
  keepOriginal:
    "The file keeps the original title page, with details not shown here.",
  omitPdf: "No title page, header or footer. Check the script for names.",
  omitSource:
    "No title page, notes or other file details. Check the script for names.",
  includePage: "The file includes the title page shown here.",
  withoutCredits: "Script",
  pagesRegion: "The pages as they will go",
  /** The way back to the place Send was opened from: the document's title, or "Library". */
  back: (place: string): string => `‹ ${place}`,
  /** Shown in-frame when a Send route cannot be opened for this script or role. */
  unavailableTitle: "This isn't available",
  issueNeedsLock: "Lock page numbers before issuing revisions.",
  issueNoPermission: "Only someone who can issue revisions can open this.",
  recallClosed: "There is no issued revision open to recall right now.",
  recallNoPermission:
    "Only someone who can issue revisions can recall a revision.",
  formUnavailable: "This isn't available for this script.",
  backToScript: "Back to script",
} as const;
