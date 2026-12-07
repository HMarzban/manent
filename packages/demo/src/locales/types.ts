// Declarative contracts for lazily seeded non-English demo workspaces and their content bundles.
import type { SeasonEntry } from "@manent/crdt";
import type {
  ActBreakKind,
  BlockType,
  BookMatterFields,
  FirstLine,
  FormatId,
  GraphicKind,
  TitlePageFields,
} from "@manent/schema";
import type { Capability, DocKind, DocRole } from "@manent/sync-protocol";
import type { DemoUserId } from "../people.ts";
import type {
  SeedBoardStoryline,
  SeedProjectName,
} from "../seed/capabilities/series.ts";
import type { SeedWorkspaceId } from "../seed/catalogue.ts";
import type { WriterLine } from "../writers/region.ts";

/** Non-English demo studio locales; English stays in `DEMO_WORKSPACES` and `SEED_STEPS`. */
export type DemoLocaleId = "ar" | "fa" | "fr" | "es";

/** Deterministic workspace id for a lazily seeded locale studio. */
export type LocaleWorkspaceId = `demo-ws-${DemoLocaleId}`;

/** Union of classic English demo workspaces and lazy non-English locale workspaces. */
export type AnySeedWorkspaceId = SeedWorkspaceId | LocaleWorkspaceId;

export type LocaleTextDirection = "ltr" | "rtl";

export type LocalePaperSize = "a4" | "letter";

export type LocaleProjectKind =
  | "film"
  | "series"
  | "show"
  | "news"
  | "podcast"
  | "book"
  | "game"
  | "stage_play";

/** Registered demo persona that belongs to a locale studio (`you` is never a member). */
export type LocaleMemberUserId = Exclude<DemoUserId, "you">;

export interface LocaleMemberRole {
  readonly userId: LocaleMemberUserId;
  readonly role: DocRole;
  readonly capabilities: readonly Capability[];
}

export interface LocaleWorkspaceMeta {
  readonly id: LocaleWorkspaceId;
  readonly locale: DemoLocaleId;
  /** Localised studio name shown in the Library and workspace switcher. */
  readonly name: string;
  /** Short localised discipline line describing the studio's projects. */
  readonly subtitle: string;
  /** Native language autonym used as a compact badge in the workspace switcher. */
  readonly autonym: string;
  readonly dir: LocaleTextDirection;
  readonly defaultPaper: LocalePaperSize;
  /** Deterministic PRNG seed isolated from English `DEMO_SEED` (`4747`). */
  readonly prngSeed: number;
  readonly ownerUserId: LocaleMemberUserId;
  readonly memberUserIds: readonly LocaleMemberUserId[];
  readonly memberRoles: readonly LocaleMemberRole[];
}

export type LocaleInlineMark =
  | {
      readonly type: "bold" | "italic" | "underline";
      /** Exact substring inside `text`; omit to mark the entire block. */
      readonly phrase?: string;
    }
  | {
      readonly type: "footnote";
      readonly id: string;
      readonly note: string;
      /** Exact substring inside `text` to attach the footnote mark to. */
      readonly phrase: string;
    };

export interface LocaleGraphicSpec {
  readonly kind: Exclude<GraphicKind, "image">;
  readonly label: string;
  readonly heightLines?: number;
  readonly alt?: string;
}

/**
 * Typed block specification that bypasses English-only `markup.ts` restrictions (such as `ACT_BREAK_TEXTS`)
 * while preserving exact `@manent/schema` block types, marks and attributes.
 */
export interface LocaleBlockSpec {
  readonly element: BlockType;
  readonly text: string;
  /** Required on `act_break` blocks; permits localised headings such as `"الفصل الأول"` or `"پردهٔ اول"`. */
  readonly kind?: ActBreakKind;
  readonly marks?: readonly LocaleInlineMark[];
  /** Inline broadcast chyron metadata on `graphic` blocks (`lower_third`, `ots`, `full_screen`). */
  readonly graphic?: LocaleGraphicSpec;
  /** Beat summary stored on `scene_heading` blocks in `outline` documents. */
  readonly synopsis?: string;
  /** Optional chapter word-count target on `chapter` blocks. */
  readonly targetWords?: number;
  /** Opening-line style on LTR manuscripts (`fr`, `es`); never set `"drop_cap"` on `ar` or `fa`. */
  readonly firstLine?: FirstLine;
  readonly noTiming?: boolean;
}

