// The handlers of the commands that bring a file in, and the person's file opener they reach.
import type { CommandHandlers } from "@manent/commands";
import { domXml } from "../import/dom-xml.ts";
import { pickFiles } from "../import/file-picker.ts";
import type { FileOpener } from "../import/open-files.ts";
import { IMPORTABLE_EXTENSIONS, importReaders } from "../import/readers.ts";
import type { HandlerDeps } from "./index.ts";
import { scriptDestination } from "./shown-workspace.ts";

let handlerEpoch = 0;

/** Makes the person's opener, loaded apart from the first load, and registers it once it is made unless superseded. */
async function createOpener(
  deps: HandlerDeps,
  epoch: number,
): Promise<FileOpener> {
  const session = deps.usePerson.getState().person;
  const active = () => {
    const person = deps.usePerson.getState().person;
    return (
      epoch === handlerEpoch &&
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
  const opener = opening.createFileOpener({
    readers: importReaders(domXml),
    library: services.library,
    messages: services.messages,
    async place() {
      const target = scriptDestination(deps);
      // File two still belongs to the original batch after file one opens.
      let opened: string | null = null;
      const current = () =>
        active() && (target.current() || opened === deps.router.here().href);
      const workspaceId = current()
        ? await target.workspace().catch(() => null)
        : null;
      return {
        workspaceId,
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
  if (epoch === handlerEpoch) opening.registerFileOpener(opener);
  return opener;
}

export function importHandlers(
  deps: HandlerDeps,
): Pick<CommandHandlers, "file.import" | "file.open" | "file.importAgain"> {
  const epoch = ++handlerEpoch;
  const opener = createOpener(deps, epoch);
  void import("../import/open-files.ts").then(
    ({ registerPendingFileOpener }) => {
      if (epoch === handlerEpoch) registerPendingFileOpener(opener);
    },
  );
  return {
    "file.import"() {
      void (async () => {
        const target = scriptDestination(deps);
        const files = await pickFiles({ accept: IMPORTABLE_EXTENSIONS });
        const action = await opener;
        if (target.current()) await action.open(files);
      })();
    },
    // the shell answers with files_opened, which the shell channel hands to the opener
    "file.open": () => deps.desktop?.openFiles(),
    "file.importAgain"() {
      const target = scriptDestination(deps);
      void opener.then((action) =>
        target.current() ? action.importAgain() : undefined,
      );
    },
  };
}
