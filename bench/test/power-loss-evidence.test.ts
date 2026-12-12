import { expect, test } from "bun:test";
import { createCutReport } from "../server/power-loss/report.ts";

test("recovery reports each cut, and a late or repeated miss cannot erase or inflate the loss union", () => {
  const report = createCutReport();
  const writers = { maxServerSeq: 2, rejected: 0, recovered: 0 };
  const first = ["private marker 1", "private marker 2"];
  report.record(first, new Set([first[0]!]), writers);
  writers.maxServerSeq = 3;
  writers.rejected = 1;
  writers.recovered = 1;
  report.record(
    [...first, "private marker 3"],
    new Set(["private marker 3"]),
    writers,
  );
  report.record(first, new Set(first), writers);
  const data = report.measurements();
  expect(data).toEqual([
    { metric: "acked_lost", unit: "count", samples: [2] },
    { metric: "cut_acknowledged", unit: "count", samples: [2, 3, 2] },
    { metric: "cut_missing", unit: "count", samples: [1, 2, 0] },
    { metric: "cut_distinct_lines", unit: "count", samples: [1, 1, 2] },
    { metric: "cut_max_server_seq", unit: "count", samples: [2, 3, 3] },
    { metric: "cut_rejections", unit: "count", samples: [0, 1, 1] },
    { metric: "cut_recovered", unit: "count", samples: [0, 1, 1] },
  ]);
  expect(JSON.stringify(data)).not.toContain("private marker");
});
