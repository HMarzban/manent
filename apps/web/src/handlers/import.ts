// The handlers of the commands that bring a file in, and the person's file opener they reach.
import type { CommandHandlers } from "@manent/commands";
import { requestFiles } from "../desktop/file-messages.ts";
import { domXml } from "../import/dom-xml.ts";
import {
  ownsFileOpener,
  registerPendingFileOpener,
} from "../import/file-intake.ts";
import { pickFiles } from "../import/file-picker.ts";
import type { FileOpener } from "../import/open-files.ts";
import { IMPORTABLE_EXTENSIONS, importReaders } from "../import/readers.ts";
import type { HandlerDeps } from "./index.ts";
import { fileDestination } from "./shown-workspace.ts";

/** Makes the person's opener, loaded apart from the first load, retaining the session it belongs to. */
async function createOpener(deps: HandlerDeps): Promise<FileOpener> {
  const session = deps.usePerson.getState().person;
  const active = () => {
    const person = deps.usePerson.getState().person;
    return (
      ownsFileOpener(deps) &&
      person?.userId === session?.userId &&
      person?.token === session?.token
    );
  };
  // schema's values hold ProseMirror's model, which the first load does without
  const [opening, memory, { randomBlockId }] = await Promise.all([
    import("../import/open-files.ts"),
    import("../import/reopen.ts"),
    import("@manent/schema"),
  ]);
  const { services } = deps;
  return opening.createFileOpener({
    readers: importReaders(domXml),
    library: services.library,
    messages: services.messages,
    async place() {
      const target = fileDestination(deps);
      // File two still belongs to the original batch after file one opens.
      let opened: string | null = null;
      const current = () =>
        active() &&
        (target.current() ||
          (target.samePerson() && opened === deps.router.here().href));
      const workspaceId =
        !target.personal && current()
          ? await target.workspace().catch(() => null)
          : null;
      return {
        workspaceId,
        privateClient: target.personal ? services.favourites.client : undefined,
        current,
        navigate(path) {
          if (!current()) return;
          opened = path;
          deps.router.navigate(path);
        },
      };
    },
    reopen: memory.createReopenMemory({
      storage: deps.storage,
      userId: services.userId,
    }),
    userId: services.userId,
    now: deps.now,
    ids: randomBlockId,
    randomKey: opening.randomKey,
    sha256: opening.sha256,
    language: deps.language,
    formatters: () => deps.i18n?.store.getSnapshot().formatters,
  });
}

export function importHandlers(
  deps: HandlerDeps,
): Pick<CommandHandlers, "file.import" | "file.open" | "file.importAgain"> {
  const opener = registerPendingFileOpener(createOpener(deps), deps);
  return {
    "file.import"() {
      void (async () => {
        const target = fileDestination(deps);
        const files = await pickFiles({ accept: IMPORTABLE_EXTENSIONS });
        const action = await opener;
        if (target.current()) await action?.open(files);
      })();
    },
    "file.open"() {
      if (deps.desktop) requestFiles(deps.desktop, deps.services);
    },
    "file.importAgain"() {
      const target = fileDestination(deps);
      void opener.then((action) =>
        target.current() ? action?.importAgain() : undefined,
      );
    },
  };
}
