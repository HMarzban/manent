import { WRITING_TOOLS_WORDS, resolveWordDomain } from "@manent/ui";
import { SCRIPT_ONLY_FORMATS } from "../script-file.ts";
import type { ExportFileType } from "../script-file.ts";

export const locationReportPdfFileType: ExportFileType = {
  id: "location_report_pdf",
  label: WRITING_TOOLS_WORDS.locationReportPdf,

  labelFor: (catalog) =>
    resolveWordDomain(catalog, "writingTools").locationReportPdf,
  mime: "application/pdf",
  docKinds: ["script"],
  formats: SCRIPT_ONLY_FORMATS,
  forms: ["export"],
  print: { offered: false, reason: null },
  lockedOnly: false,
  pagesOf: null,
  write: async (work) => {
    const { writeLocationReportPdf } =
      await import("../../numbers/report-files.ts");
    return writeLocationReportPdf(work);
  },
  leftOut: null,
};
