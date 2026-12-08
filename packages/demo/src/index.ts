// Demo people and workspaces, the demo sign-in, the Tour and the seed.
export {
  SeedTextError,
  blocksToText,
  parseSeedText,
} from "./content/markup.ts";
export type { SeedBlock, SeedPassage } from "./content/markup.ts";
// from fit.ts and guide.ts, not generate/index.ts: the banks it carries stay out of every bundle that imports the entry
export type { PageMeter, SeedLayout } from "./generate/fit.ts";
export { SeedBuildError } from "./generate/guide.ts";
export type {
  Beat,
  DialogueEntry,
  GeneratedIssue,
  LineIntent,
  ProseGuide,
  StyleGuide,
  StyleRules,
  VarietyStory,
} from "./generate/guide.ts";
export {
  DEMO_PEOPLE,
  DEMO_USER_IDS,
  DEMO_WORKSPACES,
  demoPersonName,
} from "./people.ts";
export type { DemoPerson, DemoUserId, DemoWorkspace } from "./people.ts";
export { GENERATED_MEMBERS } from "./people/members.ts";
export type { GeneratedMember } from "./people/members.ts";
export {
  SEED_DOCS,
  SEED_PROJECTS,
  docPath,
  draftLinkPath,
  heavyHomes,
  seedDoc,
  seedDraftToken,
  seedProject,
} from "./seed/catalogue.ts";
export type {
  SeedDoc,
  SeedProject,
  SeedWorkspaceId,
} from "./seed/catalogue.ts";
export type { SeedComments } from "./seed/capabilities/comments.ts";
export type { SeedPrivateCopies } from "./seed/capabilities/private-copies.ts";
export type { SeedPrompter } from "./seed/capabilities/prompter.ts";
export type { SeedRundowns } from "./seed/capabilities/rundowns.ts";
export type { SeedSeries } from "./seed/capabilities/series.ts";
export type { SeedSharing } from "./seed/capabilities/sharing.ts";
export type { SeedStartFrom } from "./seed/capabilities/start-from.ts";
export type { SeedWritersMaterial } from "./seed/capabilities/writers-material.ts";
export { SEED_CAPABILITIES, SeedDriverError } from "./seed/driver.ts";
export type {
  HeadlessLink,
  SeedCapability,
  SeedDriver,
  SeedProduction,
  SeedSession,
} from "./seed/driver.ts";
export { createRng, seededIdSource } from "./seed/rng.ts";
export type { Rng } from "./seed/rng.ts";
export { buildSeed, DEMO_SEED } from "./seed/seed.ts";
export type {
  SeedContext,
  SeedEntry,
  SeedManifest,
  SeedOptions,
  SeedStep,
  SeedWorkspace,
  SkippedAction,
} from "./seed/seed.ts";
export { toBlockJSON } from "./seed/story.ts";
export type { Story } from "./seed/story.ts";
export { SeedTimeError, createSeedTime } from "./seed/time.ts";
export type { SeedTime } from "./seed/time.ts";
export { writerLines } from "./seed/writer-lines.ts";
export { createDemoDirectory, createDemoSignIn } from "./sign-in.ts";
export { bindRefusal } from "./terminal.ts";
export {
  DEMO_SHOWCASE_CHAPTERS,
  SHOWCASE_ACTS,
  TOUR,
  TOUR_FEATURES,
  TOUR_GROUPS,
  TOUR_HIGHLIGHTS,
  TOUR_ISSUE_CODES,
  TOUR_PREPARATIONS,
  TOUR_RELEASED,
  TOUR_TARGETS,
  TOUR_TRACKS,
  createTeardownStack,
  findShowcaseChapter,
  findTourTrack,
  isShown,
  runShowcaseChapter,
  scaleDuration,
  typingStepDelays,
  validateTour,
} from "./tour/index.ts";
export type {
  ActionTarget,
  EditorBlockMatch,
  ShowcaseActId,
  ShowcaseAction,
  ShowcaseChapter,
  ShowcaseConfigPatch,
  ShowcaseEntry,
  ShowcaseKey,
  ShowcaseLens,
  ShowcasePhase,
  ShowcaseRunHandle,
  ShowcaseRunOptions,
  ShowcaseRunResult,
  ShowcaseRunnerPorts,
  ShowcaseSpeed,
  TeardownStack,
  TourFeature,
  TourFile,
  TourGroup,
  TourIssue,
  TourIssueCode,
  TourPreparation,
  TourScenario,
  TourTarget,
  TourTrack,
  TourTrackId,
  TourWindow,
  TypingStep,
} from "./tour/index.ts";
export type { TourStep, TourStepCue, TourStepFocus } from "./tour/format.ts";
export * from "./writers/index.ts";
export {
  DEMO_LOCALE_IDS,
  LOCALE_DEMO_WORKSPACES,
  LOCALE_WORKSPACE_IDS,
  isDemoLocaleId,
  isLocaleWorkspaceId,
  localeDocId,
  localeDocKey,
  localeFolderId,
  localeForDemoEntityId,
  localeForWorkspaceId,
  localeProjectId,
  localeProjectKey,
  localeWorkspaceId,
  localeWorkspaceMeta,
} from "./locales/meta.ts";
export { findLocaleSeedDoc, loadLocaleSeedBundle } from "./locales/registry.ts";
export type { LocaleSeedDocMatch } from "./locales/registry.ts";
export { localeBlockToJSON } from "./locales/seeder-blocks.ts";
export { seedLocaleBundle } from "./locales/seeder.ts";
export type { SeedLocaleBundleOptions } from "./locales/seeder.ts";
export type {
  AnySeedWorkspaceId,
  DemoLocaleId,
  LocaleAlternateSpec,
  LocaleBlockSpec,
  LocaleBoardCardSpec,
  LocaleBoardSpec,
  LocaleCommentReplySpec,
  LocaleCommentSpec,
  LocaleDocSpec,
  LocaleDraftSpec,
  LocaleFolioPersonaSpec,
  LocaleFolioRundownRow,
  LocaleFolioSpec,
  LocaleFolderSpec,
  LocaleGraphicSpec,
  LocaleInlineMark,
  LocaleMemberRole,
  LocaleMemberUserId,
  LocaleNoteSpec,
  LocalePaperSize,
  LocaleProjectKind,
  LocaleProjectSpec,
  LocaleRevisionEditSpec,
  LocaleRundownCorrectionSpec,
  LocaleRundownRowSpec,
  LocaleRundownSpec,
  LocaleSeedBundle,
  LocaleSeriesEpisodeSpec,
  LocaleSeriesFactSpec,
  LocaleSeriesSpec,
  LocaleTextDirection,
  LocaleWorkspaceId,
  LocaleWorkspaceMeta,
  LocaleWriterLineSpec,
} from "./locales/types.ts";
