// The files the shell was asked to open: each it read goes to the person's file opener, each it refused is said in a brief message.
import type { MessageQueue, Subscribable, UiWordTables } from "@manent/ui";
import { captureFileOpen } from "../import/file-intake.ts";
import type { PersonServices } from "../services/ports.ts";
import type { DesktopHost } from "./host.ts";

type Receipt = NonNullable<ReturnType<typeof captureFileOpen>>;
const pickers = new WeakMap<DesktopHost, Map<string, Receipt>>();

/** Only a shell that echoes picker IDs can bind a reply before the native dialogue opens. */
export function requestFiles(
  host: DesktopHost,
  services: PersonServices,
): void {
  if (!host.supportsPickerId) return host.openFiles();
  const pending = pickers.get(host);
  const open = captureFileOpen(services);
  if (!pending || !open?.current()) return;
  const pickerId = crypto.getRandomValues(new Uint8Array(16)).toHex();
  pending.set(pickerId, open);
  host.send({ v: 1, t: "open_files", pickerId });
}

/** Answers each `files_opened` once its answer has loaded, apart from the first load; the returned function stops. */
export function watchRefusedFiles(options: {
  host: DesktopHost;
  queue: MessageQueue;
  shown?: Subscribable<PersonServices | null>;
  readImportWords?: () => UiWordTables["import"];
}): () => void {
  const { host, queue, readImportWords, shown } = options;
  const pending = new Map<string, Receipt>();
  pickers.set(host, pending);
  const stopFollowing = shown?.subscribe(() => pending.clear());
  const stop = host.onMessage((message) => {
    if (message.t !== "files_opened") return;
    const owner = shown?.get();
    const { pickerId } = message;
    const open =
      pickerId === undefined
        ? captureFileOpen(owner)
        : (pending.get(pickerId) ?? null);
    if (pickerId !== undefined) {
      // Consume cancellations too. Another window's picker is never an OS open.
      pending.delete(pickerId);
      if (!owner || !open?.current()) return;
    }
    // With no person at receipt, keep only the fact that the picker needs another try.
    const { refused } = message;
    const files =
      owner === null && message.files.length > 0 ? null : message.files;
    if (files !== null && !open && !refused.length) return;
    void import("./opened-files.ts").then(({ answerFilesOpened }) => {
      // An unclaimed refusal may wait for the chooser. A named person's filename stays theirs.
      if (owner && owner !== shown?.get()) return;
      if (pickerId !== undefined && !open?.current()) return;
      answerFilesOpened(
        owner?.messages ?? queue,
        refused,
        files,
        open,
        readImportWords?.(),
      );
    });
  });
  return () => {
    stop();
    stopFollowing?.();
    pending.clear();
    if (pickers.get(host) === pending) pickers.delete(host);
  };
}
