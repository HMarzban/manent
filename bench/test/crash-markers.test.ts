import { expect, test } from "bun:test";
import type { BlockJSON } from "@manent/schema";
import { createCrashReport } from "../server/durability.bench.ts";

const block = (text: string): BlockJSON => ({
  type: "block",
  attrs: { type: "action", id: "b000000000000001" },
  content: [{ type: "text", text }],
});

test("each restart checks complete marker lines and a later read cannot clear a miss", () => {
  const report = createCrashReport("standard");
  const markers = Array.from({ length: 17 }, (_, i) => "dana " + i);
  const whole = [block(markers.slice(0, 16).join("\n")), block(markers[16]!)];
  const missing = [block(markers.filter((s) => s !== "dana 1").join("\n"))];
  report.record(markers, whole);
  report.record(markers, missing);
  report.record(markers, missing);
  report.record(markers, whole);
  expect(
    Object.fromEntries(report.measurements().map((m) => [m.metric, m.samples])),
  ).toEqual({
    acked_lost: [1],
    marker_lines_per_block: [16],
    kill_acknowledged: [17, 17, 17, 17],
    kill_missing: [0, 1, 1, 0],
  });
  expect(report.linesPerBlock).toBe(16);
  expect(JSON.stringify(report.measurements())).not.toContain("dana");
});

for (const mode of ["quick", "full"] as const)
  test(`${mode} keeps one block per marker for the crash control`, () => {
    const report = createCrashReport(mode);
    const values = ["first", "second"];
    report.record(values, values.map(block));
    report.record(values, [block(values.join("\n"))]);
    expect(report.linesPerBlock).toBe(1);
    expect(
      Object.fromEntries(
        report.measurements().map((m) => [m.metric, m.samples]),
      ),
    ).toEqual({
      acked_lost: [2],
      marker_lines_per_block: [1],
      kill_acknowledged: [2, 2],
      kill_missing: [0, 2],
    });
  });
