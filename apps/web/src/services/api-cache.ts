// Lightweight in-flight and short-TTL deduplication for hot API calls (`me`, `role`, `people`, `describe`),
// scoped per PersonServices / bearer token so sign-out, person switch, or fresh mounts never serve stale data.
import type { DocSummary, SyncClient } from "@manent/sync-client";
import type { DocRole } from "@manent/sync-protocol";
import type { Api, MeResult } from "../api.ts";
import type { PersonServices } from "./ports.ts";

const SHORT_TTL_MS = 2_000;

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

interface RouteHandoff {
  inFlight: Promise<MeResult> | null;
  handed: CacheEntry<MeResult> | null;
}

interface TokenBucket<T> {
  inFlight: Map<string, Promise<T>>;
  cached: Map<string, CacheEntry<T>>;
}

const routeMeByApi = new WeakMap<Api, Map<string, RouteHandoff>>();
const localeSeededByApi = new WeakMap<Api, Set<(locale: string) => void>>();
const tokenClearers = new Set<(key: string) => void>();
const metaByServices = new WeakMap<
  PersonServices,
  {
    storage: Storage | null;
    client: Promise<SyncClient>;
    scan: Promise<readonly DocSummary[]> | null;
    role?: Api["role"];
  }
>();

const tokenKey = (token: string | null): string => token ?? "";
const localeKeyOf = (locale?: string | null): string =>
  locale !== undefined && locale !== null && locale !== "" && locale !== "en"
    ? locale
    : "";
const meSlotKey = (token: string | null, locale?: string | null): string =>
  `${tokenKey(token)}\0${localeKeyOf(locale)}`;

function handoffOf(
  api: Api,
  token: string | null,
  locale?: string | null,
): RouteHandoff {
  let bySlot = routeMeByApi.get(api);
  if (bySlot === undefined) {
    bySlot = new Map();
    routeMeByApi.set(api, bySlot);
  }
  const key = meSlotKey(token, locale);
  let slot = bySlot.get(key);
  if (slot === undefined) {
    slot = { inFlight: null, handed: null };
    bySlot.set(key, slot);
  }
  return slot;
}

const isSeedingMe = (result: MeResult): boolean =>
  result.ok && result.me.workspaces.some((w) => w.seeding?.failed === false);

/**
 * Calls `api.me()` from a route `beforeLoad` guard and hands off the settled answer once to the screen that mounts
 * right after, preventing duplicate back-to-back `GET /api/me` requests without leaking across later mounts.
 */
export function routeConfirmMe(
  api: Api,
  token: string | null,
  locale?: string | null,
): Promise<MeResult> {
  const normalizedLocale = localeKeyOf(locale);
  const slot = handoffOf(api, token, normalizedLocale);
  if (slot.inFlight !== null) return slot.inFlight;
  const req =
    normalizedLocale !== "" ? { token, locale: normalizedLocale } : { token };
  const pending = api.me(req).then(
    (result) => {
      if (slot.inFlight === pending) slot.inFlight = null;
      if (result.ok && !isSeedingMe(result)) {
        slot.handed = { value: result, expiresAt: Date.now() + SHORT_TTL_MS };
      }
      return result;
    },
    (error: unknown) => {
      if (slot.inFlight === pending) slot.inFlight = null;
      throw error;
    },
  );
  slot.inFlight = pending;
  return pending;
}

/**
 * Wraps `api` for one `PersonServices` instance: concurrent and short-TTL calls to `me()` and `role(docId)` coalesce
 * into one request per locale, consuming any in-flight or just-finished route `beforeLoad` `me()` handoff once.
 */
export function createCachedApi(
  api: Api,
  options: { token: string | null; getLocale?: () => string | null },
): Api {
  const { token, getLocale } = options;
  const meInFlight = new Map<string, Promise<MeResult>>();
  const meCached = new Map<string, CacheEntry<MeResult>>();
  const roleInFlight = new Map<string, Promise<DocRole | null>>();
  const roleCached = new Map<string, CacheEntry<DocRole>>();

  const cachedApi: Api = {
    ...api,
    me(reqOptions) {
      const effectiveLocale =
        reqOptions?.locale !== undefined
          ? reqOptions.locale
          : (getLocale?.() ?? null);
      const locKey = localeKeyOf(effectiveLocale);
      const now = Date.now();
      const cached = meCached.get(locKey);
      if (cached !== undefined && cached.expiresAt > now)
        return Promise.resolve(cached.value);
      const existing = meInFlight.get(locKey);
      if (existing !== undefined) return existing;
      const slot = routeMeByApi.get(api)?.get(meSlotKey(token, locKey));
      if (slot?.handed !== null && slot?.handed !== undefined) {
        const { value, expiresAt } = slot.handed;
        slot.handed = null;
        if (expiresAt > now) {
          meCached.set(locKey, { value, expiresAt });
          return Promise.resolve(value);
        }
      }
      if (slot?.inFlight !== null && slot?.inFlight !== undefined) {
        const joined = slot.inFlight
          .then((result) => {
            if (slot.handed?.value === result) slot.handed = null;
            if (result.ok && !isSeedingMe(result))
              meCached.set(locKey, {
                value: result,
                expiresAt: Date.now() + SHORT_TTL_MS,
              });
            return result;
          })
          .finally(() => {
            if (meInFlight.get(locKey) === joined) meInFlight.delete(locKey);
          });
        meInFlight.set(locKey, joined);
        return joined;
      }
      const req = locKey !== "" ? { token, locale: locKey } : { token };
      const pending = api.me(req).then(
        (result) => {
          if (meInFlight.get(locKey) === pending) meInFlight.delete(locKey);
          if (result.ok && !isSeedingMe(result))
            meCached.set(locKey, {
              value: result,
              expiresAt: Date.now() + SHORT_TTL_MS,
            });
          return result;
        },
        (error: unknown) => {
          if (meInFlight.get(locKey) === pending) meInFlight.delete(locKey);
          throw error;
        },
      );
      meInFlight.set(locKey, pending);
      return pending;
    },
    ...(api.ensureDemoLocaleSeed === undefined
      ? {}
      : {
          async ensureDemoLocaleSeed(locale, reqOptions) {
            const result = await api.ensureDemoLocaleSeed!(locale, reqOptions);
            if (result.ok) {
              meCached.clear();
              invalidateApiCache({ api, token });
              const listeners = localeSeededByApi.get(cachedApi);
              if (listeners !== undefined) {
                for (const listener of listeners) listener(locale);
              }
            }
            return result;
          },
        }),
    role(docId) {
      const now = Date.now();
      const cached = roleCached.get(docId);
      if (cached !== undefined && cached.expiresAt > now)
        return Promise.resolve(cached.value);
      const existing = roleInFlight.get(docId);
      if (existing !== undefined) return existing;
      const pending = api.role(docId).then(
        (role) => {
          if (roleInFlight.get(docId) === pending) roleInFlight.delete(docId);
          if (role !== null)
            roleCached.set(docId, {
              value: role,
              expiresAt: Date.now() + SHORT_TTL_MS,
            });
          return role;
        },
        (error: unknown) => {
          if (roleInFlight.get(docId) === pending) roleInFlight.delete(docId);
          throw error;
        },
      );
      roleInFlight.set(docId, pending);
      return pending;
    },
  };
  return cachedApi;
}

