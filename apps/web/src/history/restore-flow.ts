// Restoring a version: the question asked first when others can open the script, the refusal said in its place,
// and the message that offers the restore's reverse.
import type { RestoreScope } from "@manent/revisions";
import type { VersionItem } from "@manent/sync-protocol";
import {
  EMPTY_UI_CATALOG,
  historyMessage,
  resolveWordDomain,
} from "@manent/ui";
import type { HistoryMessage, MessageQueue, UiWordTables } from "@manent/ui";
import type { RestoreRequest } from "./restore-question.ts";
import type { HistorySource } from "./source.ts";

type HistoryWords = UiWordTables["history"];

/** The dialog's words for restoring `ref`, the whole script or (`scene` not null) one scene of it. */
function requestOf(
  ref: string,
  scene: string | null,
  refusal: string | null,
  words: HistoryWords,
): RestoreRequest {
  return scene === null
    ? {
        title: words.restoreTitle(ref),
        body: words.restoreBody,
        action: words.restore,
        refusal,
      }
    : {
        title: words.restoreSceneTitle(scene, ref),
        body: words.restoreSceneBody(scene),
        action: words.restoreSceneButton(scene),
        refusal,
      };
}

const push = (
  messages: MessageQueue,
  message: HistoryMessage,
  words: HistoryWords,
  seeWhatChanged?: string,
): void =>
  messages.push(
    historyMessage(message, `history.${message.kind}`, {
      ...words,
      ...(seeWhatChanged === undefined ? {} : { seeWhatChanged }),
    }),
  );

/**
 * `confirm` is asked when others can open the script, or while it is not known whether they can; a refusal asks it
 * again with the refusal's line, and without a dialog the refusal goes to the message slot.
 */
export function createRestoreFlow(options: {
  source: HistorySource;
  messages: MessageQueue;
  confirm(request: {
    title: string;
    body: string;
    action: string;
    refusal: string | null;
  }): Promise<boolean>;
  versionRef(item: VersionItem): string;
  sceneNumber(docId: string, headingId: string): string;
  words?: () => HistoryWords;
  seeWhatChanged?: () => string;
}): {
  restore(docId: string, item: VersionItem, scope: RestoreScope): Promise<void>;
} {
  const { source, messages } = options;
  const getWords = (): HistoryWords =>
    options.words?.() ?? resolveWordDomain(EMPTY_UI_CATALOG, "history");
  return {
    async restore(docId, item, scope) {
      const words = getWords();
      const ref = options.versionRef(item);
      const scene =
        scope.kind === "scene"
          ? options.sceneNumber(docId, scope.headingId)
          : null;
      const asks = source.rows(docId).get().othersCanOpen !== false;
      let refusal: string | null = null;
      for (;;) {
        if (
          asks &&
          !(await options.confirm(requestOf(ref, scene, refusal, words)))
        )
          return;
        const result = await source
          .restore(docId, item.id, scope)
          .catch(() => ({ ok: false, reason: "unconfirmed" }) as const);
        if (result.ok) {
          push(
            messages,
            scene === null
              ? { kind: "restored_you", ref }
              : { kind: "restored_scene_you", scene, ref },
            words,
            options.seeWhatChanged?.(),
          );
          return;
        }
        if (result.reason !== "refused") {
          messages.push({
            id: "history.restoreStopped",
            text:
              result.reason === "unconfirmed"
                ? words.restoreUnconfirmed
                : words.restoreUnavailable,
            actions: [],
            lifetime: "until_dismissed",
            ownWork: true,
          });
          return;
        }
        if (!asks) {
          push(messages, { kind: "refused", ref }, words);
          return;
        }
        refusal = words.refused(ref);
      }
    },
  };
}
