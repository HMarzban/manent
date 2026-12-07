// Pure helper computing the compare-mode note for a historical script version.
import { ENGINE_VERSION, engineFor } from "@manent/pagination";
import { compareModeOf } from "@manent/revisions";
import { SCHEMA_VERSION } from "@manent/schema";
import type { VersionContent } from "@manent/sync-protocol";
import { HISTORY_WORDS } from "@manent/ui";
import type { UiWordTables } from "@manent/ui";
import { livePagination } from "../../editor-host/live-editor.ts";

/** The header's line: why the changes are shown by text and element only, when they are. */
export function noteOf(
  content: VersionContent,
  docId: string,
  words: UiWordTables["history"] = HISTORY_WORDS,
): string | null {
  if (engineFor(content.engineVersion ?? ENGINE_VERSION) === null)
    return words.compareNewer;
  const { note } = compareModeOf(content, {
    schemaVersion: SCHEMA_VERSION,
    engineVersion: livePagination(docId)?.engineVersion ?? ENGINE_VERSION,
  });
  if (note === null) return null;
  return note === "newer" ? words.compareNewer : words.compareEngines;
}
