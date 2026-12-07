// Thread view inside the comment popover: header, quote, replies, mention formatting, resolve/reopen.
import type { CommentItem, CommentOutcome, CommentThread } from "@manent/crdt";
import {
  Avatar,
  Button,
  Input,
  Segmented,
  useI18n,
  useWords,
} from "@manent/ui";
import type { Choice } from "@manent/settings";
import { useState } from "react";
import type { ReactNode } from "react";
import { initialsOf } from "../initials.ts";
import type { PersonServices } from "../services/ports.ts";
import { commentsActions } from "../state/comments.store.ts";
import {
  anchorPlaceLabel,
  dayTimeLabel,
  flaggedLabel,
  fullNameFor,
  resolvedLineLabel,
  splitBodyMentions,
} from "./comments-format.ts";
import type { ScriptCommentsState } from "./comments-types.ts";
import { MentionField } from "./mention-field.tsx";
import type { CommentPerson } from "./people-request.ts";

export function BodyText(props: {
  body: string;
  mentionedUserIds: readonly string[];
  people: readonly CommentPerson[];
}): ReactNode {
  const commentsWords = useWords("comments");
  const segments = splitBodyMentions(
    props.body,
    props.mentionedUserIds,
    props.people,
    commentsWords,
  );
  return (
    <p className="whitespace-pre-wrap break-words text-ui text-fg">
      {segments.map((seg, i) =>
        seg.mention ? (
          <span key={i} className="font-medium text-fg-accent">
            {seg.text}
          </span>
        ) : (
          <span key={i}>{seg.text}</span>
        ),
      )}
    </p>
  );
}

export interface KeyedCommentItem {
  readonly id: string;
  readonly item: CommentItem;
}

