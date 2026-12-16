// The rule that a story needs a person's approval before it reaches the prompter: who may change it, and when.
import {
  readRundown,
  writeApprovalRequired,
  writePrompterState,
} from "@manent/crdt";
import type {
  PrompterStateJSON,
  RundownJSON,
  RundownRowJSON,
} from "@manent/schema";
import type { DocFile, Home, Storage } from "@manent/storage";
import { isDocId } from "@manent/sync-protocol";
import type {
  PrompterApprovalRequest,
  PrompterApprovalResponse,
} from "@manent/sync-protocol";
import { SYSTEM_USER_ID } from "../rebuild/rebuilder.ts";
import type { AirWindows } from "../rundown/air-window.ts";
import { isWriterRole } from "../sync/admission.ts";
import type { Clock, SyncService } from "../sync/ports.ts";
import type { AutoSender } from "./auto-send.ts";
import {
  holdsApproval,
  isRowChanged,
  readRundownSnapshot,
  readStoryHeadBlocks,
} from "./projection.ts";
import { authorizeRundown, mapWriteRefusal } from "./send-trail.ts";
import type { PrompterOutcome } from "./send-trail.ts";
import type { PrompterSender } from "./send.ts";

export interface ApprovalRule {
  /**
   * Requires approval on the rundown, or stops requiring it. Requiring it keeps on the prompter what a person sent last
   * and takes off what went by itself. Refused while the show is on air.
   */
  setApproval(
    userId: string,
    request: PrompterApprovalRequest,
  ): Promise<PrompterOutcome<PrompterApprovalResponse>>;
  /** Requires approval on a rundown just made when the project's rundown with the latest date does. */
  onRundownMade(home: Home, rundownId: string): void;
}

/** Whether the rundown of `home` with the latest date, besides `rundownId`, requires approval. */
function latestRequires(
  storage: Storage,
  home: Home,
  rundownId: string,
): boolean {
  const [latest] = storage.directory
    .documentsIn(home, "rundown")
    .filter((docId) => docId !== rundownId)
    .flatMap((docId) => {
      const held = readRundownSnapshot(storage, docId, null);
      return held === null ? [] : [held.rundown];
    })
    .toSorted((a, b) => b.rundown.airDate.localeCompare(a.rundown.airDate));
  return latest?.approvalRequired === true;
}

/** What `row` says once `rundown` holds its new rule: its last send while that still counts, else nothing. */
function stateUnder(
  storage: Storage,
  home: Home,
  file: DocFile,
  rundownId: string,
  rundown: RundownJSON,
  row: RundownRowJSON,
): PrompterStateJSON | null {
  if (row.kind !== "script" || row.docId === null) return row.prompter;
  const latest = file.prompter.latest(rundownId, row.id);
  if (latest === null || latest.storyId !== row.docId) return null;
  if (rundown.approvalRequired === true && !holdsApproval(row)) return null;
  const headBlocks = readStoryHeadBlocks(storage, home, row.docId, null);
  const changed =
    headBlocks === null ||
    isRowChanged(storage, home, file, rundownId, rundown, row, headBlocks);
  return {
    state: changed ? "changed" : "on",
    versionId: latest.versionId,
    sentAt: latest.sentAt,
    // an approval taken back does not return with the state
    sentByUserId:
      row.prompter === null || row.prompter.sentByUserId === null
        ? null
        : latest.senderUserId,
    ...(row.prompter?.blockId === undefined
      ? {}
      : { blockId: row.prompter.blockId }),
  };
}

export function createApprovalRule(options: {
  storage: Storage;
  sync: () => SyncService;
  clock: Clock;
  airWindows: Pick<AirWindows, "isInside">;
  sender: PrompterSender;
  autoSender: Pick<AutoSender, "flush">;
}): ApprovalRule {
  const { storage, sync, clock, airWindows, sender, autoSender } = options;
  return {
    async setApproval(userId, { docId, required }) {
      if (!isDocId(docId)) return { ok: false, code: "bad_request" };
      return sender.inChain(docId, async () => {
        const auth = authorizeRundown(storage, sync(), userId, docId, [
          "edit_rundowns",
          "send_to_prompter",
        ]);
        if (!auth.ok) return auth;
        const resolved = sync().access.resolve(userId, docId);
        if (!resolved.ok || !isWriterRole(resolved.access.role))
          return { ok: false, code: "forbidden" };
        const { home, file } = auth;
        const written = await sync().authorityWrite(docId, {
          userId,
          origin: "system",
          edit(doc) {
            if (airWindows.isInside(docId, clock.now()))
              return { ok: false, reason: "in_air_window" };
            writeApprovalRequired(doc, required);
            const rundown = readRundown(doc);
            for (const row of rundown.rows) {
              const state = stateUnder(
                storage,
                home,
                file,
                docId,
                rundown,
                row,
              );
              if (JSON.stringify(state) !== JSON.stringify(row.prompter))
                writePrompterState(doc, row.id, state);
            }
            return { ok: true };
          },
          inTransaction() {},
        });
        if (!written.ok)
          return {
            ok: false,
            code:
              written.code === "refused"
                ? mapWriteRefusal(written.reason)
                : "busy",
          };
        if (!required) autoSender.flush(docId);
        return { ok: true, value: { required } };
      });
    },
    onRundownMade(home, rundownId) {
      if (!latestRequires(storage, home, rundownId)) return;
      void sender
        .inChain(rundownId, () =>
          sync().authorityWrite(rundownId, {
            userId: SYSTEM_USER_ID,
            origin: "system",
            edit(doc) {
              writeApprovalRequired(doc, true);
              return { ok: true };
            },
            inTransaction() {},
          }),
        )
        .catch(() => {
          // the rundown was removed before the rule was written
        });
    },
  };
}
