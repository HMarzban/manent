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
  waitReseed: () => Promise<void>;
}): NodeLocaleSeed {
  const { descriptors, storage, records, cloud, waitToken, waitReseed } =
    options;
  const byLocale = new Map(descriptors.map((d) => [d.locale, d]));
  const activated = new Set<string>();
  const inFlight = new Map<string, Promise<WorkspaceRef | null>>();

  const isMirrored = (workspaceId: string): boolean =>
    storage.directory.placeOf(indexDocId("workspace", workspaceId)) !== null;

  async function forwardEnsure(
    desc: LocaleWorkspaceDescriptor,
    userId: string,
  ): Promise<WorkspaceRef | null> {
    await waitReseed();
    if (records.demoDismissed()) return null;
    if (activated.has(desc.locale) || isMirrored(desc.id))
      return descriptorRef(desc);
    const token = await waitToken(userId);
    if (token === null) return null;
    try {
      const response = await cloud.forward(
        token,
        new Request(LOCALE_SEED_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ locale: desc.locale }),
        }),
      );
      if (!response.ok) return null;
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
      const pending = forwardEnsure(desc, userId).finally(() => {
        inFlight.delete(locale);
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
      activated.clear();
    },
  };
}