export interface LocaleDraftSpec {
  readonly name: string;
  readonly userId: LocaleMemberUserId;
  /** Relative seed time notation (e.g. `"D−6 11:00"`). */
  readonly at: string;
}

export interface LocaleRevisionEditSpec {
  readonly userId: LocaleMemberUserId;
  /** Relative seed time notation (e.g. `"D−2 15:20"`). */
  readonly at: string;
  /** Exact substring present in a block of the document before this edit. */
  readonly find: string;
  /** Replacement substring applied to that block in this revision session. */
  readonly replace: string;
}

export interface LocaleCommentReplySpec {
  readonly userId: LocaleMemberUserId;
  readonly at: string;
  readonly body: string;
}

export interface LocaleCommentSpec {
  readonly userId: LocaleMemberUserId;
  readonly at: string;
  /** Exact substring inside one block of the document to anchor the thread on, or null for unanchored. */
  readonly quote: string | null;
  readonly body: string;
  readonly replies?: readonly LocaleCommentReplySpec[];
}

export interface LocaleNoteSpec {
  readonly userId: LocaleMemberUserId;
  readonly at: string;
  /** Exact substring inside one block (such as a scene heading) to anchor the writer's note on, or null. */
  readonly quote: string | null;
  readonly text: string;
}

export interface LocaleAlternateSpec {
  readonly userId: LocaleMemberUserId;
  readonly at: string;
  /** Exact substring identifying the dialogue block to attach this alternate line to. */
  readonly quote: string;
  readonly text: string;
  readonly pitched: boolean;
}

export interface LocaleDocSpec {
  /** ASCII lowercase suffix matching `SEED_KEY` (e.g. `"script"`, `"101"`, `"rundowns/day"`, `"stories/01"`). */
  readonly suffix: string;
  readonly title: string;
  readonly kind: DocKind;
  readonly format: FormatId;
  readonly authorUserId: LocaleMemberUserId;
  readonly createdAt: string;
  /**
   * Optional per-document text direction override; defaults to `workspace.dir`.
   * Ignored on `format === "ink"`, whose settings schema accepts only `script.format`.
   */
  readonly direction?: LocaleTextDirection;
  /** Empty for `kind === "rundown"` documents populated via `project.rundown`. */
  readonly blocks: readonly LocaleBlockSpec[];
  readonly titlePage?: Readonly<Partial<TitlePageFields>>;
  readonly bookMatter?: Readonly<Partial<BookMatterFields>>;
  readonly drafts?: readonly LocaleDraftSpec[];
  readonly revisionEdits?: readonly LocaleRevisionEditSpec[];
  readonly comments?: readonly LocaleCommentSpec[];
  readonly notes?: readonly LocaleNoteSpec[];
  readonly alternates?: readonly LocaleAlternateSpec[];
}

export interface LocaleSeriesEpisodeSpec {
  readonly id: string;
  readonly seasonId: string;
  readonly number: number;
  readonly title: string;
  readonly writerUserId: LocaleMemberUserId;
  readonly stage: string;
  /** Relative seed time string (e.g. `"D+5 18:00"`), or null. */
  readonly dueAt: string | null;
  readonly pages: number | null;
  readonly locked?: boolean;
  /** Suffixes of this project's documents, or null when not created yet. */
  readonly docSuffixes: {
    readonly script: string | null;
    readonly outline: string | null;
    readonly roomLog: string | null;
  };
}

export interface LocaleBoardCardSpec {
  readonly id: string;
  readonly storylineId: string;
  readonly episodeId: string;
  readonly text: string;
  /** 1-based scene number inside that episode's script document, or null for an unlinked planning card. */
  readonly scene: number | null;
}

export interface LocaleBoardSpec {
  readonly storylines: readonly SeedBoardStoryline[];
  readonly cards: readonly LocaleBoardCardSpec[];
}

export interface LocaleSeriesFactSpec {
  readonly docSuffix: string;
  readonly episodeId: string;
  readonly sceneLabel: string;
  /** Exact substring inside a block of `docSuffix` to anchor this continuity fact on. */
  readonly quote: string;
  readonly byUserId: LocaleMemberUserId;
  readonly at: string;
}

