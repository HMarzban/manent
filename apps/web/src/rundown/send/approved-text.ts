// The approved text of a rundown's stories, read once from its prompter feed for the Prompter text file.
import type { RundownForExport } from "@manent/formats";
import type { BlockJSON, RundownRowJSON } from "@manent/schema";
import type { PrompterHandle } from "@manent/sync-client";

const FEED_WAIT_MS = 8_000;

/** By row id, the blocks approved for the prompter. */
export type ApprovedBlocks = ReadonlyMap<string, readonly BlockJSON[]>;

/** The blocks `handle` holds once its feed is live; null when it is refused or silent for `FEED_WAIT_MS`. */
export function settledApprovedBlocks(
  handle: PrompterHandle,
  schedule: (fn: () => void, delayMs: number) => () => void,
): Promise<ApprovedBlocks | null> {
  return new Promise((resolve) => {
    const stops: (() => void)[] = [];
    const finish = (blocks: ApprovedBlocks | null): void => {
      for (const stop of stops.splice(0)) stop();
      handle.close();
      resolve(blocks);
    };
    const check = (): void => {
      const { feed } = handle.status.get();
      if (feed === "live") finish(handle.stories.get());
      else if (feed === "refused") finish(null);
    };
    stops.push(
      handle.status.subscribe(check),
      schedule(() => finish(null), FEED_WAIT_MS),
    );
    check();
  });
}

/** `rundown`, whose rows were built from `rows`, with each story's text replaced by its approved text or left out. */
export function withApprovedText(
  rundown: RundownForExport,
  rows: readonly RundownRowJSON[],
  approved: ApprovedBlocks,
): RundownForExport {
  return {
    ...rundown,
    rows: rundown.rows.map((row, index) => {
      const blocks = approved.get(rows[index]!.id);
      const story =
        row.story === null || blocks === undefined
          ? null
          : { ...row.story, blocks };
      return { ...row, story };
    }),
  };
}

/** How many of `rows` hold a story that was never approved. */
export function unapprovedCount(rows: readonly RundownRowJSON[]): number {
  return rows.filter(
    (row) =>
      row.kind === "script" && row.docId !== null && row.prompter === null,
  ).length;
}
