import { expect, test } from "bun:test";
import { join } from "node:path";

const uiRoot = join(import.meta.dir, "..");

test("theme.css uses live RTL selectors for Select indicator and Tooltip arrow with zero dead stock slots", async () => {
  const css = await Bun.file(join(uiRoot, "src/theme.css")).text();

  // Dead slots that stock/select.tsx and stock/tooltip.tsx never render must not exist.
  expect(css).not.toContain('[data-slot="select-item-indicator"]');
  expect(css).not.toContain('[data-slot="tooltip-arrow"]');

  // Live Select checkmark override targets the rendered indicator span in stock/select.tsx.
  expect(css).toContain(
    ':dir(rtl) [data-slot="select-item"] > span:last-child',
  );

  // Live Tooltip arrow overrides target Base UI's rendered arrow element carrying data-side.
  expect(css).toMatch(
    /:dir\(rtl\)\s+\[data-slot="tooltip-content"\]\s*>\s*\[data-side="inline-end"\]\s*\{\s*left:\s*auto;\s*right:\s*-0\.25rem;\s*\}/,
  );
  expect(css).toMatch(
    /:dir\(rtl\)\s+\[data-slot="tooltip-content"\]\s*>\s*\[data-side="inline-start"\]\s*\{\s*right:\s*auto;\s*left:\s*-0\.25rem;\s*\}/,
  );
});

test("command-menu.tsx imports DropdownMenuSubContent from stock-rtl so submenus flip in RTL", async () => {
  const src = await Bun.file(
    join(uiRoot, "src/commands-react/command-menu.tsx"),
  ).text();
  const rtlSrc = await Bun.file(
    join(uiRoot, "src/components/stock-rtl/wrappers.tsx"),
  ).text();

  expect(src).toMatch(
    /import\s*\{[^}]*\bDropdownMenuSubContent\b[^}]*\}\s*from\s*"\.\.\/components\/stock-rtl\/index\.ts"/,
  );
  expect(src).not.toMatch(
    /import\s*\{[^}]*\bDropdownMenuSubContent\b[^}]*\}\s*from\s*"\.\.\/components\/stock\/dropdown-menu\.tsx"/,
  );
  expect(rtlSrc).toContain(
    'export function DropdownMenuSubContent({\n  side = "inline-end",',
  );
});
