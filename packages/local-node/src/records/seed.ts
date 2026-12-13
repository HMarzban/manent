import type { NodeRecords } from "./ports.ts";

// Private keys distinguish an ordinary server from a demo with no seed yet.
// The UI must never receive these as a demo ID, and no demo can claim one.
const ORIGIN_PREFIX = "urn:manent:local-source:";

export function unseededSource(
  url: string,
  kind: "blank" | "ordinary",
): string {
  return ORIGIN_PREFIX + kind + ":" + new URL(url).origin;
}

export function privateSource(value: string): boolean {
  return value.startsWith(ORIGIN_PREFIX);
}

const visibleSeed = (source: string | null) =>
  source !== null && privateSource(source) ? null : source;

/**
 * A raw records store opens at its last source. At startup and on a mode
 * change the node explicitly starts or stops the active demo. Stopping it
 * clears the runtime identity only. Forgetting clears the source as well.
 */
export function demoSeed(
  read: () => string | null,
  write: (value: string | null) => void,
): Pick<NodeRecords, "seedId" | "sourceSeed" | "followSeed" | "setSeedId"> {
  let active = visibleSeed(read());
  let following = true;
  return {
    seedId: () => active,
    sourceSeed: read,
    followSeed(enabled) {
      following = enabled;
      active = enabled ? visibleSeed(read()) : null;
    },
    setSeedId(seedId) {
      write(seedId);
      active = following ? visibleSeed(seedId) : null;
    },
  };
}
