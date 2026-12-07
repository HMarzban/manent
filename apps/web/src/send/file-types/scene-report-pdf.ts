import { WRITING_TOOLS_WORDS, resolveWordDomain } from "@manent/ui";
import { SCRIPT_ONLY_FORMATS } from "../script-file.ts";
import type { ExportFileType } from "../script-file.ts";

export const sceneReportPdfFileType: ExportFileType = {
  id: "scene_report_pdf",
  label: WRITING_TOOLS_WORDS.sceneReportPdf,

  labelFor: (catalog) =>
    resolveWordDomain(catalog, "writingTools").sceneReportPdf,
  mime: "application/pdf",
  docKinds: ["script"],
  formats: SCRIPT_ONLY_FORMATS,
  forms: ["export"],
  print: { offered: false, reason: null },
  lockedOnly: false,
  pagesOf: null,
  write: async (work) => {
    const { writeSceneReportPdf } =
      await import("../../numbers/report-files.ts");
    return writeSceneReportPdf(work);
  },
  leftOut: null,
};
