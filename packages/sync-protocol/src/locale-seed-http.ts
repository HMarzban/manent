// Additive HTTP shapes for lazy multilingual demo studio seeding (ADR 0098).
import type { WorkspaceRef } from "./http.ts";

/** Body of POST /api/demo/locale-seed. */
export interface LocaleSeedRequest {
  locale: string;
}

/** Answer of POST /api/demo/locale-seed: workspace and workspaceId are null for non-seeded locales or non-members. */
export interface LocaleSeedResponse {
  ok: true;
  ready: true;
  workspaceId: string | null;
  workspace: WorkspaceRef | null;
}
