# Prompter

How Manent projects Variety stories for live reading, sequences manual and automatic sends, streams the live prompter feed to Prompter windows, scales the viewer path and specifies plain-text prompter file output on top of [overview.md](overview.md) and [rundowns.md](rundowns.md).

## One prompter projection

Every prompter output reads through one pure projection in `packages/schema/src/prompter.ts` ([decision 0050](../decisions/0050-one-prompter-projection.md)):

- `prompterBlocks` keeps only `character`, `parenthetical` and `dialogue` blocks that are neither `omitted` nor suggested additions (`suggest !== "added"`). Suggested removals and blocks marked `noTiming` stay visible, all text marks are stripped, and only `id`, `type` and `dual` survive on each block. No Bracket, Slug or General text ever reaches a prompter.
- `formatPrompterStory` formats projected blocks as plain text with uppercase speaker lines, parentheticals and dialogue on their own lines, and blank lines separating speeches.
- For rows linked to a single slug (`row.blockId !== null`), `slugBlocksOf` (`packages/server-core/src/prompter/projection.ts`) slices the story from that slug to the next before projecting.

## Sends, automatic updates and Send previous

`createPrompterService` (`packages/server-core/src/prompter/service.ts`) sequences every prompter change per rundown through a single per-rundown chain (`inChain`) so concurrent sends never overtake each other:

| Action         | Trigger                                       | Version kept | Script modified | Requires `send_to_prompter` |
| -------------- | --------------------------------------------- | ------------ | --------------- | --------------------------- |
| Manual Send    | `POST /api/prompter/send` (idempotent by key) | `prompter`   | No              | Yes                         |
| Send previous  | `POST /api/prompter/send-previous`            | None         | No              | Yes                         |
| Automatic send | 2 s of story quiet outside the air window     | None         | No              | Server authority            |

- **Manual Send (`send.ts`):** verifies access and `send_to_prompter`, checks the stored idempotency key, writes the row's server-only `prompter` state (`state: "on"`, `versionId`, `sentAt`, `sentByUserId`) via `authorityWrite`, records a `prompter` History version and `PrompterSendRow` in the same SQLite transaction, broadcasts `CONTROL` `sent_to_prompter` and publishes the updated feed.
- **Send previous:** walks back one step along the row's send trail (`send-trail.ts`), restores that earlier sent snapshot onto the prompter without altering the script or creating a version, and sets the row state to `on` or `changed` depending on whether the restored snapshot matches the script's current head.
- **Automatic sends (`auto-send.ts`):** outside the rundown's air window, commits to a linked story arm a 2 s quiet timer (`AUTO_SEND_QUIET_MS = 2_000`) per row ([decision 0055](../decisions/0055-automatic-prompter-sends-wait-two-seconds.md)). `createRundownSnapshotCache` (`projection.ts`) caches parsed rundown snapshots by `(generation, headSeq)` and `onStoryCommitted` checks `file.prompter.latest` before loading story blocks, keeping unsent stories O(1) on every keystroke. When the story stays quiet for two seconds, `sendAutomatic` records the send with `versionId: null` and `senderUserId: null` and publishes the feed. Inside the air window, automatic timers cancel immediately, edits and offline merges mark rows `Changed — not on prompter`, and a window-end timer flushes changed rows automatically once the air window closes.

## Stories that need approval

A rundown may require approval ([decision 0122](../decisions/0122-approve-stories-before-the-prompter.md)). Its `approval` root holds the rule, only the server writes it, and `RundownJSON.approvalRequired` is present while it is on.

- **The rule (`approval.ts`):** `POST /api/prompter/approval` with `{ docId, required }` needs a writer role, `edit_rundowns` and `send_to_prompter`, and answers `409 in_air_window` while the rundown is on air. Changing it rewrites every row's `prompter` state in the same commit and publishes the feed. `onRundownMade` copies the rule to a new rundown from the project's rundown with the latest date.
- **What may show (`mayShow`, `projection.ts`):** a row is in the feed, and so in the prompter files and the MOS link, only when its latest send was made by a person for the story it still links, and its state names the slug (`blockId`) it still holds. `row-states.ts` takes the approval back when a link changes, and `auto-send.ts` sends nothing while the rule is on.
- **What counts as a change:** `isSameText` compares the projected spoken blocks, so a cue, a bracket or formatting leaves the approval in place.
- **In the interface:** `useRundownPrompterWords` (`apps/web/src/prompter/approval-words.ts`) swaps the words for sending for those for approving. Prompter text reads the approved blocks once from the live feed (`apps/web/src/rundown/send/approved-text.ts`).

## The live prompter feed and viewer scale

Prompter windows subscribe over a dedicated read-only path that holds no CRDT document, no state vector and no awareness state:

