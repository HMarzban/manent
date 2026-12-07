// What the seed writes of a rundown: the rundown itself, and its stories.
import type { AnySeedWorkspaceId } from "../../locales/types.ts";

export interface SeedRundowns {
  /**
   * POST /api/docs with kind `rundown`, then the rundown's fields, and its entry in the workspace's index with its
   * `airDate`. `airAt` and `targetMs` are milliseconds.
   */
  create(
    userId: string,
    rundown: {
      docId: string;
      workspaceId: AnySeedWorkspaceId;
      home: string;
      airDate: string;
      airAt: number | null;
      targetMs: number | null;
    },
  ): Promise<void>;
  /** Sets `rundownId` on the index entries of `storyDocIds`. */
  link(
    userId: string,
    workspaceId: AnySeedWorkspaceId,
    link: { rundownId: string; storyDocIds: readonly string[] },
  ): Promise<void>;
}
