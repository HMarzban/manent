// "Export everything on this device…": asks the desktop shell for a folder, builds each project's zip sequentially
// through the one project archive writer, and writes each file via the local node's authenticated export route.
import { formatDate } from "@manent/ui";
import { discoverCachedProjects } from "../archive/backup-projects.ts";
import type { PartialBackup } from "../archive/backup-projects.ts";
import type { PersonServices } from "../services/ports.ts";
import type { DesktopHost } from "./host.ts";

const BASE64_CHUNK = 8192;
const noop = (): void => {};

type ExportEverythingOutcome =
  | PartialBackup
  | { readonly kind: "cancelled" }
  | {
      readonly kind: "exported";
      readonly count: number;
      readonly folder: string;
    }
  | { readonly kind: "refused" };

/** Subfolder name for an export at `at`: "Manent export 17 Nov 2026". */
function exportSubfolderName(
  at: number,
  formatDateFn: (at: number) => string = formatDate,
): string {
  const year = new Date(at).getFullYear();
  return `Manent export ${formatDateFn(at)} ${year}`;
}

function bytesToBase64(bytes: Uint8Array): string {
  if (typeof bytes.toBase64 === "function") return bytes.toBase64();
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += BASE64_CHUNK) {
    const chunk = bytes.subarray(offset, offset + BASE64_CHUNK);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

/** Asks the desktop shell for a destination folder; null when the person cancels or `signal` aborts. */
function chooseDirectory(
  host: DesktopHost,
  signal: AbortSignal,
): Promise<string | null> {
  if (signal.aborted) return Promise.resolve(null);
  return new Promise((resolve) => {
    let settled = false;
    let stopHearing: () => void = noop;
    const finish = (path: string | null): void => {
      if (settled) return;
      settled = true;
      stopHearing();
      signal.removeEventListener("abort", onAbort);
      resolve(path);
    };
    const onAbort = (): void => finish(null);
    signal.addEventListener("abort", onAbort, { once: true });
    stopHearing = host.onMessage((message) => {
      if (message.t === "directory_chosen") finish(message.path);
    });
    host.send({ v: 1, t: "choose_directory" });
  });
}

/**
 * Runs the "Export everything on this device…" flow: asks the shell for a folder, discovers every non-trashed
 * project on this device, builds one `.zip` archive at a time via `writeProjectArchive`, and posts each to
 * `POST /api/local/export-file`.
 */
export async function exportEverythingOnDevice(options: {
  readonly host: DesktopHost;
  readonly services: PersonServices;
  readonly token: string | null;
  readonly now: () => number;
  readonly signal: AbortSignal;
  readonly onCount: (count: number) => void;
  readonly formatDate?: (at: number) => string;
}): Promise<ExportEverythingOutcome> {
  const {
    host,
    services,
    token,
    now,
    signal,
    onCount,
    formatDate: formatDateFn = formatDate,
  } = options;
  const folder = await chooseDirectory(host, signal);
  if (folder === null || signal.aborted) return { kind: "cancelled" };
  try {
    const { projects, unreadableWorkspaceIds } = await discoverCachedProjects(
      services,
      "desktop",
    );
    if (projects.length === 0) return { kind: "refused" };
    onCount(projects.length);
    let subfolder = exportSubfolderName(now(), formatDateFn);
    const { writeProjectArchive } =
      await import("../archive/project-archive.ts");
    const { uniqueZipName } = await import("@manent/formats");
    const usedNames = new Set<string>();
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (token !== null) headers["Authorization"] = `Bearer ${token}`;
    let count = 0;
    for (const project of projects) {
      if (signal.aborted) return { kind: "cancelled" };
      try {
        const archive = await writeProjectArchive(
          services,
          project.firstDocId,
          now,
          project.workspaceId,
        );
        const name = uniqueZipName(archive.name, usedNames);
        const response = await fetch("/api/local/export-file", {
          method: "POST",
          headers,
          body: JSON.stringify({
            folder,
            subfolder,
            name,
            bytes: bytesToBase64(archive.bytes),
            ...(count === 0 ? { newExport: true } : {}),
          }),
        });
        if (!response.ok) continue;
        if (count === 0 && response.status === 200) {
          const reserved: unknown = await response.json();
          if (
            reserved === null ||
            typeof reserved !== "object" ||
            !("subfolder" in reserved) ||
            typeof reserved.subfolder !== "string"
          )
            return { kind: "refused" };
          subfolder = reserved.subfolder;
        }
        count++;
      } catch {
        // A project that cannot be read must not prevent the rest being saved.
        continue;
      }
    }
    if (count === 0) return { kind: "refused" };
    if (count !== projects.length || unreadableWorkspaceIds.length)
      return {
        kind: "partial",
        count,
        expected: projects.length,
        unreadableWorkspaces: unreadableWorkspaceIds.length,
      };
    return { kind: "exported", count, folder: subfolder };
  } catch {
    return { kind: "refused" };
  }
}
