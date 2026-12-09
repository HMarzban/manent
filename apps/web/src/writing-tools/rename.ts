// Two-step palette ask flow for Rename character.
import { EMPTY_UI_CATALOG, messageFor, resolveWordDomain } from "@manent/ui";
import type { HandlerDeps } from "../handlers/index.ts";
import { paletteActions } from "../state/palette.store.ts";

/** Opens the two-step Rename character ask flow for the open script. */
export function startRenameCharacter(deps: HandlerDeps): void {
  const docId = deps.shellState().docId;
  if (docId === null) return;
  void import("../editor-host/character-names.ts").then(
    ({ characterNamesOf, countCharacterCues }) => {
      if (deps.shellState().docId !== docId) return;
      const catalog = deps.i18n?.uiCatalog.get() ?? EMPTY_UI_CATALOG;
      const words = resolveWordDomain(catalog, "writingTools");
      const names = characterNamesOf(docId);
      if (names.length === 0) {
        deps.services.messages.push(
          messageFor(
            {
              kind: "command_unavailable",
              label: words.renameCharacter,
              reason: words.needsCharacter,
            },
            { words: catalog },
          ),
        );
        return;
      }
      paletteActions.ask({
        prompt: words.renameWhich,
        choices: names,
        initial: "",
        submit(from) {
          if (deps.shellState().docId !== docId) return;
          const picked = from.trim();
          if (picked === "") return;
          paletteActions.ask({
            prompt: words.renameNewName(picked),
            choices: null,
            initial: picked,
            submit(to) {
              if (deps.shellState().docId !== docId) return;
              const next = to.trim();
              if (next === "" || next === picked) return;
              const count = countCharacterCues(docId, picked);
              const result = deps.services.editor.run({
                kind: "rename_character",
                from: picked,
                to: next,
              });
              if (result?.ok) {
                deps.services.messages.push({
                  id: "character_renamed",
                  text: words.renamed(picked, next, count),
                  actions: [
                    {
                      label: words.undo,
                      commandId: "edit.undo",
                    },
                  ],
                  lifetime: "reverse",
                  ownWork: false,
                });
              }
            },
          });
        },
      });
    },
  );
}
