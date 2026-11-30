import type { TourScenario } from "../../format.ts";
import { docPath } from "../../../seed/catalogue.ts";
import { setupOf } from "../setup.ts";

export const WRITE_NAMES: TourScenario = {
  id: "write-names",
  group: "Write",
  promise: "Names you use are checked as you type.",
  setup: setupOf(
    {
      userId: "sam",
      open: docPath("medium/harbour-lights/205"),
    },
    [],
    "write-names-ready",
  ),
  steps: [
    {
      text: 'Go to scene 4: "Marguerita" has a dotted underline.',
      highlight: "page",
      cue: "look",
      focus: { scene: "4", text: "Marguerita" },
    },
    {
      text: "Put the caret in it: the project's spelling is offered.",
      highlight: "page",
      cue: "caret",
      focus: { scene: "4", text: "Marguerita" },
    },
    {
      text: "Press Enter to use it.",
      highlight: "page",
      focus: { scene: "4", text: "Marguerita" },
    },
  ],
  check:
    'The offer reads "Marguerite" with "In the project\'s names", and Enter writes it in place of "Marguerita".',
  evidence: ["Marguerite"],
  fresh: false,
  waitsFor: null,
  hidden: null,
};
