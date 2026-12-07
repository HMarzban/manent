// The choices of a Send form's What row: what of the document it sends; a feature adds its option with one line.
import type { DocJSON } from "@manent/schema";
import {
  DRAFTS_WORDS,
  EDITOR_WORDS,
  MATERIAL_WORDS,
  PRODUCTION_OUTPUTS_WORDS,
  resolveWordDomain,
} from "@manent/ui";
import type { UiLocaleCatalog } from "@manent/ui";
import type { ComponentType } from "react";
import { withAlternates } from "../material/alternates/with-alternates.ts";
import type { SendFormId } from "../screens/send/form-ids.ts";
import { SidesRangeControls } from "./sides-file.tsx";

/** The JSON of the script's writers' material roots, by entry id, which a What option's transform reads. */
export interface MaterialSnapshot {
  readonly alternates: Readonly<Record<string, unknown>>;
  readonly cuts: Readonly<Record<string, unknown>>;
}

/** A script with no writers' material. */
export const EMPTY_MATERIAL: MaterialSnapshot = Object.freeze({
  alternates: Object.freeze({}),
  cuts: Object.freeze({}),
});

export interface SendWhatControlsProps {
  readonly docId: string;
  readonly form: SendFormId;
  /** Call when the control's selection changes so the frame updates its page preview. */
  readonly onChange?: () => void;
}

export interface SendWhatOption {
  readonly id: string;
  readonly label: string;
  readonly labelFor?: (catalog: UiLocaleCatalog) => string;
  readonly appliesTo: readonly SendFormId[];
  /** The document whose pages are sent, made from the open editor's; null sends the open editor's own pages. */
  readonly transform:
    ((doc: DocJSON, material: MaterialSnapshot) => DocJSON) | null;
  /** The ids of the file types Export's As row offers it with; absent offers it with every type. */
  readonly fileTypes?: readonly string[];
  /** Offered only while page numbers are locked; absent is false. */
  readonly lockedOnly?: boolean;
  /** Offered only when a Book project holds two or more manuscript parts; absent is false. */
  readonly multiPartBookOnly?: boolean;
  /** Extra controls drawn inside the What row while this option is chosen (for example, scene pickers). */
  readonly Controls?: ComponentType<SendWhatControlsProps>;
}

const SIDES_WHAT_OPTION: SendWhatOption = {
  id: "sides_scenes",
  label: PRODUCTION_OUTPUTS_WORDS.rangeOfScenes,
  labelFor: (catalog) =>
    resolveWordDomain(catalog, "productionOutputs").rangeOfScenes,
  appliesTo: ["export", "send_draft"],
  transform: null,
  fileTypes: ["sides"],
  lockedOnly: true,
  Controls: SidesRangeControls,
};

/** The first that a form offers is chosen when the form opens. */
export const SEND_WHAT_OPTIONS: readonly SendWhatOption[] = [
  {
    id: "whole_script",
    label: EDITOR_WORDS.send.wholeScript,
    labelFor: (catalog) =>
      resolveWordDomain(catalog, "editor").send.wholeScript,
    appliesTo: ["export", "print", "send_draft"],
    transform: null,
  },
  {
    id: "whole_book",
    label: EDITOR_WORDS.send.wholeBook,
    labelFor: (catalog) => resolveWordDomain(catalog, "editor").send.wholeBook,
    appliesTo: ["export"],
    transform: null,
    fileTypes: ["pdf", "docx", "epub", "markdown"],
    multiPartBookOnly: true,
  },
  {
    id: "with_alternates",
    label: MATERIAL_WORDS.printWithAlternates,
    labelFor: (catalog) =>
      resolveWordDomain(catalog, "material").printWithAlternates,
    appliesTo: ["print", "export"],
    transform: withAlternates,
  },
  {
    id: "pages",
    label: DRAFTS_WORDS.pagesOption,
    labelFor: (catalog) => resolveWordDomain(catalog, "drafts").pagesOption,
    appliesTo: ["send_draft"],
    transform: null,
  },
  {
    id: "scenes",
    label: DRAFTS_WORDS.scenesOption,
    labelFor: (catalog) => resolveWordDomain(catalog, "drafts").scenesOption,
    appliesTo: ["send_draft"],
    transform: null,
  },
  {
    id: "revised_pages",
    label: DRAFTS_WORDS.revisedPagesOnly,
    labelFor: (catalog) =>
      resolveWordDomain(catalog, "drafts").revisedPagesOnly,
    appliesTo: ["send_draft"],
    transform: null,
    lockedOnly: true,
  },
  SIDES_WHAT_OPTION,
];

/** The options `form` offers with the file type `fileTypeId` (null: none chosen), in list order. */
export function whatOffered(
  form: SendFormId,
  fileTypeId: string | null,
  locked: boolean,
  multiPartBook = false,
  catalog?: UiLocaleCatalog,
): SendWhatOption[] {
  const offered = SEND_WHAT_OPTIONS.filter(
    (option) =>
      option.appliesTo.includes(form) &&
      (option.fileTypes === undefined ||
        (fileTypeId !== null && option.fileTypes.includes(fileTypeId))) &&
      (option.lockedOnly !== true || locked) &&
      (option.multiPartBookOnly !== true || multiPartBook),
  );
  if (catalog === undefined) return offered;
  return offered.map((option) => {
    const label = option.labelFor?.(catalog) ?? option.label;
    return label === option.label ? option : { ...option, label };
  });
}
