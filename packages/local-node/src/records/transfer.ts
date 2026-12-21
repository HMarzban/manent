import type { Handoff, NodeRecords } from "./ports.ts";

/** Check the earlier row inside the same transaction as the new record. */
export function canStartHandoff(
  next: Handoff,
  transfer: Parameters<NodeRecords["startHandoff"]>[1],
  prior: Handoff | null,
  hasState: boolean,
): boolean {
  if (!transfer) return prior === null;
  if (
    hasState ||
    next.refused !== null ||
    (prior?.key ?? null) !== transfer.previousKey ||
    (prior !== null &&
      (prior.refused !== null ||
        prior.key === next.key ||
        prior.home !== next.home ||
        prior.kind !== next.kind ||
        prior.workspaceId !== next.workspaceId))
  )
    throw new RangeError(
      "the first transfer no longer matches the local record",
    );
  return true;
}
