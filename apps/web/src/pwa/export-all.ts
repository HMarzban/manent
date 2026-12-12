// Bundle this person's readable script projects and report omissions in the browser backup.
import { formatDate } from "@manent/ui";
import type { WrittenFile } from "../send/script-file.ts";
import type { PersonServices } from "../services/ports.ts";
import { discoverCachedProjects } from "../archive/backup-projects.ts";
import type { PartialBackup } from "../archive/backup-projects.ts";
const ZIP_EXTENSION = ".zip";
const UTF8_FLAG = 0x0800;

export type BrowserBackupOutcome =
  | PartialBackup
  | { readonly kind: "exported"; readonly count: number; readonly name: string }
  | { readonly kind: "empty" }
  | { readonly kind: "refused" };

interface ZipEntry {
  readonly name: string;
  readonly bytes: Uint8Array;
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let k = 0; k < 8; k += 1)
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1)
    crc = CRC_TABLE[(crc ^ bytes[i]!) & 0xff]! ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function dosTimestamp(at: number): {
  readonly time: number;
  readonly date: number;
} {
  const d = new Date(at);
  const year = Math.max(1980, Math.min(2107, d.getFullYear()));
  const date = ((year - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  const time =
    (d.getHours() << 11) |
    (d.getMinutes() << 5) |
    Math.floor(d.getSeconds() / 2);
  return { time, date };
}

/** Builds a valid STORE (uncompressed) ZIP archive from `entries`, ideal for bundling compressed project zips offline. */
export function buildStoreZip(
  entries: readonly ZipEntry[],
  at: number,
): Uint8Array<ArrayBuffer> {
  const encoder = new TextEncoder();
  const { time, date } = dosTimestamp(at);
  const prepared = entries.map((entry) => ({
    nameBytes: encoder.encode(entry.name),
    data: entry.bytes,
    crc: crc32(entry.bytes),
    offset: 0,
  }));

  let localSize = 0;
  let centralSize = 0;
  for (const item of prepared) {
    item.offset = localSize;
    localSize += 30 + item.nameBytes.length + item.data.length;
    centralSize += 46 + item.nameBytes.length;
  }
  const totalSize = localSize + centralSize + 22;
  const out = new Uint8Array(new ArrayBuffer(totalSize));
  const view = new DataView(out.buffer);

  let pos = 0;
  for (const item of prepared) {
    view.setUint32(pos, 0x04034b50, true);
    view.setUint16(pos + 4, 20, true);
    view.setUint16(pos + 6, UTF8_FLAG, true);
    view.setUint16(pos + 8, 0, true);
    view.setUint16(pos + 10, time, true);
    view.setUint16(pos + 12, date, true);
    view.setUint32(pos + 14, item.crc, true);
    view.setUint32(pos + 18, item.data.length, true);
    view.setUint32(pos + 22, item.data.length, true);
    view.setUint16(pos + 26, item.nameBytes.length, true);
    view.setUint16(pos + 28, 0, true);
    pos += 30;
    out.set(item.nameBytes, pos);
    pos += item.nameBytes.length;
    out.set(item.data, pos);
    pos += item.data.length;
  }

  const centralOffset = pos;
  for (const item of prepared) {
    view.setUint32(pos, 0x02014b50, true);
    view.setUint16(pos + 4, 20, true);
    view.setUint16(pos + 6, 20, true);
    view.setUint16(pos + 8, UTF8_FLAG, true);
    view.setUint16(pos + 10, 0, true);
    view.setUint16(pos + 12, time, true);
    view.setUint16(pos + 14, date, true);
    view.setUint32(pos + 16, item.crc, true);
    view.setUint32(pos + 20, item.data.length, true);
    view.setUint32(pos + 24, item.data.length, true);
    view.setUint16(pos + 28, item.nameBytes.length, true);
    view.setUint16(pos + 30, 0, true);
    view.setUint16(pos + 32, 0, true);
    view.setUint16(pos + 34, 0, true);
    view.setUint16(pos + 36, 0, true);
    view.setUint32(pos + 38, 0, true);
    view.setUint32(pos + 42, item.offset, true);
    pos += 46;
    out.set(item.nameBytes, pos);
    pos += item.nameBytes.length;
  }

  view.setUint32(pos, 0x06054b50, true);
  view.setUint16(pos + 4, 0, true);
  view.setUint16(pos + 6, 0, true);
  view.setUint16(pos + 8, prepared.length, true);
  view.setUint16(pos + 10, prepared.length, true);
  view.setUint32(pos + 12, centralSize, true);
  view.setUint32(pos + 16, centralOffset, true);
  view.setUint16(pos + 20, 0, true);

  return out;
}

function backupFileName(at: number): string {
  const year = new Date(at).getFullYear();
  return `Manent export ${formatDate(at)} ${year}${ZIP_EXTENSION}`;
}

/**
 * Zips saved scripts, available named drafts and cached images, with a manifest of the result.
 * Lazily imports project archive and download helpers so `@manent/formats` stays out of the entry chunk.
 */
export async function backupEverythingInBrowser(options: {
  readonly services: PersonServices;
  readonly now: () => number;
  readonly onCount?: (count: number) => void;
  readonly writeProject?: (
    services: PersonServices,
    docId: string,
    now: () => number,
    workspaceId: string | null,
  ) => Promise<WrittenFile>;
  readonly download?: (
    bytes: Uint8Array<ArrayBuffer>,
    name: string,
    type: string,
  ) => void;
}): Promise<BrowserBackupOutcome> {
  const { services, now, onCount } = options;
  try {
    const { projects, unreadableWorkspaceIds } = await discoverCachedProjects(
      services,
      "browser",
    );
    const expected = projects.length;
    const omittedProjectIds: string[] = [];
    if (expected === 0)
      return unreadableWorkspaceIds.length
        ? { kind: "refused" }
        : { kind: "empty" };
    onCount?.(projects.length);
    const writeProject =
      options.writeProject ??
      (await import("../archive/project-archive.ts")).writeProjectArchive;
    const download =
      options.download ?? (await import("../send/script-file.ts")).save;
    const { uniqueZipName } = await import("@manent/formats");
    const usedNames = new Set<string>(["manifest.json"]);
    const entries: ZipEntry[] = [];
    const manifestProjects: {
      readonly projectId: string;
      readonly file: string;
      readonly byteLength: number;
    }[] = [];
    for (const project of projects) {
      let archive: WrittenFile;
      try {
        archive = await writeProject(
          services,
          project.firstDocId,
          now,
          project.workspaceId,
        );
      } catch {
        omittedProjectIds.push(project.projectId);
        continue;
      }
      const file = uniqueZipName(archive.name, usedNames);
      entries.push({ name: file, bytes: archive.bytes });
      manifestProjects.push({
        projectId: project.projectId,
        file,
        byteLength: archive.bytes.byteLength,
      });
    }
    if (entries.length === 0) return { kind: "refused" };
    const exportedAt = now();
    const manifestBytes = new TextEncoder().encode(
      JSON.stringify(
        {
          v: 1,
          exportedAt,
          projects: manifestProjects,
          expected,
          omittedProjectIds,
          unreadableWorkspaceIds,
        },
        null,
        2,
      ),
    );
    const allEntries: ZipEntry[] = [
      { name: "manifest.json", bytes: manifestBytes },
      ...entries,
    ];
    const zipBytes = buildStoreZip(allEntries, exportedAt);
    const name = backupFileName(exportedAt);
    download(zipBytes, name, "application/zip");
    if (omittedProjectIds.length || unreadableWorkspaceIds.length)
      return {
        kind: "partial",
        count: entries.length,
        expected,
        unreadableWorkspaces: unreadableWorkspaceIds.length,
      };
    return { kind: "exported", count: entries.length, name };
  } catch {
    return { kind: "refused" };
  }
}
