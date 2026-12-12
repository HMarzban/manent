// Formatting and projection helpers for comment threads, replies, notes and rounds.
import type {
  CommentFlag,
  CommentItem,
  CommentRound,
  CommentThread,
} from "@manent/crdt";
import { enFormatters } from "@manent/i18n";
import type { I18nFormatters } from "@manent/i18n";
import type { TextAnchor } from "@manent/schema";
import { COMMENTS_WORDS } from "@manent/ui";
import type { UiWordTables } from "@manent/ui";
import { fullNameOf } from "../services/sync/index-entries.ts";
import type { SceneBlockInfo } from "./comments-types.ts";
import type { CommentPerson } from "./people-request.ts";

export interface BodySegment {
  readonly text: string;
  readonly mention: boolean;
}

export function fullNameFor(
  userId: string,
  people: readonly CommentPerson[],
): string {
  return people.find((p) => p.userId === userId)?.name ?? fullNameOf(userId);
}

export function firstNameFor(
  userId: string,
  people: readonly CommentPerson[],
): string {
  const full = fullNameFor(userId, people);
  return full.split(" ")[0] ?? full;
}

export function anchorPlaceLabel(
  anchor: TextAnchor | null,
  blockScenes: ReadonlyMap<string, SceneBlockInfo>,
  words: UiWordTables["comments"] = COMMENTS_WORDS,
): string | null {
  if (anchor === null) return words.wholeScript;
  const info = blockScenes.get(anchor.blockId);
  if (info === undefined) return null;
  if (
    anchor.start === 0 &&
    anchor.end === 0 &&
    anchor.blockId === info.sceneBlockId &&
    info.sceneNumber !== null
  ) {
    return words.scenePlace(info.sceneNumber);
  }
  if (info.pageLabel !== null) return words.pagePlace(info.pageLabel);
  if (info.sceneNumber !== null) return words.scenePlace(info.sceneNumber);
  return null;
}

export function roundTitleLabel(
  round: CommentRound,
  fmt: I18nFormatters = enFormatters(),
  words: UiWordTables["comments"] = COMMENTS_WORDS,
): string {
  const dayDate = `${fmt.formatDay(round.createdAt)} ${fmt.formatDate(round.createdAt)}`;
  return words.roundTitle(round.name, dayDate);
}

export function resolvedLineLabel(
  thread: CommentThread,
  people: readonly CommentPerson[],
  now: number,
  fmt: I18nFormatters = enFormatters(),
  words: UiWordTables["comments"] = COMMENTS_WORDS,
): string {
  if (thread.state.kind !== "resolved") return "";
  return words.resolvedLine(
    thread.state.outcome,
    fullNameFor(thread.state.byUserId, people),
    fmt.formatDayTime(thread.state.at, now),
  );
}

export function flaggedLabel(
  flags: readonly CommentFlag[],
  authorUserId: string,
  currentUserId: string,
  people: readonly CommentPerson[],
  words: UiWordTables["comments"] = COMMENTS_WORDS,
): string | null {
  if (flags.length === 0) return null;
  const own = flags.find((f) => f.flaggedUserId === currentUserId);
  const chosen = own ?? flags[0]!;
  const byFirst = firstNameFor(authorUserId, people);
  if (chosen.flaggedUserId === currentUserId) {
    return words.flaggedForYou(byFirst);
  }
  return words.flaggedForOther(
    firstNameFor(chosen.flaggedUserId, people),
    byFirst,
  );
}

export function threadItemsOf(
  threadId: string,
  items: Readonly<Record<string, CommentItem>>,
): readonly CommentItem[] {
  return Object.values(items)
    .filter((item) => item.threadId === threadId)
    .toSorted((a, b) => a.createdAt - b.createdAt);
}

/** Bidi isolation belongs to the rendered name, not the shared comment text. */
export function mentionToken(
  name: string,
  words: UiWordTables["comments"],
): string {
  return words.mention(name).replace(/^@\u2068(.+)\u2069$/u, "@$1");
}

export function isWholeMention(
  text: string,
  start: number,
  end: number,
): boolean {
  const word = /[\p{L}\p{M}\p{N}_]/u;
  return !word.test(text[start - 1] ?? "") && !word.test(text[end] ?? "");
}

/** Also read names enclosed by the directional isolates in earlier RTL comments. */
export function splitBodyMentions(
  body: string,
  mentionedUserIds: readonly string[],
  people: readonly CommentPerson[],
  words: UiWordTables["comments"] = COMMENTS_WORDS,
): readonly BodySegment[] {
  const tokens = [
    ...new Set(
      mentionedUserIds.flatMap((id) => {
        const name = fullNameFor(id, people);
        return [mentionToken(name, words), `@\u2068${name}\u2069`];
      }),
    ),
  ].toSorted((a, b) => b.length - a.length);
  if (tokens.length === 0) return [{ text: body, mention: false }];
  const segments: BodySegment[] = [];
  let cursor = 0;
  for (const { index } of body.matchAll(/@/g)) {
    if (index < cursor) continue;
    const token = tokens.find(
      (t) =>
        body.startsWith(t, index) &&
        isWholeMention(body, index, index + t.length),
    );
    if (token === undefined) continue;
    if (index > cursor)
      segments.push({ text: body.slice(cursor, index), mention: false });
    segments.push({ text: token, mention: true });
    cursor = index + token.length;
  }
  if (cursor < body.length)
    segments.push({ text: body.slice(cursor), mention: false });
  return segments;
}

export function dayTimeLabel(
  at: number,
  now: number,
  fmt: I18nFormatters = enFormatters(),
): string {
  return fmt.formatDayTime(at, now);
}
