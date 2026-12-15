// A window's setting request on a relayed script, as its person's line carries it: sent upstream
// once the line is level with the room, and refused back to that person's editors.
import { isDocId } from "@manent/sync-protocol";
import { encodeUpstreamRefused } from "@manent/sync-client";
import type { NodeRecords } from "../records/ports.ts";
import type { AskedSetting, Line, SetItem } from "./follow.ts";

const UTF8 = new TextDecoder("utf-8", { fatal: true });

function readValue(bytes: Uint8Array): { text: string; value: unknown } | null {
  try {
    const text = UTF8.decode(bytes);
    return { text, value: JSON.parse(text) };
  } catch {
    // a value that is not UTF-8 JSON is refused as the cloud would refuse it
    return null;
  }
}

export function holdDuringTransfer(
  records: NodeRecords,
  item: SetItem,
  deviceId: string,
  journaled: boolean,
) {
  const { docId, clientSeq, key, userId } = item;
  try {
    if (records.docState(docId)?.state !== "handing_off") {
      if (
        journaled &&
        clientSeq > 0 &&
        records.lastHandoffSetting(docId, userId, deviceId) >= clientSeq
      )
        return "held";
      return "ready";
    }
    const input = readValue(item.value);
    if (!input) return "bad_value";
    records.holdSetting({
      docId,
      userId,
      deviceId,
      clientSeq,
      key,
      value: input.text,
    });
    return "held";
  } catch (cause) {
    return cause instanceof RangeError ? "bad_value" : "storage_failed";
  }
}

/** Only the source journal may retire its entry. Untagged requests keep the old reply. */
function journalOf(deviceId: string | undefined): string | undefined {
  if (!deviceId) return;
  try {
    const id: unknown = JSON.parse(deviceId);
    return Array.isArray(id) && isDocId(id[1]) ? id[1] : undefined;
  } catch {
    return undefined;
  }
}

export interface SettingRequests {
  /** Through the line's handle once the line is ready; queued on the line until then. */
  send(line: Line, item: SetItem): void;
  /** Answered to the person's editors of the document with `message`. */
  refuse(docId: string, item: AskedSetting, message: string): void;
}

/** `onRefused` is given the data of a CONTROL `upstream_refused`. */
export function createSettingRequests(options: {
  onRefused(docId: string, userId: string, data: Uint8Array): void;
}): SettingRequests {
  function refuse(docId: string, item: AskedSetting, message: string): void {
    const data = encodeUpstreamRefused(
      item.clientSeq,
      message,
      journalOf(item.deviceId),
    );
    options.onRefused(docId, item.userId, data);
  }
  return {
    send(line, item) {
      if (line.handle === null || !line.ready)
        return void line.queued.push(item);
      const read = readValue(item.value);
      if (read === null) return refuse(line.docId, item, "bad_value");
      line.handle.setSetting(item.key, read.value, (seq) =>
        line.asked.set(seq, item),
      );
    },
    refuse,
  };
}