/** Thread items with their stable CRDT map keys, ordered oldest first (then by key). */
export function threadItemEntriesOf(
  threadId: string,
  items: Readonly<Record<string, CommentItem>>,
): readonly KeyedCommentItem[] {
  return Object.entries(items)
    .filter(([, item]) => item.threadId === threadId)
    .map(([id, item]) => ({ id, item }))
    .toSorted(
      (a, b) =>
        a.item.createdAt - b.item.createdAt ||
        (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
    );
}

/** Looks up the CRDT map key for each item in `items` from `allItems`. */
export function itemKeysByRef(
  allItems: Readonly<Record<string, CommentItem>>,
): ReadonlyMap<CommentItem, string> {
  const keys = new Map<CommentItem, string>();
  for (const [id, item] of Object.entries(allItems)) keys.set(item, id);
  return keys;
}

export function ThreadBody(props: {
  docId: string;
  threadId: string;
  thread: CommentThread;
  state: ScriptCommentsState;
  services: PersonServices;
  now(): number;
  onClose(): void;
}): ReactNode {
  const { docId, threadId, thread, state, services, now, onClose } = props;
  const { formatters } = useI18n();
  const commentsWords = useWords("comments");
  const dialogWords = useWords("dialog");
  const outcomeChoices: readonly Choice<CommentOutcome>[] = [
    { value: "addressed", label: commentsWords.addressed },
    { value: "declined", label: commentsWords.declined },
  ];
  const [resolving, setResolving] = useState(false);
  const [outcome, setOutcome] = useState<CommentOutcome>("addressed");
  const [reason, setReason] = useState("");
  const currentNow = now();
  const items = threadItemEntriesOf(threadId, state.items);
  const [firstEntry, ...replies] = items;
  const first = firstEntry?.item;
  const threadFlags = Object.values(state.flags).filter(
    (flag) => flag.threadId === threadId,
  );
  const flagText = flaggedLabel(
    threadFlags,
    thread.authorUserId,
    services.userId,
    state.people,
    commentsWords,
  );
  const removed = thread.anchor !== null && state.removedIds.has(threadId);
  const authorFull = fullNameFor(thread.authorUserId, state.people);
  const place = anchorPlaceLabel(
    thread.anchor,
    state.blockScenes,
    commentsWords,
  );
  const round =
    thread.roundId !== null ? (state.rounds[thread.roundId] ?? null) : null;
  const inRoundOutcome =
    thread.roundId !== null &&
    (state.canEdit || thread.authorUserId === services.userId);

  const confirmResolve = (): void => {
    commentsActions.resolve(
      docId,
      services,
      {
        threadId,
        outcome: inRoundOutcome ? outcome : null,
        reason: inRoundOutcome ? reason : null,
      },
      now,
    );
    setResolving(false);
    setReason("");
    onClose();
  };

  const resolveButton = (
    <Button
      variant="outline"
      size="sm"
      data-demo-target="comment-resolve"
      onClick={() => {
        if (inRoundOutcome) setResolving(true);
        else confirmResolve();
      }}
    >
      {commentsWords.resolve}
    </Button>
  );

  return (
    <div className="flex flex-col gap-3 p-3">
      <div className="flex min-w-0 items-center gap-2">
        <Avatar
          name={authorFull}
          initials={initialsOf(authorFull)}
          colour={null}
          size="md"
          decorative
        />
        <div className="flex min-w-0 flex-col">
          <span className="truncate text-ui font-semibold text-fg">
            {authorFull}
          </span>
          <span className="truncate text-meta text-fg-muted tabular-nums">
            {commentsWords.metaLine(
              dayTimeLabel(thread.createdAt, currentNow, formatters),
              place,
            )}
          </span>
        </div>
      </div>
      {flagText !== null || round !== null ? (
        <div className="flex flex-wrap items-center gap-1.5">
          {round !== null ? <span className="mn-tag">{round.name}</span> : null}
          {flagText !== null ? (
            <span className="mn-tag">{flagText}</span>
          ) : null}
        </div>
      ) : null}
      {removed ? (
        <p className="text-meta text-fg-muted">{commentsWords.textRemoved}</p>
      ) : null}
      {thread.anchor !== null && thread.anchor.quote !== "" ? (
        <blockquote
          dir="auto"
          className="mn-comment-quote line-clamp-2 ps-2 text-meta text-fg-muted"
        >
          {thread.anchor.quote}
        </blockquote>
      ) : null}
      {first === undefined ? null : (
        <BodyText
          body={first.body}
          mentionedUserIds={first.mentionedUserIds}
          people={state.people}
        />
      )}
      {replies.length === 0 ? null : (
        <ul className="flex flex-col gap-2 border-t border-line pt-2">
          {replies.map(({ id: replyId, item: reply }) => {
            const replyAuthor = fullNameFor(reply.authorUserId, state.people);
            return (
              <li key={replyId} className="flex flex-col gap-1">
                <div className="flex min-w-0 items-center gap-1.5">
                  <Avatar
                    name={replyAuthor}
                    initials={initialsOf(replyAuthor)}
                    colour={null}
                    size="sm"
                    decorative
                  />
                  <span className="truncate text-meta font-medium text-fg">
                    {replyAuthor}
                  </span>
                  <span className="shrink-0 text-meta text-fg-muted tabular-nums">
                    {dayTimeLabel(reply.createdAt, currentNow, formatters)}
                  </span>
                </div>
                <BodyText
                  body={reply.body}
                  mentionedUserIds={reply.mentionedUserIds}
                  people={state.people}
                />
              </li>
            );
          })}
        </ul>
      )}
      {thread.state.kind === "resolved" ? (
        <div className="flex flex-col gap-2 border-t border-line pt-2">
          <p className="text-meta text-fg-muted">
            {resolvedLineLabel(
              thread,
              state.people,
              currentNow,
              formatters,
              commentsWords,
            )}
          </p>
          {thread.state.reason === null || thread.state.reason === "" ? null : (
            <p className="text-ui text-fg-muted">{thread.state.reason}</p>
          )}
          {state.canComment ? (
            <div className="flex justify-end">
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  commentsActions.reopen(docId, services, threadId)
                }
              >
                {commentsWords.reopen}
              </Button>
            </div>
          ) : null}
        </div>
      ) : state.canComment ? (
        <div className="flex flex-col gap-2 border-t border-line pt-2">
          {resolving ? (
            <div
              className="flex flex-col gap-2 rounded-md bg-subtle p-2"
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  event.preventDefault();
                  event.stopPropagation();
                  setResolving(false);
                }
              }}
            >
              <Segmented
                label={commentsWords.resolve}
                size="sm"
                value={outcome}
                options={outcomeChoices}
                onChange={(next) => {
                  if (next === "addressed" || next === "declined")
                    setOutcome(next);
                }}
              />
              <label className="flex flex-col gap-1">
                <span className="text-meta text-fg-muted">
                  {commentsWords.reason}
                </span>
                <Input
                  value={reason}
                  placeholder={commentsWords.reasonPlaceholder}
                  aria-label={commentsWords.reason}
                  onChange={(event) => setReason(event.target.value)}
                  onKeyDown={(event) => {
                    if (
                      event.key === "Enter" &&
                      !event.nativeEvent.isComposing
                    ) {
                      event.preventDefault();
                      confirmResolve();
                    }
                  }}
                />
              </label>
              <div className="flex justify-end gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setResolving(false)}
                >
                  {dialogWords.cancel}
                </Button>
                <Button size="sm" onClick={confirmResolve}>
                  {commentsWords.resolve}
                </Button>
              </div>
            </div>
          ) : (
            <MentionField
              placeholder={commentsWords.replyPlaceholder}
              submitLabel={commentsWords.reply}
              inputDemoTarget="comment-reply-input"
              submitDemoTarget="comment-submit"
              mentions
              people={state.people}
              peopleState={state.peopleState}
              leadingAction={resolveButton}
              onLoadPeople={() =>
                void commentsActions.loadPeople(docId, services.userId)
              }
              onSubmit={({ body, mentionedUserIds }) =>
                commentsActions.reply(
                  docId,
                  services,
                  { threadId, body, mentionedUserIds },
                  now,
                )
              }
            />
          )}
        </div>
      ) : null}
    </div>
  );
}
