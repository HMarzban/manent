// The script as an FDX file, written from the open editor's script.
import { IMPORT_WORDS, resolveWordDomain } from "@manent/ui";
import {
  SCRIPT_FILES,
  SCRIPT_ONLY_FORMATS,
  writeScriptFile,
  scriptFileLeftOut,
} from "../script-file.ts";
import type { ExportFileType } from "../script-file.ts";

export const fdxFileType: ExportFileType = {
  id: "fdx",
  label: IMPORT_WORDS.asFdx,

  labelFor: (catalog) => resolveWordDomain(catalog, "import").asFdx,
  mime: SCRIPT_FILES.fdx.mime,
  docKinds: ["script"],
  formats: SCRIPT_ONLY_FORMATS,
  forms: ["export", "send_draft"],
  print: { offered: false, reason: null },
  lockedOnly: false,
  pagesOf: null,
  write: (work) => writeScriptFile("fdx", work),
  leftOut: (work) => scriptFileLeftOut("fdx", work),
};