```text
  Prompter window ──► PrompterFeedClient ──► SUBSCRIBE(mode: "prompter")
                                                      │
                                                      ▼
                                            createPrompterFeedHub
                                     (releases room · sends VIEW_SNAPSHOT)
                                                      │
                            ┌─────────────────────────┴──────────────────────────┐
                            ▼                                                    ▼
              on send or rundown change                                  every 1 s heartbeat
         diffPrompterFeed() → prepareMessage()                       HEARTBEAT_BYTES (empty patch)
                            │                                                    │
                            └───────────────► VIEW_PATCH fan-out ◄───────────────┘
```

- **Server hub (`packages/server-core/src/prompter/subscribe.ts`):** on `SUBSCRIBE` with `mode: "prompter"`, the server validates access, immediately releases the document room so idle rooms stay unloaded, replies with `SUBSCRIBED` (carrying `airWindow`) and an initial `VIEW_SNAPSHOT` containing the rundown's row list and projected sent stories. Whenever a send commits or the rundown changes, `diffPrompterFeed` computes the minimal `PrompterPatch`, encodes it once and fans it out via `prepareMessage` to every eligible subscriber, revoking any subscriber whose access ended. On desktop, `createPrompterRelay` (`packages/local-node/src/relay/prompter-relay.ts`) implements `UpstreamPrompterFeed` to relay upstream feeds for cloud-synced rundowns.
- **Heartbeat and feed loss:** while a rundown has active prompter subscribers, the hub sends a pre-encoded empty heartbeat `VIEW_PATCH` every 1 s (`HEARTBEAT_MS = 1_000`). On the client (`packages/sync-client/src/prompter/feed.ts`), `PrompterFeedClient` opens its own socket (`socket.ts`) and marks the feed `lost` after 3 s (`FEED_LOSS_MS = 3_000`) without a snapshot or patch, probing the connection and reconnecting automatically with backoff ([decision 0058](../decisions/0058-prompter-heartbeat-and-feed-loss-threshold.md)).
- **Viewer path at scale:** for script readers in `view` mode, `packages/server-core/src/sync/viewers.ts` materialises snapshots from checkpoints and log tails without holding rooms open and caches up to 512 encoded `VIEW_SNAPSHOT` answers (LRU) across concurrent rundowns and stories; `packages/server-core/src/sync/viewer-counts.ts` batches per-document reader counts over `CONTROL` `viewers_counted`.

## The Prompter window

Opening Present on prompter launches `/s/<rundown>/prompter` (`apps/web/src/screens/present/prompter/`):

- Draws only the projected spoken blocks (speaker names, parentheticals and dialogue) in rundown row order, classifying story direction from the first strong letter (ignoring digits, punctuation and combining marks while keeping extended-Latin and CJK scripts left-to-right), applying per-block `dir="auto"`, Arabic and Persian cursive typography (zero letter-spacing, no uppercase transform on Arabic speaker cues and `1.55` Arabic line height shared across rendering, remote scroll and keyboard stepping), an eye-line chevron on the reading edge under both normal and beam-splitter mirrored views (`rtl !== mirror`), and local view controls for Text size, Dark and Mirror persisted for that window alone rather than in user preferences.
- Stores the last received feed in browser storage (`manent.prompter.feed.<rundownId>`) so a window opened offline or during a drop keeps showing the last received text immediately.
- Displays clear operational states: `Live`, `Nothing has been sent yet`, `Feed lost hh:mm:ss — showing last received` (resuming `Live` automatically without a reload when frames return) and `Link refused`.

## Prompter file output

[Decision 0057](../decisions/0057-plain-text-prompter-files.md) defines the desktop folder output format: `run-order.txt` (tab-separated rows including header rows) plus one `NN-<slug>.txt` file per story in `UTF-8` (no byte-order mark), `Windows-1252`, `UTF-8 with BOM` (for Windows prompter software reading Arabic and right-to-left scripts) or `Windows-1256` (complete WHATWG Arabic codepage), with CRLF line endings, `?` substitution counts for unencodable characters, and hidden-temporary atomic renames so polling readers never observe partial files. The desktop local node implements this folder writer under `packages/local-node/src/prompter-files/`.

## Known limits

- First transfer can preserve a rundown and its History without the send trail. History alone cannot prove which words reached the prompter. A receiving operator must verify the destination feed and explicitly send the reviewed words if needed.
- With approval required, Send previous on a row that an altered client moved to another slug of the same story can return that slug's earlier text from a version a person sent. The interface never moves a row's link.
- Starting prompter file output again does not delete story files an earlier run left in the folder. `run-order.txt` lists only the current ones.
- Prompter file output and the MOS 2.8.5 / Autoscript WinPlus-IP bridge are verified against Manent's own reader and mock servers, not against real studio hardware.
- Viewers are not shown as a count in the interface.
- Prompter-feed staleness passes on `D-small` (`p99` 251 ms across 5 processes, 1,100 samples in [../benchmark/report.md](../benchmark/report.md)); `rundown.w5` 200-viewer fan-out latency remains to be published.
