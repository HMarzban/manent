import { expect, test } from "bun:test";
import { join } from "node:path";
import type { BlockJSON } from "@manent/schema";

test("a direct upgrade is manual, read-only and uses the two real installers on all systems", async () => {
  const workflow = Bun.YAML.parse(
    await Bun.file(
      join(import.meta.dir, "../../.github/workflows/upgrade.yml"),
    ).text(),
  ) as {
    on: Record<string, unknown>;
    permissions: Record<string, string>;
    jobs: {
      upgrade: {
        strategy: { matrix: { include: { os: string }[] } };
        steps: { name?: string; uses?: string; run?: string; if?: string }[];
      };
    };
  };
  expect(Object.keys(workflow.on)).toEqual(["workflow_dispatch"]);
  expect(workflow.permissions).toEqual({ contents: "read", actions: "read" });
  const job = workflow.jobs.upgrade;
  expect(job.strategy.matrix.include.map((row) => row.os)).toEqual([
    "macos-26",
    "windows-2025",
    "ubuntu-24.04",
  ]);
  const steps = job.steps;
  const build = steps.find((s) => s.name === "Build the candidate from source");
  expect(build?.if).toBe("inputs.rehearsal == 'source'");
  expect(build?.run).toContain(
    'bun run desktop:build --channel stable --version "$CANDIDATE"',
  );
  expect(steps.find((s) => s.name === "Verify the installers")?.run).toContain(
    'test "$SOURCE_SHA" = "$GITHUB_SHA"',
  );
  const verify = steps.find((s) => s.name === "Verify the installers")?.run;
  expect(verify).toContain("gh release download channel-stable");
  expect(steps.find((s) => s.name === "Install the candidate")?.if).toBe(
    "inputs.rehearsal != 'published' && inputs.rehearsal != 'automatic'",
  );

  expect(steps.at(-1)?.run).toContain("Database has closed");

  expect(
    steps
      .filter(
        (step) =>
          step.uses === "./.github/actions/install-desktop" ||
          step.run?.includes("tools/check-upgrade.ts"),
      )
      .map((step) => step.name),
  ).toEqual([
    "Install the public version",
    "Edit offline",
    "Install the candidate",
    "Check the upgraded profile",
  ]);
});

test("the upgrade compares complete ordered blocks including identity, edits and formatting", async () => {
  const { checkBlocks } = await import("../check-upgrade.ts");
  const first: BlockJSON = {
    type: "block",
    attrs: { id: "a", type: "action" },
    content: [{ type: "text", text: "One." }],
  };
  const next: BlockJSON = {
    type: "block",
    attrs: { id: "b", type: "action" },
    content: [{ type: "text", text: "Two." }],
  };
  const expected = [first, next];
  expect(() => checkBlocks(structuredClone(expected), expected)).not.toThrow();
  for (const changed of [
    [first],
    [first, next, next],
    [next, first],
    [{ ...first, attrs: next.attrs }, next],
    [
      first,
      { ...next, content: [{ type: "text" as const, text: "Two. extra" }] },
    ],
    [
      first,
      {
        ...next,
        content: [
          { type: "text" as const, text: "Two.", marks: [{ type: "bold" }] },
        ],
      },
    ],
  ]) {
    expect(() => checkBlocks(changed, expected)).toThrow();
  }
});

test("the staged and installed build must match the public Stable manifest", async () => {
  const { checkBuild } = await import("../check-upgrade.ts");
  const target = {
    identifier: "app.manent.desktop",
    channel: "stable",
    version: "0.1.2",
    hash: "live",
  };
  expect(() => checkBuild({ ...target }, target)).not.toThrow();
  for (const key of Object.keys(target)) {
    expect(() =>
      checkBuild({ ...target, [key]: "different" }, target),
    ).toThrow();
  }
});
