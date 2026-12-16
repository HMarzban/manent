// Pending first-transfer requests. Reading a window's setting never loads the document snapshot.
import type { Database } from "bun:sqlite";
import type { HandoffSetting, NodeRecords } from "./ports.ts";

export function canHoldSetting(
  item: HandoffSetting,
  owner: string | undefined,
  prior: Pick<HandoffSetting, "key" | "value"> | undefined,
): boolean {
  if (owner !== item.userId)
    throw new RangeError("no active first transfer for this person");
  if (!prior) return true;
  if (prior.key !== item.key || prior.value !== item.value)
    throw new RangeError("the same setting request has different contents");
  return false;
}

export function settingRecords(
  db: Database,
  inOne: (fn: () => void) => void,
): Pick<
  NodeRecords,
  "holdSetting" | "heldSettings" | "lastHandoffSetting" | "handoffSettingAt"
> {
  const active = db.query<{ userId: string }, [string]>(
    `SELECT docs.user_id AS userId FROM docs JOIN handoffs USING (doc_id)
     WHERE doc_id = ?1 AND docs.state = 'handing_off' AND handoffs.refused IS NULL`,
  );
  const prior = db.query<
    Pick<HandoffSetting, "key" | "value">,
    [string, string, string, number]
  >(
    `SELECT key, value FROM handoff_settings
     WHERE doc_id = ?1 AND user_id = ?2 AND device_id = ?3 AND client_seq = ?4`,
  );
  const insert = db.query<
    never,
    { [K in keyof HandoffSetting]: HandoffSetting[K] }
  >(
    `INSERT INTO handoff_settings (doc_id, user_id, device_id, client_seq, key, value)
     VALUES ($docId, $userId, $deviceId, $clientSeq, $key, $value)`,
  );
  const held = db.query<HandoffSetting, [string]>(
    `SELECT doc_id AS docId, user_id AS userId, device_id AS deviceId, client_seq AS clientSeq, key, value
     FROM handoff_settings WHERE doc_id = ?1 ORDER BY n`,
  );
  const receipt = db.query<{ seq: number | null }, [string, string, string]>(
    `SELECT max(client_seq) AS seq FROM handoff_receipts
     WHERE doc_id = ?1 AND user_id = ?2 AND device_id = ?3`,
  );
  const original = db.query<
    Pick<HandoffSetting, "deviceId" | "clientSeq">,
    [string, string, number]
  >(
    `SELECT device_id AS deviceId, client_seq AS clientSeq FROM handoff_receipts
     WHERE doc_id = ?1 AND user_id = ?2 AND upstream_seq = ?3`,
  );
  return {
    holdSetting(item) {
      inOne(() => {
        const { docId, userId, deviceId, clientSeq } = item;
        const owner = active.get(docId)?.userId;
        const existing = prior.get(docId, userId, deviceId, clientSeq);
        if (canHoldSetting(item, owner, existing ?? undefined))
          insert.run(item);
      });
    },
    heldSettings: (id) => held.all(id),
    lastHandoffSetting: (docId, userId, deviceId) =>
      receipt.get(docId, userId, deviceId)?.seq ?? 0,
    handoffSettingAt: (docId, userId, upstreamSeq) =>
      original.get(docId, userId, upstreamSeq),
  };
}
