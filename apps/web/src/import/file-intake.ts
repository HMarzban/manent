// Bind an incoming file to the services the shell has committed, before its bytes or reader arrive.
import type { HandlerDeps } from "../handlers/index.ts";
import { fileDestination } from "../handlers/shown-workspace.ts";
import type { PersonServices } from "../services/ports.ts";
import type { FileOpener, ImportFile } from "./open-files.ts";

interface Recipient {
  readonly load: Promise<FileOpener | null>;
  readonly deps: HandlerDeps;
}

// A render that the shell never commits must not take the displayed person's files.
const recipients = new WeakMap<PersonServices, Recipient>();
let shown: HandlerDeps["personServices"] | null = null;
let latest: Promise<FileOpener | null> | null = null;

export function registerPendingFileOpener(
  load: Promise<FileOpener>,
  deps?: HandlerDeps,
): Promise<FileOpener | null> {
  latest = load.catch(() => null);
  if (deps) {
    shown = deps.personServices;
    recipients.set(deps.services, { load: latest, deps });
  }
  return latest;
}

export function registerFileOpener(opener: FileOpener): void {
  registerPendingFileOpener(Promise.resolve(opener));
}

export function ownsFileOpener(deps: HandlerDeps): boolean {
  return recipients.get(deps.services)?.deps === deps;
}

export function forgetFileOpener(services: PersonServices): void {
  if (recipients.get(services)?.load === latest) latest = null;
  recipients.delete(services);
}

/** The latest registered reader. A failed load never falls back to an earlier person. */
export async function readyFileOpener(): Promise<FileOpener | null> {
  for (let load = latest; load !== null; load = latest) {
    const opener = await load;
    if (load === latest) return opener;
  }
  return null;
}

export function captureFileOpen(expected?: PersonServices | null) {
  const services = expected === undefined ? shown?.get() : expected;
  if (!services) return null;
  const recipient = recipients.get(services);
  if (!recipient || recipient.deps.personServices.get() !== services)
    return null;
  const target = fileDestination(recipient.deps);
  const current = () =>
    recipients.get(services) === recipient &&
    recipient.deps.personServices.get() === services &&
    target.current();
  const open = async (files: readonly ImportFile[]) => {
    if (!current()) return;
    const opener = await recipient.load;
    if (current()) await opener?.open(files);
  };
  return Object.assign(open, { current });
}
