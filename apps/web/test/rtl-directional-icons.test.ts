import { expect, test } from "bun:test";
import { join } from "node:path";

const WEB_SRC = join(import.meta.dir, "..", "src");

const DIRECTIONAL_ICON_EXPECTATIONS: readonly {
  readonly file: string;
  readonly icon: string;
  readonly requiredClass: "mn-dir-icon" | "mn-tree-chevron";
}[] = [
  {
    file: "demo/tour-hub.tsx",
    icon: "ChevronRightIcon",
    requiredClass: "mn-tree-chevron",
  },
  {
    file: "demo/tour-hub.tsx",
    icon: "ChevronRightIcon",
    requiredClass: "mn-dir-icon",
  },
  {
    file: "demo/tour-stepper-chrome.tsx",
    icon: "ChevronLeftIcon",
    requiredClass: "mn-dir-icon",
  },
  {
    file: "demo/tour-stepper-chrome.tsx",
    icon: "ChevronRightIcon",
    requiredClass: "mn-dir-icon",
  },
  {
    file: "screens/document/history-rundown-changes.tsx",
    icon: "ChevronLeftIcon",
    requiredClass: "mn-dir-icon",
  },
  {
    file: "screens/document/history-rundown-changes.tsx",
    icon: "ChevronRightIcon",
    requiredClass: "mn-dir-icon",
  },
  {
    file: "screens/workspace-settings/broadcast-group.tsx",
    icon: "ChevronRightIcon",
    requiredClass: "mn-dir-icon",
  },
  {
    file: "project/style-element-row.tsx",
    icon: "ChevronRightIcon",
    requiredClass: "mn-tree-chevron",
  },
  {
    file: "screens/document/checks-section.tsx",
    icon: "ChevronRightIcon",
    requiredClass: "mn-tree-chevron",
  },
  {
    file: "screens/document/footnotes-section.tsx",
    icon: "ChevronRightIcon",
    requiredClass: "mn-tree-chevron",
  },
  {
    file: "screens/document/script-settings.tsx",
    icon: "ChevronRightIcon",
    requiredClass: "mn-tree-chevron",
  },
  {
    file: "screens/board/episode-header.tsx",
    icon: "ArrowUpRightIcon",
    requiredClass: "mn-dir-icon",
  },
  {
    file: "screens/board/board-card-menu.tsx",
    icon: "ArrowUpRightIcon",
    requiredClass: "mn-dir-icon",
  },
  {
    file: "screens/board/board-scene-peek.tsx",
    icon: "ArrowUpRightIcon",
    requiredClass: "mn-dir-icon",
  },
];

test("directional chevrons and arrows carry canonical RTL mirror classes while ListOrderedIcon is never mirrored", async () => {
  for (const spec of DIRECTIONAL_ICON_EXPECTATIONS) {
    const text = await Bun.file(join(WEB_SRC, spec.file)).text();
    const pattern = new RegExp(`<${spec.icon}\\b[^>]*${spec.requiredClass}`);
    expect(
      pattern.test(text),
      `${spec.file} <${spec.icon}> needs ${spec.requiredClass}`,
    ).toBe(true);
  }

  for (const file of [
    "rundown/rundown-states.tsx",
    "rundown/library-rundowns.tsx",
  ]) {
    const text = await Bun.file(join(WEB_SRC, file)).text();
    const tagMatch = /<ListOrderedIcon\b[^>]*>/.exec(text);
    expect(tagMatch).not.toBeNull();
    expect(tagMatch?.[0]).not.toContain("mn-dir-icon");
  }
});