/** Subscribes to successful `ensureDemoLocaleSeed(locale)` calls made through a cached `api`. */
export function subscribeLocaleSeeded(
  api: Api,
  listener: (locale: string) => void,
): () => void {
  let listeners = localeSeededByApi.get(api);
  if (listeners === undefined) {
    listeners = new Set();
    localeSeededByApi.set(api, listeners);
  }
  listeners.add(listener);
  return () => {
    listeners?.delete(listener);
  };
}

export type DocRequestDeduper<T> = (
  key: string,
  token: string | null,
  run: () => Promise<T>,
  shouldCache: (value: T) => boolean,
) => Promise<T>;

/** Creates a typed token-scoped request deduper cleared automatically on `invalidateApiCache`. */
export function createDocRequestDeduper<T>(): DocRequestDeduper<T> {
  const byToken = new Map<string, TokenBucket<T>>();
  tokenClearers.add((key) => {
    byToken.delete(key);
  });
  return (key, token, run, shouldCache) => {
    const tKey = tokenKey(token);
    let bucket = byToken.get(tKey);
    if (bucket === undefined) {
      bucket = { inFlight: new Map(), cached: new Map() };
      byToken.set(tKey, bucket);
    }
    const now = Date.now();
    const cached = bucket.cached.get(key);
    if (cached !== undefined && cached.expiresAt > now)
      return Promise.resolve(cached.value);
    const existing = bucket.inFlight.get(key);
    if (existing !== undefined) return existing;
    const pending = run().then(
      (value) => {
        if (bucket.inFlight.get(key) === pending) bucket.inFlight.delete(key);
        if (shouldCache(value))
          bucket.cached.set(key, {
            value,
            expiresAt: Date.now() + SHORT_TTL_MS,
          });
        return value;
      },
      (error: unknown) => {
        if (bucket.inFlight.get(key) === pending) bucket.inFlight.delete(key);
        throw error;
      },
    );
    bucket.inFlight.set(key, pending);
    return pending;
  };
}

/** Clears cached API entries for a token (on sign-out or person switch). */
export function invalidateApiCache(options: {
  api?: Api;
  token?: string | null;
}): void {
  const { api, token } = options;
  if (api !== undefined && token !== undefined) {
    const bySlot = routeMeByApi.get(api);
    if (bySlot !== undefined) {
      const prefix = `${tokenKey(token)}\0`;
      for (const slotKey of bySlot.keys()) {
        if (slotKey.startsWith(prefix)) bySlot.delete(slotKey);
      }
    }
  }
  if (token !== undefined) {
    const key = tokenKey(token);
    for (const clear of tokenClearers) clear(key);
  }
}

/** Associates `services` with its storage and sync client for lightweight reads without widening `PersonServices`. */
export function registerServicesMeta(
  services: PersonServices,
  meta: {
    storage: Storage | null;
    client: Promise<SyncClient>;
    role?: Api["role"];
  },
): void {
  metaByServices.set(services, { ...meta, scan: null });
}

/** An absent workspace needs a current role, even on an immediate return to the same address. */
export function unlistedRole(
  services: PersonServices,
  index: string,
): Promise<DocRole | null> {
  return (
    metaByServices.get(services)?.role?.(index) ?? services.api.role(index)
  );
}

export function storageOfServices(services: PersonServices): Storage | null {
  return metaByServices.get(services)?.storage ?? null;
}

/** Reads lightweight document summaries from the underlying sync client when available; null for synthetic mocks. */
export async function summariesOfServices(
  services: PersonServices,
): Promise<readonly DocSummary[] | null> {
  const meta = metaByServices.get(services);
  if (meta === undefined) return null;
  // A single Library draw can notify every episode row twice. Share only
  // requests made before the scan starts so later changes get a fresh read.
  try {
    meta.scan ??= meta.client.then((client) => {
      meta.scan = null;
      return client.documents();
    });
    return await meta.scan;
  } catch {
    return null;
  }
}
