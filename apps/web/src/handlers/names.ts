// The name commands: each acts at the caret of the open document's page, and says why in the message slot when the
// caret is not where it acts. What they do on the page loads apart from the entry.
import type { CommandHandlers, CommandId } from "@manent/commands";
import type { ProjectNameKind } from "@manent/revisions";
import { EMPTY_UI_CATALOG, messageFor, resolveWordDomain } from "@manent/ui";
import { documentNames } from "../names/project-names.ts";
import type { HandlerDeps } from "./index.ts";

type OnPage = typeof import("../editor-host/project-names.ts");

type NameCommandId = Extract<CommandId, `name.${string}`>;

export function namesHandlers(
  deps: HandlerDeps,
): Pick<CommandHandlers, NameCommandId> {
  const { services } = deps;
  const currentCatalog = () => deps.i18n?.uiCatalog.get() ?? EMPTY_UI_CATALOG;
  const currentWords = () => resolveWordDomain(currentCatalog(), "names");
  /** Runs `act` on the open document's page; false from it, or no document, says `reason`. */
  const atCaret = async (
    id: NameCommandId,
    reasonOf: () => string,
    act: (page: OnPage, docId: string) => boolean,
  ): Promise<void> => {
    const { docId } = deps.shellState();
    if (docId !== null) {
      const page = await import("../editor-host/project-names.ts");
      if (act(page, docId)) return;
    }
    const label = services.commands.state(id).label;
    if (typeof label === "string")
      services.messages.push(
        messageFor(
          { kind: "command_unavailable", label, reason: reasonOf() },
          { words: currentCatalog() },
        ),
      );
  };
  // tells what came of adding `word`, once it is known
  const add = (docId: string, word: string, kind: ProjectNameKind): void => {
    documentNames(services, docId)
      .add(word, kind)
      .then(
        (added) => {
          // false: the project of the document is not known yet, so nothing was added
          if (added)
            services.messages.push({
              id: "name_added",
              text: currentWords().added(word, kind),
              actions: [],
              lifetime: "brief",
              ownWork: false,
            });
        },
        // the person's sync could not start, so the index never opened: nothing was added
        () => {},
      );
  };
  return {
    "name.useListed": () =>
      void atCaret(
        "name.useListed",
        () => currentWords().reasons.useListed,
        (page, docId) => page.writeListedSpellingIn(docId),
      ),
    "name.addToProject": () =>
      void atCaret(
        "name.addToProject",
        () => currentWords().reasons.addToProject,
        (page, docId) =>
          page.askNameKindIn(docId, (word, kind) => add(docId, word, kind)),
      ),
  };
}