export interface LocaleSeriesSpec {
  readonly seasons: readonly SeasonEntry[];
  readonly episodes: readonly LocaleSeriesEpisodeSpec[];
  readonly board: LocaleBoardSpec;
  readonly facts: readonly LocaleSeriesFactSpec[];
  readonly settings?: Readonly<Record<string, unknown>>;
}

export type LocaleRundownRowSpec =
  | { readonly kind: "header"; readonly title: string }
  | {
      readonly kind: "item";
      readonly story: string;
      readonly presenter: string | null;
      readonly type: string;
      readonly durMs: number;
      readonly unnumbered: boolean;
    }
  | {
      readonly kind: "script";
      /** Row identifier (e.g. `"01"`) referenced by `prompterSendRowKeys` and `corrections`. */
      readonly rowKey: string;
      /** Document suffix inside this project (e.g. `"stories/01"`). */
      readonly docSuffix: string;
      readonly story: string;
      readonly presenter: string | null;
      readonly type: string;
    };

export interface LocaleRundownCorrectionSpec {
  readonly rowKey: string;
  readonly sentAt: string;
  readonly changedAt: string;
  readonly finalPhrase: string;
  readonly earlierPhrase: string;
}

export interface LocaleRundownSpec {
  /** Document suffix inside this project (e.g. `"rundowns/day"`). */
  readonly docSuffix: string;
  readonly createdAt: string;
  /** Days offset from seed air day N (`0` = today). */
  readonly airDayOffset: number;
  readonly targetMs: number;
  readonly rows: readonly LocaleRundownRowSpec[];
  /** Script `rowKey` values to pre-send to the live Prompter. */
  readonly prompterSendRowKeys: readonly string[];
  readonly corrections?: readonly LocaleRundownCorrectionSpec[];
}

export interface LocaleFolderSpec {
  /** ASCII lowercase slug hashed via `localeFolderId(locale, slug)`. */
  readonly slug: string;
  readonly name: string;
  /** Parent folder slug, or null for a top-level folder. */
  readonly parentSlug: string | null;
  /** Project slugs placed directly inside this folder. */
  readonly projectSlugs: readonly string[];
}

export interface LocaleProjectSpec {
  /** ASCII lowercase slug matching `SEED_KEY` (e.g. `"rimal-al-khor"`). */
  readonly slug: string;
  readonly title: string;
  readonly kind: LocaleProjectKind;
  readonly createdByUserId: LocaleMemberUserId;
  readonly createdAt: string;
  readonly docs: readonly LocaleDocSpec[];
  readonly names?: readonly SeedProjectName[];
  readonly series?: LocaleSeriesSpec;
  readonly rundown?: LocaleRundownSpec;
}

export interface LocaleFolioRundownRow {
  readonly code: string;
  readonly label: string;
  readonly time: string;
}

export interface LocaleFolioPersonaSpec {
  readonly deskTitle: string;
  readonly revisionLabel: string;
  readonly workspaceSummary: string;
  readonly sheetPage: string;
  readonly sheetHeading: string;
  readonly sheetLine: string;
  readonly sheetSpeaker: string;
  readonly sheetDialogue: string;
  readonly sheetNote: string;
}

/** Studio spotlight preview metadata matching the language's ChooseScreen miniature folio. */
export interface LocaleFolioSpec {
  readonly studioSummaryBadge: string;
  readonly blankOpening: string;
  readonly rundownRows: readonly LocaleFolioRundownRow[];
  readonly rundownTotal: string;
  readonly rundownBadge: string;
  readonly personas: Readonly<Record<DemoUserId, LocaleFolioPersonaSpec>>;
}

/** Native dialogue/action bursts typed by simulated live writers inside this locale's scripts. */
export type LocaleWriterLineSpec = WriterLine;

export interface LocaleSeedBundle {
  readonly locale: DemoLocaleId;
  readonly workspace: LocaleWorkspaceMeta;
  readonly folders: readonly LocaleFolderSpec[];
  readonly projects: readonly LocaleProjectSpec[];
  readonly writerLines: readonly LocaleWriterLineSpec[];
  readonly folio: LocaleFolioSpec;
}
