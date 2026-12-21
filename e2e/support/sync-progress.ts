import { localDatabaseName } from "@manent/client-web";
import type { Page } from "@playwright/test";

/** Inspect the affected document only after an assertion fails. Omit text, IDs and request bodies. */
async function readProgress(page: Page, userId: string, id: string) {
  const recentPosts = (await page.requests())
    .filter(
      (request) =>
        request.url().endsWith("/api/docs") &&
        request.postDataJSON()?.docId === id,
    )
    .map(
      (request) =>
        request.existingResponse()?.status() ??
        (request.failure() ? "interrupted" : "pending"),
    );
  const progress = await page.evaluate(
    ({ name, docId }) => {
      const sync: unknown = Reflect.get(
        Object(Reflect.get(window, "__manent")),
        "sync",
      );
      const sockets = Reflect.get(Object(sync), "connections")?.();
      return new Promise((resolve) => {
        const open = indexedDB.open(name);
        const unavailable = () => resolve({ sockets, stored: "unavailable" });
        open.addEventListener("upgradeneeded", () => open.transaction?.abort());
        open.addEventListener("blocked", unavailable);
        open.addEventListener("error", unavailable);
        open.addEventListener("success", () => {
          const db = open.result;
          if (!db.objectStoreNames.contains("meta")) {
            db.close();
            return resolve({ sockets, stored: "absent" });
          }
          const read = db.transaction("meta").objectStore("meta").get(docId);
          db.close();
          read.addEventListener("error", unavailable);
          read.addEventListener("success", () => {
            if (!read.result) return resolve({ sockets, stored: "absent" });
            const {
              generation,
              neverSynced,
              lastServerSeq,
              waitingCount,
              lastSyncedAt,
            } = read.result;
            resolve({
              sockets,
              generation,
              neverSynced,
              lastServerSeq,
              waitingCount,
              sinceSyncMs:
                lastSyncedAt == null ? null : Date.now() - lastSyncedAt,
            });
          });
        });
      });
    },
    { name: localDatabaseName(userId), docId: id },
  );

  return { recentPosts, progress };
}

/** The diagnostic read must never hide the assertion or hang on a blocked database. */
export async function syncProgress(page: Page, userId: string, id: string) {
  const limit = Promise.withResolvers<null>();
  const timer = setTimeout(() => limit.resolve(null), 500);
  try {
    return await Promise.race([
      readProgress(page, userId, id).catch(() => null),
      limit.promise,
    ]);
  } finally {
    clearTimeout(timer);
  }
}

export async function withSyncProgress(
  page: Page,
  userId: string,
  assertion: Promise<void>,
): Promise<void> {
  try {
    await assertion;
  } catch (cause) {
    const id = new URL(page.url()).pathname.split("/")[2];
    if (id)
      console.error(
        "Script sync",
        JSON.stringify(await syncProgress(page, userId, id)),
      );
    throw cause;
  }
}
