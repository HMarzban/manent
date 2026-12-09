// Local-node lazy demo studio forwarding and offline workspace visibility (ADR 0098).
import type { DemoLocaleSeed } from "@manent/server-core";
import type { Storage } from "@manent/storage";
import { indexDocId } from "@manent/sync-protocol";
import type { WorkspaceRef } from "@manent/sync-protocol";
import type { NodeRecords } from "../records/ports.ts";
import type { CloudApi, LocaleWorkspaceDescriptor } from "./ports.ts";

export interface NodeLocaleSeed extends DemoLocaleSeed {
  /** Clears in-memory activation flags after a demo reset or Clean Workspace dismissal. */
  clear(): void;
}

const LOCALE_SEED_URL = "http://cloud/api/demo/locale-seed";

const isDescriptorMember = (
  desc: LocaleWorkspaceDescriptor,
  userId: string,
): boolean => desc.memberUserIds.includes(userId);

const descriptorRef = (desc: LocaleWorkspaceDescriptor): WorkspaceRef => ({
  id: desc.id,
  name: desc.name,
  seeding: null,
});

function readSeededWorkspaceId(body: unknown): string | null {
  if (typeof body !== "object" || body === null || !("workspaceId" in body))
    return null;
  return typeof body.workspaceId === "string" ? body.workspaceId : null;
}

/**
 * Forwards `POST /api/demo/locale-seed` to the cloud on demand and exposes activated or
 * locally mirrored locale workspaces through `/api/me?locale=` and `/api/search`.
 */
export function createNodeLocaleSeed(options: {
  descriptors: readonly LocaleWorkspaceDescriptor[];
  storage: Storage;
  records: Pick<NodeRecords, "demoDismissed">;
  cloud: Pick<CloudApi, "forward">;
  waitToken: (userId: string) => Promise<string | null>;
  reauthenticate?: (userId: string) => Promise<string | null>;
  waitReseed: () => Promise<void>;
}): NodeLocaleSeed {
  const {
    descriptors,
    storage,
    records,
    cloud,
    waitToken,
    reauthenticate,
    waitReseed,
  } = options;
  const byLocale = new Map(descriptors.map((d) => [d.locale, d]));
  const activated = new Set<string>();
  const inFlight = new Map<string, Promise<WorkspaceRef | null>>();
  let generation = 0;

  const isMirrored = (workspaceId: string): boolean =>
    storage.directory.placeOf(indexDocId("workspace", workspaceId)) !== null;

  const isStale = (started: number): boolean =>
    started !== generation || records.demoDismissed();

  async function forwardEnsure(
    desc: LocaleWorkspaceDescriptor,
    userId: string,
    started: number,
  ): Promise<WorkspaceRef | null> {
    await waitReseed();
    if (isStale(started)) return null;
    if (activated.has(desc.locale) || isMirrored(desc.id))
      return descriptorRef(desc);
    const token = await waitToken(userId);
    if (token === null || isStale(started)) return null;
    const post = (bearer: string): Promise<Response> =>
      cloud.forward(
        bearer,
        new Request(LOCALE_SEED_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ locale: desc.locale }),
        }),
      );
    try {
      let response = await post(token);
      if (
        response.status === 401 &&
        reauthenticate !== undefined &&
        !isStale(started)
      ) {
        const fresh = await reauthenticate(userId);
        if (fresh === null || isStale(started)) return null;
        response = await post(fresh);
      }
      if (response.status !== 200 || isStale(started)) return null;
      const body: unknown = await response.json();
      if (isStale(started) || readSeededWorkspaceId(body) !== desc.id)
        return null;
      activated.add(desc.locale);
      return descriptorRef(desc);
    } catch {
      // cloud unreachable while offline: return null cleanly so sign-in never fails
      return null;
    }
  }

  return {
    async ensure(locale, userId) {
      if (records.demoDismissed()) return null;
      const desc = byLocale.get(locale);
      if (desc === undefined || !isDescriptorMember(desc, userId)) return null;
      if (activated.has(locale) || isMirrored(desc.id))
        return descriptorRef(desc);
      const existing = inFlight.get(locale);
      if (existing !== undefined) return existing;
      const started = generation;
      let pending!: Promise<WorkspaceRef | null>;
      pending = forwardEnsure(desc, userId, started).finally(() => {
        if (inFlight.get(locale) === pending) inFlight.delete(locale);
      });
      inFlight.set(locale, pending);
      return pending;
    },
    workspaceOf(userId, locale) {
      if (records.demoDismissed()) return null;
      const desc = byLocale.get(locale);
      if (desc === undefined || !isDescriptorMember(desc, userId)) return null;
      return activated.has(locale) || isMirrored(desc.id)
        ? descriptorRef(desc)
        : null;
    },
    seededWorkspaceIds(userId) {
      if (records.demoDismissed()) return [];
      return descriptors
        .filter(
          (desc) =>
            isDescriptorMember(desc, userId) &&
            (activated.has(desc.locale) || isMirrored(desc.id)),
        )
        .map((desc) => desc.id);
    },
    clear() {
      generation += 1;
      activated.clear();
      inFlight.clear();
    },
  };
}
