import { expect, test } from "bun:test";
import { createDoc } from "@manent/crdt";
import type { DocHandle } from "@manent/sync-client";
import type { ImportedProject } from "../src/services/ports.ts";
import { startImported } from "../src/services/sync/create-script.ts";
import { fakeHandle } from "./sync.fixtures.ts";

function recordingHandle(docId: string): {
  readonly handle: DocHandle;
  readonly written: Map<string, unknown>;
} {
  const written = new Map<string, unknown>();
  const base = fakeHandle(docId, createDoc());
  const handle: DocHandle = {
    ...base,
    setSetting(key, value) {
      written.set(key, value);
    },
  };
  return { handle, written };
}

function importedSample(direction?: "ltr" | "rtl"): ImportedProject {
  return {
    title: "ليلة هادئة",
    script: {
      from: "docx",
      format: "screenplay",
      ...(direction === undefined ? {} : { direction }),
      title: "ليلة هادئة",
      paper: "a4",
      blocks: [
        {
          type: "block",
          attrs: { id: "blk-1", type: "scene_heading" },
          content: [{ type: "text", text: "داخلي. مكتب - ليل" }],
        },
      ],
      notes: [],
      production: null,
      kept: [],
      coloursMapped: 0,
      unread: [],
    },
    record: {
      v: 1,
      from: "docx",
      title: "ليلة هادئة",
      fileName: "arabic.docx",
      fileSha256: "a".repeat(64),
      importedAt: 1_700_000_000_000,
      importedByUserId: "dana",
      counts: { pages: 1, scenes: 1, notes: 0 },
      overflowing: [],
      coloursMapped: 0,
      kept: [],
      unread: [],
      production: null,
      lockKey: null,
    },
  };
}

test("startImported sets script.direction to rtl when imported script carries direction rtl", () => {
  const rtl = recordingHandle("doc-rtl");
  startImported(rtl.handle, importedSample("rtl"), "ar-AE", "screenplay");
  expect(rtl.written.get("script.direction")).toBe("rtl");
  expect(rtl.written.get("script.paper")).toBe("a4");

  const ltr = recordingHandle("doc-ltr");
  startImported(ltr.handle, importedSample("ltr"), "en-GB", "screenplay");
  expect(ltr.written.has("script.direction")).toBe(false);

  const plain = recordingHandle("doc-default");
  startImported(plain.handle, importedSample(), "en-GB", "screenplay");
  expect(plain.written.has("script.direction")).toBe(false);
});
