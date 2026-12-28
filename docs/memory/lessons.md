# Lessons

Mistakes and near-misses, newest first, each with the rule that now prevents it. Read the ones that touch your change before you start. Add one when a review finding or an incident shows a class of mistake, not a single slip.

Each lesson has a title, a date and four parts: what happened, how it was caught, the rule, and what enforces the rule. "Enforced by" names the check or test file in backticks, or begins "Nothing yet" and says what will. A lesson is not rewritten after it merges, except to fix a typo or to update "Enforced by" when a check arrives.

## Check the actual installer and every exit separately

- Date: 2026-12-28

### What happened

The same desktop version produced different installer hashes in a source build and a Stable rehearsal. A successful content comparison also preceded an incomplete quit on two macOS attempts.

### How it was caught

The direct upgrade matched the installer names and SHA-256 values against the rehearsal. The launcher reported success while an app process was still visible. Linux also printed native termination messages.

### Rule

Record the source, channel and installer digests together. Report data recovery and process exit separately. Keep the first outcome when repeating a job and distinguish an eventual pass from a fix.

### Enforced by

`tools/check-upgrade.ts` and `tools/test/check-upgrade.test.ts`.

## Finish the writes created by leaving a session

- Date: 2026-12-28

### What happened

A direct installer upgrade reached the expected offline text and then the expected synchronised text on macOS. A database transaction ran after close during shutdown. A second run also found the app still running when the check tried to inspect the store.

### How it was caught

The installer log identified a deferred write but did not identify its document. A separate service test showed that closing the last editor could queue an automatic version after the final flush. With two editors an extra transaction could still arrive after draining that queue. A late replay and a relay update could also reopen a closed room.

### Rule

Finish editor departures before the final drain. Refuse later replay requests with a retryable answer. Reconcile server changes on the next relay. Wait for the operating system to report process exit before reading the closed store.

### Enforced by

`packages/server-core/test/history-service.test.ts`, `packages/server-core/test/replay.test.ts`, `packages/server-core/test/ingest.test.ts` and `tools/check-upgrade.ts`.

## Check the server independently of the first frame

- Date: 2026-12-28

### What happened

A freshly installed desktop app drew its window before the embedded server was ready for sign-in. The upgrade check started its first transfer too early.

### How it was caught

All three operating systems reached the public app’s first frame and reported the expected version, then stopped at the initial request to sync. No candidate had opened the profile at that point.

### Rule

Probe actual reachability before the baseline transfer. Verify the opposite state after stopping the server and before checking offline work. Keep the first frame and the transfer as independent requirements.

### Enforced by

`tools/check-upgrade.ts`.

## Compare the browser and the audit library independently

- Date: 2026-12-28

### What happened

A Firefox content process stopped during the language audit. The same native exit occurred with the optimising compiler disabled. Waiting for a reload and separating accessibility tags had not prevented it.

### How it was caught

Windows recorded a process access violation. On macOS the operating system matched the crashing module to the Firefox build supplied by Playwright 1.65.1. A newer audit library alone still saw a page crash. With Playwright 1.66.1 and the original axe version, two consecutive local runs completed all six language and theme cases.

### Rule

Change one dependency at a time against the same page and rule set. Check the real browser process and match the runner, container image and software report. Keep measurements made with an older browser attached to that browser.

### Enforced by

`e2e/i18n/rtl-and-locales.e2e.ts`, `bench/test/tiers.test.ts` and `bench/test/report.test.ts`.

## Control the reply under test separately from startup

- Date: 2026-12-28

### What happened

The first demo bar and the seed check both request the demo description. Holding every reply for a timing test could exhaust the seed check’s 2.5-second deadline before the press.

### How it was caught

The Windows job stopped at the seed assertion before mouse down. Holding only delivery of the bar’s response on macOS Firefox reproduced the missed command twice on the earlier build. The revised build passed three times.

### Rule

Let the seed check complete under its normal deadline. Hold the bar’s own response only. Expect one command, the script route and a visible bar after release.

### Enforced by

`e2e/interface/demo.e2e.ts`.

## Check the button when the view changes

- Date: 2026-12-28

### What happened

The demo reply could arrive before a press but move New script after the press began. Waiting inside the request protected only the other ordering.

### How it was caught

In a controlled macOS Firefox run, delaying delivery to the view moved the button by 39 pixels before release. Two profiles each missed both presses. The four matching controls with the reply arriving during the press ran one command each.

### Rule

Make the first display wait for a held button at the point where the view receives the change. Check both orderings with a real pointer and count commands as well as checking navigation.

### Enforced by

`e2e/interface/demo.e2e.ts`.

## Separate a setup timeout from a failed writing action

- Date: 2026-12-28

### What happened

A browser job named for offline edits stopped while opening the script. An accessibility audit stopped inside the Firefox page process on the same screen in two languages, even after starting a separate browser for each language.

### How it was caught

The Windows job was still at the Library address after the click. Both accessibility reports ended during the Language Preferences scan. A fresh tab on macOS set the expected direction directly in all six audit cases.

### Rule

Record the last completed interaction before diagnosing a later edit. Keep the full audit and its deadlines. Correlate the last observed rule with browser process evidence before attributing a crash to that rule.

### Enforced by

`tools/test/ci-workflow.test.ts` and the manual Windows Firefox checks in `.github/workflows/e2e.yml`.

## Separate a history check from earlier demo activity

- Date: 2026-12-28

### What happened

The final history scenario could time out before its offline step. A new script received repeated busy replies after unrelated suites had used the same demo. Separately, closing a page between language changes still left Firefox vulnerable to a content process crash during later accessibility checks.

### How it was caught

One exchange recorded a refusal every second. Another reached three acknowledged writes and zero waiting changes, but the acknowledgement was only 1.7 seconds old when the five-second check ended. The status needs two quiet seconds. A separate local run reached the loaded-room limit without refusals. The precise cause of the hosted pressure remains open.

### Rule

Start the six history scenarios together on a fresh disposable demo. Exercise repeated refusals separately, checking the delay, the absence of early pushes and the exact text after acknowledgement. Give each Firefox locale and colour scheme a separate browser process for the full accessibility walk. Keep the same rules, surfaces and deadlines.

### Enforced by

`e2e/history/history-flows.e2e.ts`, `packages/sync-client/test/initial-order.test.ts` and `e2e/i18n/rtl-and-locales.e2e.ts`.

## Retire a pending subscription on close

- Date: 2026-12-28

### What happened

The Library could close a new script while the server was still answering. A late confirmation arriving during the next visit’s creation request reduced the number of outstanding subscriptions below zero. The next incomplete exchange then missed its retry. A refusal of the state vector sent beside a subscription could also replace the server’s requested wait with a shorter one.

### How it was caught

A controlled test held the second creation reply and delivered the old confirmation first. Across both visits the client sent two subscription requests and missed the expected third request. A separate test sent a three-second rate limit followed by a response saying the script was no longer subscribed. The client tried again after one second.

### Rule

Withdraw outstanding subscriptions when closing. Count a confirmation only against an outstanding request. While waiting to retry, keep the original delay when the server also refuses the accompanying state vector. Verify the exact writing after acknowledgement.

### Enforced by

`packages/sync-client/test/initial-order.test.ts`.

## Keep a pressed button under the pointer

- Date: 2026-12-27

### What happened

An answer about the demo could insert a bar above New script. In Details, an answer about the author could add a line above Script settings. A press that began before the answer could end outside the button.

### How it was caught

In Firefox, delivering the answers during a held press moved the controls by 39 and 40 pixels respectively. The Library remained open in the first case and the direction choices stayed hidden in the second.

### Rule

Defer the layout change until the press ends. Deliver the reply during a real press in the regression check and verify that the intended action completes once. Never repeat the click to compensate for a missed release.

### Enforced by

`e2e/interface/demo.e2e.ts`, `e2e/editor/ruler.e2e.ts` and `e2e/i18n/rtl-and-locales.e2e.ts`.

## Keep the first sync retry with its connection

- Date: 2026-12-27

### What happened

A script could stay saved locally with changes waiting when the last part of the initial exchange arrived without the subscription confirmation. A replacement connection could inherit the previous connection’s spent retry.

### How it was caught

In a controlled Firefox run, withholding the initial replies but delivering the final message reproduced two history timeouts. One script had six changes waiting despite two successful creation requests. A separate test disconnected the client before confirmation and found that the new connection did not retry.

### Rule

Keep queued writing on the device until the subscription is confirmed. Retry once when the first exchange ends without confirmation. Ignore a late duplicate and give each new connection its own retry. The original browser reports lacked message traces, so the precise cause of those incidents remains uncertain.

### Enforced by

`packages/sync-client/test/session.test.ts` and `packages/sync-client/test/workspace-subscription.test.ts`.

## Check the passage before expecting a review

- Date: 2026-12-25

### What happened

The two-tab check relied on the save status to establish that both people had changed the same speech. An edit in another paragraph can also sync successfully.

### How it was caught

Restoring the previous selection one frame after placing the caret in WebKit sent the second writer’s words to the last action. Both edits were present and there was no shared passage to review. This reproduced the timeout. The original report did not record the selection.

### Rule

Check both ends of the editor selection before typing. Repeat only the placement if needed. Compare the complete scripts before reconnecting, after merging and after choosing a wording. Allow either order of concurrent insertions while requiring every editor to agree.

### Enforced by

`e2e/offline/tabs.e2e.ts`.

## Watch the result of a reset without repeating the action

- Date: 2026-12-25

### What happened

The test tried to reconnect and reload inside a retry loop. The app completed its own navigation while the test was waiting for a control on the outgoing page. The timeout reported an earlier studio identity.

### How it was caught

A browser trace showed the new identity being saved and the chooser opening during the attempt to reconnect. A separate stop test found the tab still connected when it asked the supervisor to kill the server.

### Rule

Keep the retry loop observational. Check that the identity changes, then check both writers after they reconnect. When the user requests a stop, close the requesting tab’s main link before the request. A status report alone cannot establish that the user requested a stop.

### Enforced by

`e2e/demo/reset-forgets.e2e.ts`, `apps/web/test/demo-stage.dom.test.tsx` and `e2e/interface/showcase-controls-and-resilience.e2e.ts`.

## Follow test dependencies beyond imports

- Date: 2026-12-24

### What happened

A workspace graph missed integration tests that launch the server and checks that read interface text and styles directly. A rename into documentation could also hide the original source path.

### How it was caught

Review traced the server process and the interface checks to their consumers. A temporary Git repository reproduced the missing side of a rename.

### Rule

Inspect both paths of a rename. Include consumers that launch a process or inspect a file. Choose full verification when the scope is uncertain and reject a skipped job that the plan required.

### Enforced by

`tools/test/ci-classify.test.ts` and `tools/test/ci-workflow.test.ts`.

## Check the writer as well as the fonts at startup

- Date: 2026-12-24

### What happened

The desktop app waited to read font files, but two PDF writers still loaded PDFKit and its font engine before the first export. Moving that import to the first export also produced a separate browser file that the web installer would download immediately.

### How it was caught

The desktop build graph showed both static imports. A production web build placed the new file in the initial cache.

### Rule

Load the shared writer when an export starts. Check the desktop import graph and the web cache manifest separately. Keep the writer available after offline preparation.

### Enforced by

`tools/test/desktop-build.test.ts`, `apps/web/test/build.test.ts` and `packages/formats/test/reports.test.ts`.

## Check which copy survives a move before discarding a duplicate

- Date: 2026-12-24

### What happened

Two devices moved the same heading. The first local copy lacked another writer’s typing. A later copy matched the live heading, so the server discarded it and then replaced the live heading with the first copy. The newer words disappeared from both the script and Recovered text.

### How it was caught

A randomised history test found the loss. Eleven operations reproduced it with two writers and two devices each. A separate test showed that device recovery also removed the later copy before comparing the alternatives.

### Rule

Give the merger every copy. When a later copy matches the live block, keep the first copy for review if it would directly replace that block. Test the final script as well as the recovery items. Keep ordinary edits and independent insertions working.

### Enforced by

`packages/testkit/test/history-fuzz.test.ts`, `packages/revisions/test/merge-doc.test.ts` and `packages/sync-client/test/recovery.test.ts`.

## Distinguish an unanswered subscription from a skipped reply

- Date: 2026-12-23

### What happened

The first studio view could stay empty even with an open socket and a successful creation response. Replying to a connection probe does not acknowledge the studio subscription.

### How it was caught

A controlled Firefox run withheld the first two subscription acknowledgements but delivered state vectors and probe replies. The project list missed its deadline. A second test skipped an unsupported acknowledgement and found that the following state vector could trigger an unnecessary reconnect.

### Rule

Remember why the client retried. On first sync, a state vector after a timed-out request and a second unanswered subscription is grounds to replace the connection. Keep waiting if the first reply was skipped or acknowledged. Record message kinds without identifiers or content when diagnosing a missing list.

### Enforced by

`packages/sync-client/test/workspace-subscription.test.ts` and `e2e/test/index-frames.test.ts`.

## Account for each connection reading the same log

- Date: 2026-12-23

### What happened

The server and its checkpoint worker each cached pages from the same document database. Their resident memory could rise with the log even when edits kept the script short.

### How it was caught

A diagnostic replay of 288,000 edits on Linux arm64 with Bun 1.4.5, one CPU and 1 GiB varied only the document cache target. Two runs per setting produced the same checkpoint length and sequence. Smaller caches reduced resident memory after collection. The replay batched writes and did not measure eight hours of network activity.

### Rule

Compare retained objects, database pages and process memory separately. Change the document cache independently of durability. Confirm the checkpoint and the final text before interpreting a lower memory reading.

### Enforced by

`packages/storage/test/queries.test.ts` checks cache size, journal mode, durability and reopened log entries. `bench/server/soak.bench.ts` checks server memory growth and agreement.

## Keep the typing position when a device changes copies

- Date: 2026-12-21

### What happened

The server preserved the position of a replayed insertion, but a device could still write a matching line by replacing the middle between shared ends. After another writer removed the line without seeing the insertion, the device recovered the wrong characters. For example, inserting “draft ” before “draft” could leave the space before the recovered word.

### How it was caught

A two-device simulation lost a complete marker after a split and a join. The marker’s final characters had moved to its beginning. Tests reproduced it during replay and during composition in the previous document. Another test found earlier typing attributed to the latest edit after a second change of copy.

### Rule

Use the original character positions on both server and device. Count only edits beyond the sent boundary, or the update just received from the old copy. Apply the result as one observable edit. Test the recovered words after an unseen deletion as well as the text before deletion.

### Enforced by

`packages/testkit/test/history-fuzz.test.ts`, `packages/sync-client/test/move.test.ts` and `packages/server-core/test/replay.test.ts`.

## Make a document reservation safe to repeat

- Date: 2026-12-21

### What happened

Creation wrote a location and then granted each role separately. An interruption could leave a location with no owner. A repeat request treated the location as complete. Grouping the grants also exposed a second boundary. The location can survive a restart before the separate document log has its first row.

### How it was caught

A test interrupted a workspace grant after its first write. A second test interrupted creation of the document log, reopened the SQLite files and subscribed as the original owner. The subscription raised an exception before the owner could finish creating the document.

### Rule

Commit the location and permissions in one control transaction. Check access before looking up the log. When an authorised subscription reaches a reserved location before the log exists, return a temporary busy response. A repeat creation must preserve the original grants.

### Enforced by

`packages/server-core/test/access.test.ts`.

## Check the receiving application after a clipboard transfer

- Date: 2026-12-21

### What happened

A browser reported the expected text inside the copy handler and offered both plain text and HTML on paste. The next editor received an empty string. Treating the copy event as a receipt would also have allowed a cut to remove the only copy of the writing.

### How it was caught

In the Windows WebKit test the copy handler held all 106,006 characters. The following trusted paste held zero. A separate control with ordinary browser selection transferred text while a cancelled copy with custom data did not.

### Rule

Read the actual paste at the destination. Check that the editor keeps focus and the intended selection and leaves no temporary content behind. Keep a missing clipboard object from reaching a destructive cut fallback. Test both the receiving field and the section boundaries left in the editor.

### Enforced by

`packages/editor/test/identity-clipboard.dom.test.ts` and `e2e/typesetting/matrix.e2e.ts`.

## Separate studio adoption from temporary file removal

- Date: 2026-12-21

### What happened

The locale seeder reopened every script to read its final blocks. A busy staging file could then keep the sign-in request waiting after the studio was durable.

### How it was caught

A seed driver counted repeat subscriptions. A test held directory removal open and observed that a successful sign-in still waited. The original browser timing alone could not identify which server operations were slow.

### Rule

Read anchors from the last accepted document while it is open. Keep file flushes and the directory transaction before the sign-in reply. Track private staging cleanup through shutdown, including transient file locks.

### Enforced by

`packages/demo/test/locale-seeder.test.ts` and `apps/server/test/locale-seed.test.ts`.

## Check the wording recovered after a second edit

- Date: 2026-12-21

### What happened

After offline changes were replayed, the merged block read correctly. Another writer then removed it without seeing those changes. Repeated words had let the replay credit the insertion to the wrong character positions, so the writer recovered a fragment spanning the end and beginning of two phrases.

### How it was caught

A simulation with three writers reported a missing acknowledged line. In a smaller case, a writer inserted “Take two. ” before “Take one.” and a collaborator added “Scene. ” at the front. Removing the block from an older copy left “two. Take ” in Recovered text.

### Rule

Use the positions of the original typing. When a prefix or suffix has shifted them, require a unique match and check that subtracting the insertion restores the current text and marks. Verify the exact wording recovered after a later removal as well as the merged block.

### Enforced by

`packages/server-core/test/replay.test.ts` and `packages/testkit/test/simulation-rebuild.test.ts`.

## Leave time for delivery after reconnecting

- Date: 2026-12-21

### What happened

Several short connections could carry the longest retry window forward even after the server greeted the editor. One retry could consume almost the entire time allowed for all editors to agree.

### How it was caught

In one controlled 20-crash run on macOS arm64 with Bun 1.4.5, one editor drew a 29,999 ms wait after the last connection attempt was refused by the network. It reconnected with 104 ms left. All three editors had acknowledgements for their own lines. Two were still 41 lines behind. This demonstrates a timing risk without establishing that any line was lost.

### Rule

Limit the delay carried forward when an established socket disappears without a close frame. Preserve full backoff when a server sends a refusal, including after greeting the client. Exercise both paths and check ordered content independently of acknowledgements.

### Enforced by

`packages/sync-client/test/link.test.ts` checks the retry sequence. `packages/testkit/test/kill-recover.test.ts` checks acknowledged lines and eventual agreement with real sockets and random retry delays.

## Check the receiving window before reporting a script ready

- Date: 2026-12-21

### What happened

An empty outbox and a response from the server let a window report **Synced** while received writing waited for a frame or the end of text composition. During a reconnect a listener could read the document after deletions but before the accompanying insertion. A second desktop window could inherit snapshot readiness while still displaying the older text.

### How it was caught

Tests held a frame, nested two composition holds, read the text inside a status listener and let a second window fall behind a local node with the cloud offline. The listener saw an empty line instead of the incoming word. The second window reported a ready snapshot before applying the edit.

### Rule

Treat acknowledgement and application as separate facts. Check readiness where the document is read, including during synchronous notifications. Test the transition with a held frame and a reconnect that changes nothing. A ready window cannot vouch for messages still in transit.

### Enforced by

`packages/sync-client/test/session.test.ts`, `packages/sync-client/test/overlaps.test.ts`, `packages/sync-client/test/multi-tab.test.ts` and `packages/sync-client/test/via-local-node.test.ts`.

## Distinguish a finished command from a measured scenario

- Date: 2026-12-16

### What happened

Stopping a long benchmark before it wrote its measurements left a successful command exit and a report with no samples. Counting the exit alone would have given an interrupted run a pass.

### How it was caught

The server soak stopped after about two hours and 21 minutes of its eight-hour workload. The report recorded `not_measured` and no final memory or agreement metrics.

### Rule

Read each scenario outcome and confirm its expected samples, source and limits. Preserve the reason for an interruption. Keep evidence from a completed workload separate from any other workload scheduled after it.

### Enforced by

Nothing yet checks release summaries automatically. Inspect the result file for each scenario before reporting a pass.

## Pause only a connection that the caller can resume

- Date: 2026-12-16

### What happened

The demo stopped reconnecting through a shared transport after the supervisor confirmed a stop. This also blocked the separate prompter socket in a hidden window. Waking the main sync link did not wake the prompter.

### How it was caught

A simulated outage left a prompter without a new subscription in both a leader and a follower. The network had returned but the hidden window still held the earlier supervisor response.

### Rule

Keep dedicated connections independent of the main link. Check supervisor status in the background during a confirmed stop. Test both tab roles, the person’s own offline choice, restored connectivity and closing a feed while a retry is pending.

### Enforced by

`apps/web/test/connection.test.ts` and `apps/web/test/demo-stage.dom.test.tsx`.

## Separate workspace creation, subscription and connection readiness

- Date: 2026-12-16

### What happened

A successful HTTP response could leave a new studio with no projects when its socket had stopped answering. A second tab could also request a subscription before the server had confirmed creation.

### How it was caught

A controlled browser connection went silent after the private subscription. The workspace request succeeded but the stored index had no server sequence. A separate two-tab simulation recorded an early subscription. A delayed reply test caught a probe that could disconnect healthy readers.

### Rule

Wait for creation before refreshing a subscription. Share a single connection check across stalled subscriptions. Treat incoming messages as evidence of progress for this check alone. Keep the ordinary heartbeat and the second subscription deadline.

### Enforced by

`packages/sync-client/test/workspace-subscription.test.ts`.

## Finish the offline status after a refused cache write

- Date: 2026-12-16

### What happened

A download could succeed and the cache could still refuse to store it. The page then received progress without a final status.

### How it was caught

A cache accepted one asset and refused the next. The readiness operation rejected after reporting that it was warming.

### Rule

Count only completed cache writes. Report partial readiness after a refusal and keep the successful entries so a retry can request just the missing assets.

### Enforced by

`apps/web/test/sw-manifest.test.ts`.

## Bound the number of copies held during a restore

- Date: 2026-12-16

### What happened

Restoring a large script could hold several full representations at once. Checking a previous version, planning and writing replacements each read some of the same data again.

### How it was caught

The 2,000-page workload ran out of memory under a 1 GiB limit. Tests tracing replay and block access exposed duplicate reads. Removing those reads alone does not establish a pass under the memory limit.

### Rule

Finish replay before creating the working copy. Use the same materialised input for the plan and the saved version. Recheck the latest version inside the transaction in case a newer version arrived. Preserve the writer’s transaction boundaries.

### Enforced by

`packages/server-core/test/history-restore.test.ts` and `packages/crdt/test/block-ops.test.ts`.

## Store the loss of approval with the link change

- Date: 2026-12-16

### What happened

Changing a rundown link and changing it back during a busy withdrawal could leave a previous approval available on restart. A delayed cleanup could also remove a newer approval.

### How it was caught

A test reopened the same store before the status retry ran. Earlier words returned. A separate test approved a replacement while cleanup was pending.

### Rule

Commit the changed link and the loss of approval together. Test both restart and rollback. Check which send a delayed cleanup refers to before clearing anything.

### Enforced by

`packages/server-core/test/prompter-approval.test.ts`.

## Treat an empty clipboard transfer as no edit

- Date: 2026-12-16

### What happened

The clipboard could advertise two formats while providing neither. Pasting the empty slice deleted the selection or used the pending cut identity.

### How it was caught

A paste across two selected blocks removed writing. A later paste of the original cut lost its first-paste behaviour.

### Rule

Check for content before replacing a selection. Only consume the cut when the paste actually changes the document.

### Enforced by

`packages/editor/test/identity-clipboard.dom.test.ts` and `packages/editor/test/sections-paste.test.ts`.

## Retire outstanding workspace reads after seeding

- Date: 2026-12-16

### What happened

An older list could repopulate the cache after a translated studio became available. Its readers could then open the wrong workspace.

### How it was caught

Two tests held the earlier reply across seeding and checked the request count and the studio that opened.

### Rule

Invalidate outstanding reads as well as settled values. Return the new list for the same language to readers of a superseded reply.

### Enforced by

`apps/web/test/api-cache.test.ts` and `apps/web/test/library-locale-workspace.dom.test.tsx`.

## Keep the SQLite log with the database pages it covers

- Date: 2026-12-16

### What happened

A checkpoint could move a committed edit into the database after that file had been copied. A later write could then reuse the beginning of the write-ahead log before the copy reached it. The recovered files opened cleanly with an earlier version of the script.

### How it was caught

A two-edit example copied the main file, ran a passive checkpoint, wrote to a different page and copied the log. The live writer still held both edits. The copy held only the first, even though its integrity check passed. Holding a read transaction across both reads kept the second edit available.

### Rule

For a protected copy, start a real read on each active database and keep the connection open until copying ends. Check that the project was covered, release the readers on interruption and keep an unprotected control. A clean integrity check does not establish that every expected edit is present.

### Enforced by

`packages/storage/test/wal-read.test.ts` and `bench/test/power-loss-readout.test.ts`.

## Count edits separately from document blocks in recovery checks

- Date: 2026-12-15

### What happened

Creating a block for every short marker kept a growing document in each editor and both servers. A 50-copy run exhausted the shared 1 GiB limit while opening a fresh reader.

### How it was caught

In a Linux arm64 container with one CPU and 1 GiB, a diagnostic run still held more editor data after each collection. Keeping 16 separate edits in a paragraph reduced the number of blocks. The original layout still needs its own control.

### Rule

Keep the writer, schedule and exact acknowledgement checks intact. Check the same complete lines in the live view and replay. Record the layout with each result and qualify the one-block control separately.

### Enforced by

`packages/testkit/test/integration.test.ts` and `bench/test/power-loss-readout.test.ts`.

## Keep recovery independent of demo preparation

- Date: 2026-12-15

### What happened

Starting a server on a bare store also started a sample studio. Each recovery reader could repeat the work. A temporary SQLite journal disappeared as the live directory was being copied.

### How it was caught

The live-copy run stopped in the studio staging directory. A start-up test reproduced the unexpected directory with both a missing and an unreadable demo marker.

### Rule

Check for an installed demo before starting new sample work. Preserve the existing path for resuming work already under way. Keep the live copy and writer checks intact.

### Enforced by

`apps/server/test/main.test.ts` and `bench/server/power-loss/power-loss.bench.ts`.

## Retry a status without sending or revoking later words

- Date: 2026-12-15

### What happened

An approved story could still show its old status after a busy write. A queued withdrawal could also become obsolete when an editor approved a replacement. A desktop transfer needs to distinguish these pending changes from a request to send words.

### How it was caught

A test held a status write while the spoken text changed. A second test changed a link while the studio was busy, then either approved the replacement or left it alone. Both verified the wording visible to a new prompter reader.

### Rule

Hold transfer while the affected rundown has work outstanding. Read the live row and its latest send on retry. A withdrawal applies only to its original send. Never infer a fresh approval from a transferred position or a timer.

### Enforced by

`packages/server-core/test/prompter-approval.test.ts` and `packages/server-core/test/adopt-rundown.test.ts`.

## Check file ownership before reading and again before saving

- Date: 2026-12-14

### What happened

A file could arrive for one person and be opened by another after a delayed read. An import from Private could also create a shared project. The earlier Library command checks covered only part of the journey.

### How it was caught

In an isolated two-person simulation with separate device stores, a second studio member could read all 19 lines of a synthetic Fountain file and had editing access. Creating a new script in Private kept it out of the shared index. Separate delayed-delivery tests replayed the saved journal to identify the actual recipient. These tests used synthetic data and do not establish a customer incident.

### Rule

Capture the person and destination at receipt, check them again after asynchronous work and confirm actual index membership before reopening. When the destination is unknown, never select a shared studio by default. Inspect the second person's access as well as the first person's screen.

### Enforced by

`apps/web/test/private-upload.dom.test.ts`, `apps/web/test/inbound-files.dom.test.ts`, `apps/web/test/file-drop.dom.test.ts` and `apps/web/test/file-receipt.dom.test.ts` cover delivery into the web application. Follow the [file import isolation checks](../development/testing.md#file-import-isolation).

## Separate a missing reply from a missing write

- Date: 2026-12-14

### What happened

An index creation request could wait indefinitely before the first subscription started its own timer. The rest of the connection could remain online.

### How it was caught

A local Bun 1.4.5 test on macOS with synthetic SQLite data withheld the first reply after the server had committed the index. The client was still waiting after 15 seconds. A separate simulated connection kept its private index in sync while the workspace list stayed empty. These controls do not establish the cause of a particular browser timeout.

### Rule

Check the request before the subscription. A retry must preserve identity, check the destination again and leave a matching existing row unchanged. Exercise explicit refusals, cancellation and a lost reply after commit.

### Enforced by

`packages/client-web/test/index-creation.test.ts` checks cancellation and distinct responses. A lost reply after a real commit still needs a separate integration check.

## Track the writer after sharing the script

- Date: 2026-12-14

### What happened

The first process check for live recovery copies used the process that created the script. Sharing stops that server, grants the editors access and starts a new writer. The check refused the first observation even though the new writer was committing changes.

### How it was caught

The real five-copy exercise stopped at the first copy on Linux and macOS. A smaller test started with a setup process, used a second one for two copies and replaced it before the third.

### Rule

Take the process identity at the first observation after setup. Keep it for the entire run. Require the same writer before every copy and after every fresh reader closes. Test a planned setup restart and an unexpected later replacement together, then exercise the real setup.

### Enforced by

`bench/test/power-loss-readout.test.ts` and `bench/server/power-loss/power-loss.bench.ts`.

## Keep the selected studio with the action that started there

- Date: 2026-12-14

### What happened

The Library could show one studio while New script and Import asked for the first studio on a later list. A changed answer sent the file to a different workspace. An earlier save could also open its script after the person moved away.

### How it was caught

A test held the second request while the Library showed the French studio. The next answer named only an English room. A separate test held the role lookup across two visits to the same unlisted workspace. The earlier role could still allow creation. A file selected while the studio was writable could finish reading after write access ended.

### Rule

Keep a pending action with its person, destination and visit. Use the displayed studio for a new script and the whole file selection, including Import again after opening a known file. A remembered empty list can still identify a personal desk offline. For an unlisted shared target, require a current role and discard a reply from a previous visit. Check again before starting a write and before navigating.

### Enforced by

`apps/web/test/library.dom.test.tsx` and `apps/web/test/import-workspace.dom.test.ts`.

## Recheck a review after asking who wrote a line

- Date: 2026-12-14

### What happened

An unanswered author lookup could leave a saved passage invisible in To review. Another device could settle the item before the answer arrived. A late reply could then reopen the same item.

### How it was caught

A controlled lookup held both versions on the device while the visible count stayed at zero. Other tests settled the entry or moved leadership before answering.

### Rule

Bound the optional lookup and use the existing unnamed presentation if it cannot answer. Recheck the current entry and leadership after waiting. Leave the device copy in place until the private entry and pending local changes are saved.

### Enforced by

`apps/web/test/review-attribution.test.ts`.

## Observe the original demo before deciding that a reset finished

- Date: 2026-12-14

### What happened

The reset status and the demo identity arrived independently. A late reset status could name the replacement as the demo to wait for, leaving the screen stuck. A short reset could also pass between two status readings.

### How it was caught

A controlled sequence delivered the new identity before the reset status and another omitted the intermediate status. A personal edit awaiting storage showed why hiding the editor as soon as the identity changed could also prevent recovery.

### Rule

Keep the first named demo during the visit. Wait for a different named answer while the server is running or resetting. Keep the editor available while any local write is pending or needs recovery. Recheck the tab’s save status before requesting one reload.

### Enforced by

`apps/web/test/resetting-screen.dom.test.tsx`.

## Keep a live writer throughout recovery observations

- Date: 2026-12-14

### What happened

Copying the same files after a writer exits can keep returning every acknowledged line. The recovery measurement can then report no loss despite the absence of new writing.

### How it was caught

On a one-CPU Linux system limited to 1 GiB, the server process disappeared during a standard run. Acknowledgements, server sequence and reader line count stayed unchanged after copy ten. The run reported zero missing changes across all fifty copies. A stopped writer was then reproduced before a copy, during the copy and before the reader closed.

### Rule

Check the original process before each copy and again after its reader finishes. Stop the scenario if the process has exited or been replaced. Preserve an earlier miss even when the later reader saw every line. Repeated adjacent counts alone do not establish an exit.

### Enforced by

`bench/test/power-loss-readout.test.ts`.

## Keep targeted examples out of random coverage counts

- Date: 2026-12-14

### What happened

Four hundred random replay requests could all give a declared answer while missing one required outcome. Combining the targeted examples with the random count would hide a missing branch of the generator.

### How it was caught

One reproducible sample missed the incomplete reply across the first four hundred requests. The same run reached it with more draws.

### Rule

Check each expected reply and the state left behind in a separate world. Keep the random coverage assertion on the random cases alone. Use enough draws to exercise infrequent replies, with no seed selected for a passing result.

### Enforced by

`packages/server-core/test/replay.test.ts`.

## A receipt must cover a durable request in the right window

- Date: 2026-12-14

### What happened

An offline paper-size change accepted between a desktop snapshot and its change of authority reverted on reconnect. A request received just after that change could disappear when the app closed. Reusing the same sequence number after reopening a window could also turn an old refusal into the answer to a new request.

### How it was caught

Interruption tests stopped on both sides of the first transfer transaction. They checked a paper-size change and a later line independently in the local log, the cloud and another window. An older snapshot with precisely the same writer clocks but different words proved that clock agreement was insufficient. Other cases lost a receipt, reused a sequence in a new window, and paused delivery of two changes at different times.

### Rule

Commit the authority switch with the snapshot. Use the exact earlier bytes to recognise a local prefix. Retain the identity of a setting request through storage, delivery and refusal. Keep the journal independent of the network delay. Verify a whole window closing as well as the node restarting.

### Enforced by

`packages/local-node/test/first-transfer.test.ts`, `packages/local-node/test/transfer-interruption.test.ts`, `packages/local-node/test/handoff-settings.test.ts`, `packages/local-node/test/records.test.ts`, `packages/local-node/test/wake.test.ts`, `packages/sync-client/test/via-local-node.test.ts` and `packages/sync-protocol/test/codec.test.ts`.

## A saved edit can still have work waiting

- Date: 2026-12-14

### What happened

A story had a confirmed edit while its rundown still showed the previous duration. Starting a hand-off before the timer fired, or between admission and commit, could freeze the older duration into the cloud copy. An early attempt to release idle documents also left stale row status when many editors joined together.

### How it was caught

A controlled clock started first sync just before the timing callback and again with the write queued. The tests also reversed the document order, disconnected the last viewer, edited during the wait and held the remaining room capacity for more than a minute. A separate check renewed a prompter lease while the document was going idle.

### Rule

Check the pending work behind the snapshot and check the current data again when the other document arrives. Keep controls and queued writes through a change of room lifetime. Admission pressure must leave a current timing or status change scheduled. A departing reader cannot cancel committed work. A send position is meaningful only in the log that assigned it.

### Enforced by

`packages/local-node/test/rundown-handoff.test.ts`, `packages/server-core/test/adopt-rundown.test.ts`, `packages/server-core/test/prompter-security.test.ts` and `packages/local-node/test/prompter-control-relay.test.ts`.

## Check what survives the first navigation

- Date: 2026-12-14

### What happened

The Library can appear before the desktop has decided whether to open a first script. Someone could expand a Tour group in the Library and find it closed when the new script replaced that screen.

### How it was caught

A controlled first launch held the desktop’s answer while the visitor opened the Desktop group. The first script mounted a different side panel. The card was absent there, although it remained available when the visitor waited for navigation before choosing the group.

### Rule

Keep deliberate choices with the current person for the life of their services. Read the latest choice on each click, including two clicks before the next draw. Check a second person separately.

### Enforced by

`apps/web/test/demo-tour.dom.test.tsx`.

## Follow a request through scheduling and disposal

- Date: 2026-12-14

### What happened

Scheduling a search pass walked every workspace before returning. In the History workload a finished writer left its document but kept its connection. A final convergence timeout also left no record of which editors were waiting.

### How it was caught

A test observed the calls made before the next clock turn. A second opened and closed more writers than the connection limit with the owner still editing. The last join was refused. Comparing script counts and hashes separately distinguishes different lines from the same lines in a different order.

### Rule

Defer queue preparation as well as indexing, and cancel pending callbacks at shutdown. Release each completed writer outside the measured interval. If a convergence check stops, record its final state without sampling the live workload or replacing the original rejection.

### Enforced by

`packages/server-core/test/search-security.test.ts`, `bench/test/history-bench.test.ts` and `packages/testkit/test/kill-recover.test.ts`.

## Keep only the current raw block when reading a script

- Date: 2026-12-14

### What happened

Reading a large script first made every raw block and then held that complete tree while building its normalised copy. History and document reorganisation can both need this operation while other copies are in memory.

### How it was caught

An observation of attribute reads on a synthetic script saw the last raw block before the first block was normalised. A comparison with the original reader checked the exact JSON and stored bytes before and after reloading the document.

### Rule

Normalise each block as it is read. Preserve section order and the omission of empty content. Compare the result with the schema’s own conversion including marks, unknown attributes and empty sections. Check the raw input and encoded bytes independently.

### Enforced by

`packages/crdt/test/mapping.test.ts`.

## Keep review items separate from a reusable synced copy

- Date: 2026-12-14

### What happened

Comparing edits at reconnect encoded the complete synced copy, loaded another document and applied the same update to both. Reusing a fully loaded copy removes these steps. A nested attribute in the other writer’s wording could then give a review item a reference into the copy kept for later comparisons.

### How it was caught

A test changed a nested attribute on a review item and compared the exact saved bytes with the other writer’s. Tests with out-of-order insertions and deletions checked that a copy still awaiting an earlier update kept its independent comparison.

### Rule

Read the wording and state vector before applying the update. Reuse only a complete loaded copy. Keep the returned wording independent of the retained document, including nested attributes.

### Enforced by

`packages/sync-client/test/synced-base.test.ts`.

## Separate an open connection from a document that still needs sign-in

- Date: 2026-12-14

### What happened

A request to create a script or open a studio index could ask for sign-in while the connection kept serving other scripts. The new script kept saying it was syncing, or the studio kept showing an empty loading screen.

### How it was caught

One index request needed sign-in while a second index stayed connected. Another test kept a script saved, delivered the waiting edit after sign-in and checked the server text. Covering every index that had never synced also marked an unsigned personal Library as unavailable.

### Rule

Notify the affected document. Keep the others connected and ignore late replies from an earlier connection. Distinguish a new signed-in studio still awaiting its first list from an offline or local-only Library.

### Enforced by

`packages/sync-client/test/create-sign-in.test.ts`, `apps/web/test/status-facts.test.ts` and `apps/web/test/library-index.test.ts`.

## Keep unresolved page anchors when revising labels

- Date: 2026-12-14

### What happened

An edit visited earlier, unchanged pages to find locks and made a full table of labels even when a document had no anchors. An imported anchor whose block is absent still reserves a label.

### How it was caught

A retained first page recorded reads of its lock, line and label after an edit to a later page. A separate import had no resolved page lock but reserved page number 1.

### Rule

Derive ordinary page numbers directly from their positions only when the anchor list is empty. Check that longer and shorter scripts match a full pagination and retain their unchanged earlier pages.

### Enforced by

`packages/pagination/test/incremental.test.ts`.

## Check the action as well as the sign-in message

- Date: 2026-12-14

### What happened

A saved script could ask a writer to sign in again while the tab still held its earlier sign-in. The message appeared but the command stayed hidden. A reply arriving after a switch could also restore the previous writer.

### How it was caught

A signed-in web session with a saved script requested another sign-in. Its command was absent. A delayed reply was then returned after the active writer, session, script or local saving state changed.

### Rule

Offer sign-in for that saved script without changing other commands’ view of the account. Before applying the answer check that it is for the same writer, the same session is current and the command is still available. Preserve local changes and a personal desk held offline.

### Enforced by

`apps/web/test/sign-in-command.dom.test.ts`.

## Store the relay position with the replacement

- Date: 2026-12-13

### What happened

The desktop could accept a writer’s new line while a different copy was waiting for space. After a restart that line could be mistaken for text both sides had seen. In another case a window awaiting confirmation repeated words already present in the new copy.

### How it was caught

A test held the local store through several cloud moves, accepted a new line and restarted twice. Other tests filled the disk, refused a replacement and let a second person open the document first. A separate replay test distinguished intentional repetitions from a repeated delivery.

### Rule

Make the first paused position durable with the replacement. Check the earlier writer’s authority before following it. Preserve later typing for review and require agreement on the complete script and authorship before treating a replay as shared.

### Enforced by

`packages/local-node/test/paused-recovery.test.ts`, `packages/local-node/test/interrupted-generation.test.ts`, `packages/local-node/test/sqlite-store.test.ts` and `packages/server-core/test/follow-prefix.test.ts`.

## Separate a personal journal from a disposable demo

- Date: 2026-12-13

### What happened

A demo reset detected under another account could discard local writing. Keeping the journal alone allowed an old session to reconnect. Older clean workspaces sometimes lacked both studio markers.

### How it was caught

Browser tests changed the studio in a second tab and reopened an older profile. A remote placement, private index, image or earlier journal could still belong to the old studio. A first draft also had to connect to an empty studio.

### Rule

Check the journal’s own studio before any transfer. Preserve a desk with unknown ownership for local recovery. Before exporting, verify the person, project, saved bytes and permission to read the script, including changes while the read was pending.

### Enforced by

`apps/web/test/personal-seed.dom.test.ts`, `apps/web/test/personal-connection.dom.test.ts`, `apps/web/test/personal-upgrade.dom.test.ts` and `apps/web/test/held-export.dom.test.ts`.

## Keep a pending command with its original person and script

- Date: 2026-12-13

### What happened

Opening the command list could leave focus in a draft until the code loaded. Early typing reached the script. A pending selection could also run under another person after a change of session on the same script.

### How it was caught

Tests delayed the list, entered a command, moved focus, switched accounts and checked the executed action.

### Rule

Take focus when the list opens. Keep input, selection and composition together. Check both the active person’s services and the script before handing over a pending action. An interruption cancels the handover.

### Enforced by

`apps/web/test/palette-opening.dom.test.tsx` and `e2e/formats/import.e2e.ts`.

## Compare original writes before merging a resumed draft

- Date: 2026-12-13

### What happened

A replay could insert the same words twice after a lost acknowledgement. A restart could also move the boundary of the sent edits forward, leaving newer text out of the next draft. On a full disk, the first transfer could miss edits that were outside the local log.

### How it was caught

Crash simulations led to tests with packed updates, intervening settings, two devices and identical text. A deletion hid a different earlier insertion when the final copies alone were compared. Further tests stopped the client after typing beyond the stored sequence and held the first transfer reply while the disk filled.

### Rule

Prove common writes from the original bytes and their clocks. Preserve the exact boundary of a replay across restarts. Keep later writing for review when the earlier draft cannot be reconstructed. Reconcile outstanding window edits when a transfer opens the relay.

### Enforced by

`packages/crdt/test/updates.test.ts`, `packages/server-core/test/replay.test.ts`, `packages/sync-client/test/move.test.ts` and `packages/local-node/test/held-transfer.test.ts`.

## Keep a refused edit outside the acknowledged copy

- Date: 2026-12-13

### What happened

A setting could be acknowledged after an earlier change to the script was refused. The cumulative acknowledgement then covered both entries in storage. If the application stopped before receiving the fresh copy, the next session could treat the missing words as an intentional deletion.

### How it was caught

The desktop fault simulation stopped after a setting acknowledgement. A focused test opened the same store again, checked the original writing and replayed the remaining changes into a fresh copy.

### Rule

While waiting for a replacement after a refusal, retire only the settings that were accepted. Keep the refused edits, their clocks and the starting copy together until recovery can replace them.

### Enforced by

`packages/sync-client/test/recovery.test.ts` and `packages/testkit/test/desktop-simulation.test.ts`.

## Check the studio before sending an old draft or clearing local work

- Date: 2026-12-13

### What happened

Changing demo studios could clear a script kept only on the desktop when another person signed in. On restart a pending hand-off could also send the first studio’s text to its replacement. Forgetting the source when hiding the demo made it impossible to distinguish a return to the same studio from a different one.

### How it was caught

Tests changed the studio after a local save, after a refused hand-off, while offline and during a delayed reply. Two more cases restored the demo after restarting in a clean workspace. An older desk with no source, an empty project directory with pending upstream settings and a project containing only an image exposed gaps in checking the document list alone.

### Rule

Keep a dormant source identity separately from active demo visibility. Verify a remembered identity before cloud access. Recheck the whole desk, including upstream records, images and held writes, before replacing a disposable cache. Keep unassessed work on the device and make sure local export still works.

### Enforced by

`packages/local-node/test/legacy-source.test.ts`, `packages/local-node/test/reseed-keeps-private.test.ts`, `packages/local-node/test/reseed-unknown.test.ts`, `packages/local-node/test/seed-association.test.ts` and `packages/local-node/test/user-switch-reseed.test.ts`.

## Trust the retained page when measuring a remote edit

- Date: 2026-12-13

### What happened

A remote edit far below the caret could measure its line again, forcing a layout of text outside the visible area. Comparing only the changed block with the caret would also skip measurement when the same page was filled again. A later cue or lock can affect an earlier line.

### How it was caught

A test counted caret measurements while changing a later page, the current page and the caret’s own block. The original code measured all three. The first optimisation missed a change on the current page.

### Rule

Reuse the measurement only when the caret line and settings match, a single complete pagination update starts after the caret’s block and the engine retained the same page. Keep the normal measurement for a page that was filled again.

### Enforced by

`packages/editor/test/typing-hotpath.dom.test.ts`.

## Carry work forward in log order when preparing history

- Date: 2026-12-13

### What happened

Preparing several snapshots could read the same journal prefix for every saved version. Two versions at the same position could also give the later version’s maker credit for text first recorded in the earlier version.

### How it was caught

A five-row fixture with three versions read eleven rows during one maintenance pass. A second fixture named the same text twice after a different writer’s edit. The snapshot of the earlier version credited the person who named the later one.

### Rule

Process equal positions oldest first. Keep the verified state only for the current synchronous pass. Read later rows in order, verify every new range and discard a state with pending dependencies. Keep the deliberately partial copy before healing separate from ordinary versions.

### Enforced by

`packages/server-core/test/history-maintenance.test.ts`.

## Remember a newer version during an outstanding list request

- Date: 2026-12-13

### What happened

An open History pane could receive notice of a saved version while its first request was in progress. Ignoring the notice left the earlier response on screen even though a new version was available.

### How it was caught

A deferred list request returned an empty page, a missing document or an unavailable service after a notice arrived. The pane kept the old result until it was opened again.

### Rule

Remember notices for the active request, discard the superseded answer and refresh once if the pane is still open and online. Never let a late answer reopen a closed pane or disturb an independent page request.

### Enforced by

`apps/web/test/version-list.test.ts`.

## Keep evidence from before a recovery reader opens the copy

- Date: 2026-12-13

### What happened

A copy made during writing could contain an older database with a newer write-ahead log. Some readers returned an earlier draft and others could not read the copy. Opening and closing a reader can itself change the files. A later complete copy cannot explain an earlier omission.

### How it was caught

Replaying retained synthetic copies on Linux showed two distinct outcomes. An earlier update table could remain reachable behind a newer document head. A replacement table could instead point at absent pages. Comparing header samples from before opening the reader with the closed writer’s journal distinguished these observations.

### Rule

Record the relationship between the live and copied headers before opening a reader. Compare replay on disposable copies after shutdown. Keep the original missing count, preserve interruption as a failure and leave an unreadable view’s missing count unknown. A log rotation alone establishes neither loss nor correct recovery.

### Enforced by

`bench/test/power-loss-readout.test.ts` and `bench/test/power-loss-evidence.test.ts`.

## Confirm the state that the next browser action consumes

- Date: 2026-12-13

### What happened

A hard navigation could cancel script creation before the server placed it. A cut could also read an earlier editor selection even when the browser’s selection already contained the intended pages.

### How it was caught

A delayed placement left the script unavailable after navigation in Firefox. With a delayed selection notification in WebKit, a cut transferred nothing and the proposed move left all thirty blocks in their old positions.

### Rule

Before leaving a newly created script, check the server reply for that script. Before editing a selected range, check both endpoints and offsets in the editor. Keep the later checks of sync status, exact line order and issued PDF content.

### Enforced by

`e2e/history/history-flows.e2e.ts` and `e2e/production/screen-pdf.e2e.ts`.

## Check active writers and readers before the first transfer

- Date: 2026-12-13

### What happened

Importing a script into a file with an open, empty room left a reader on a blank page. A later edit reached the reader without the text it depended on. A second device could also have an edit in flight under an identifier reserved by the same person. Adopting the incoming clock could acknowledge that independent edit without storing it.

### How it was caught

Tests kept a reader, editor and presentation lease open through desktop sign-in and a later reorganisation. Two independent writers then used the same reserved identifier. Another test put comments ahead of their script during a refused transfer and checked which draft received them.

### Rule

Account for queued and held work, including metadata, before importing. Check exact writer reservations even at clock zero. Publish committed imports to the existing subscribers without dropping their leases. Wait for the matching script before handing over its comments, and let independent scripts proceed.

### Enforced by

`packages/server-core/test/adopt-live.test.ts` and `packages/local-node/test/active-adoption.test.ts`.

## Keep desktop data when a setup marker disappears

- Date: 2026-12-13

### What happened

The embedded server treated a missing demo marker as a new installation. Copying the packaged demo could replace an existing database. Preparing a fresh demo could also remove files that arrived during setup. Two overlapping launches could discard each other’s unfinished copies.

### How it was caught

A desktop test created a script through the embedded server and read it as its owner. After the server stopped, removing only the marker and starting it again left the same owner unable to read the script. Separate tests put a project in the destination during preparation and held one launch open while another exited.

### Rule

Check for the directory database before preparing any demo. Refuse an unrecognised occupied destination. Give each launch a private staging directory and never clear the destination to make a rename succeed.

### Enforced by

`apps/desktop/test/cloud.test.ts`.

## Pair a retried reply with the original write position

- Date: 2026-12-13

### What happened

A desktop handed a script to the server and missed the reply. After another edit and a reorganisation, the server answered the same request with the original row number but the current generation. The device treated an old snapshot as current and sent an obsolete line back alongside the revised one.

### How it was caught

A handover test dropped the reply, changed the cloud text, moved the log and added a local line. Both copies reported that the transfer had finished. Comparing the complete lines exposed the extra copy.

### Rule

Keep the generation and sequence of an accepted write together on every retry. Adoption at an empty head occurs only in the initial generation. Revisit that invariant before allowing an empty later log. Assert the exact content of both replicas after a retry with intervening edits.

### Enforced by

`packages/local-node/test/handoff.test.ts`.

## Observe the offered service worker taking control

- Date: 2026-12-13

### What happened

A browser test supplied an asynchronous predicate to the page poller. The wait could return a handle to false while the new worker was still waiting. Releasing the blocked journal then exercised only one possible ordering of the update.

### How it was caught

A separate browser assertion compared the returned value with the waiting worker, the active registration and the controller. The page still belonged to the previous worker.

### Rule

Capture the offered worker before the click. Use a synchronous predicate for its activation and control of the page, and check the returned value. Exercise both prompt release of the pending write and release after control changes. Confirm the edited text and the offline queue after reload.

### Enforced by

`e2e/offline/pwa.e2e.ts`.

## Include both sides of a section boundary when replacing comparison markers

- Date: 2026-12-12

### What happened

After the final lines were deleted and a new section pasted, the live comparison drew each deleted line twice. The document and the comparison data were correct. The old deletion markers remained at the preceding section’s end, just outside the range cleared for the new section.

### How it was caught

A random editing check found a six-operation example. A shorter example reproduced it with a single paste after trailing removals. Comparing the entire drawing with a fresh comparison exposed two extra markers.

### Rule

Map and clear the same interval. Include removal markers at its boundaries and preserve neighbouring block decorations. Compare the rendered markers as well as the underlying changes.

### Enforced by

`packages/editor/test/changes-plugin.test.ts`.

## Run independent fixtures together without sharing their state

- Date: 2026-12-12

### What happened

Serial filesystem checks and repeated cold process launches exceeded the test deadline on two Windows runners. The last process could be terminated just as it produced its result.

### How it was caught

Separate controlled delays on each temporary directory and each child launch reproduced the timeouts. Running only independent groups together retained all the checks within the same deadline.

### Rule

Keep one root per case, run independent groups together and preserve the order of samples within a single measurement. Keep all samples, assertions and limits.

### Enforced by

`tools/test/check-records.test.ts` and `bench/test/harness.test.ts`.

## Recheck the asset owner after the last asynchronous step

- Date: 2026-12-12

### What happened

A project illustration could finish its local lookup after a person switch. A missing header then led to a refused request. On upload, that response could mark pending work as refused. A second window for the same mistake existed while preparing headers.

### How it was caught

A browser check reported an unauthorised illustration request during rapid navigation. Holding back the local lookup and then changing people reproduced a request without the owner’s credentials. A separate check changed people while awaiting headers.

### Rule

Check for a different active person immediately before sending. Keep the original local queue intact on interruption. Test the owner returning, local reads and genuine server refusals separately.

### Enforced by

`apps/web/test/graphics-ui.dom.test.tsx`.

## Retry removal at the individual directory

- Date: 2026-12-12

### What happened

The desktop checks passed but the suite stopped while disposing of a temporary directory. The bulk cleanup had already removed the list of paths from its queue, so retrying the bulk call could silently leave a directory behind.

### How it was caught

A Windows run reported a busy directory after the final assertion. Injecting a lock on one of two real test directories showed which path needed another attempt.

### Rule

Share a bounded removal helper between temporary test trees and recovery copies. Retry only the busy path. Propagate persistent locks and other causes. Do not run a test or a recovery operation again to fix its teardown.

### Enforced by

`packages/testkit/test/temp-trees.test.ts` and `bench/test/power-loss-cleanup.test.ts`.

## Separate integrity checks from timing judgements

- Date: 2026-12-12

### What happened

A quick Windows run recorded 165 distinct markers absent from at least one of five recovery copies. The job succeeded because a shared runner judges no timing budgets and the deterministic baseline contains no recovery row.

### How it was caught

Inspection of the raw samples exposed the count. Replaying a non-zero sample through the command, merge and comparison paths showed all three returning success. An isolated database and log copied on opposite sides of an automatic checkpoint could also pass a structural check while omitting earlier rows.

### Rule

Check every measured loss sample independently of timing and baseline selection. Keep the original union of missing markers and the per-cut counts. Diagnose the capture separately from the live store. A clean later copy or a valid file structure cannot clear an earlier discrepancy.

### Enforced by

`bench/test/harness.test.ts` and `bench/test/power-loss-evidence.test.ts`.

## Record a warning only when its slot renders it

- Date: 2026-12-12

### What happened

A long script could miss its warning if pagination had already finished when the listener started. A warning queued behind another message could be marked as shown before it appeared. Leaving a script could also leave its warning on another script.

### How it was caught

The checks held a review message at the front, delayed the editor registration and changed scripts with a warning showing. A test recorded the slot text at the instant the flag was written.

### Rule

Check the current live document as well as later updates. Wait for a free slot. Confirm the specific message after the slot renders it. On departure, clear only that instance and keep all unrelated messages.

### Enforced by

`apps/web/test/writing-notices.dom.test.tsx` and `e2e/editor/announce.e2e.ts`.

## Check the committed person and document together

- Date: 2026-12-12

### What happened

A document could become visible in pending route parameters before the person switch was committed. The previous session requested the new script’s details and active writers. Rechecking the old session did not help because it was still active.

### How it was caught

Two refused requests named the same incoming script. Holding a real route loader open reproduced both requests while the previous person was still selected.

### Rule

Keep a new document out of shell and demo subscriptions until the route commits. Exercise the pending state, the final requests and a cancelled transition to Send that should keep its existing script.

### Enforced by

`apps/web/test/atomic-person-route.dom.test.tsx`.

## Run independent performance checks in separate jobs

- Date: 2026-12-12

### What happened

A long History restore stopped the client driver step before the frame checks could run. The job correctly reported the first problem but supplied no frame result.

### How it was caught

Two separate runs stopped at the same History assertion. The later step was skipped on each.

### Rule

Give the driver suite and frame checks separate runners with the same locked browser, build and commands. Keep both outcomes required and never cancel one when the other stops.

### Enforced by

`bench/test/compare.test.ts` and `tools/test/ci-workflow.test.ts`.

## Confirm readiness at the point of use

- Date: 2026-12-12

### What happened

An Ink export link returned to the script when one of two local facts still had its default value. Separately, a Library check expected the chooser to have focus before its module had arrived. Awaiting a preload function that returned immediately did not wait for the controls.

### How it was caught

Holding back the workspace index reproduced a missing export form. Reversing the order of the index and format setting also exposed a premature choice. A delayed palette import reproduced two focus checks without a field.

### Rule

Test direct navigation with each dependency delayed. Keep the requested form open while it can recover. A UI check should observe the component it will use, including the end of its lazy import.

### Enforced by

`apps/web/test/ink-export-ui.dom.test.tsx` and `apps/web/test/library.dom.test.tsx`.

## Retry only the removal of a busy recovery directory

- Date: 2026-12-12

### What happened

On Windows a power-cut run stopped while removing the recovery directory. Passing retry options to a test double established only that the options arrived. A wrapper that clears its list before starting removal could also report success on a second call without touching the directory.

### How it was caught

The run reported a busy directory at removal. An injected rejection distinguished a single attempt from a second attempt on the same path. A permanent lock still had to stop the run.

### Rule

Retry a transient sharing lock only on disposal, on the same directory and with a fixed bound. Never repeat a capture or recovery to make a missing edit disappear. Propagate other causes immediately and the last lock if it persists.

### Enforced by

`bench/test/power-loss-cleanup.test.ts`.

## Map editor markers using the current sections

- Date: 2026-12-12

### What happened

A remote edit replaced a whole document even when most sections retained their identity. Looking for suggestions and dialogue alternatives then visited blocks throughout the script. Mapping the caret’s section markers through a replacement could drop them or move them away from the selection.

### How it was caught

A fixture counted visits to unchanged blocks and compared marker positions with a fresh editor. Inserting or removing a section before a stationary selection could leave the right number of markers on the wrong sections.

### Rule

Reuse only identical unchanged sections for content markers. Keep the original transaction and selection. Derive the few markers around a selection from its current position after a change. Check both their identities and positions.

### Enforced by

`packages/editor/test/remote-decorations.test.ts` and `packages/editor/test/sections-keep.test.ts`.

## Check sequence continuity even after quarantine

- Date: 2026-12-12

### What happened

An incomplete historical draft could replace Working. A previous quarantine had removed a row. The remaining rows passed their checksums, so replay could return a plausible script. Converting the draft to a snapshot could make the omission permanent.

### How it was caught

A service fixture removed a dependency before a restore. The restore applied two changes and advanced the head. A second fixture used independent writers and reproduced a partial checkpoint with no pending edits. An earlier checkpoint covering the gap still retained both writers’ text.

### Rule

Verify sequence continuity and resolved dependencies at historical reads and before publishing checkpoints. Withhold incomplete drafts, keep their pins and confirm the working head is unchanged on refusal. Check recovery safety copies separately.

### Enforced by

`packages/server-core/test/history-restore.test.ts`, `packages/server-core/test/history-maintenance.test.ts` and `packages/server-core/test/checkpoint-sequences.test.ts`.

## Keep an active Tour’s working panel visible

- Date: 2026-12-12

### What happened

The initial Tour opener could stall after another side tab was restored. A correction reopened the Tour during an active scenario too. That could cover a Hand in button or a setting while the floating controls were still loading.

### How it was caught

A production browser trace showed another click on the all-checks button after opening History. The same sequence broke format, header and outline exercises.

### Rule

Check whether a scenario is active before recovering the Tour panel. An unstarted scenario can reopen it. During an active scenario wait for the floating controls without replacing the working panel.

### Enforced by

`e2e/interface/demo.e2e.ts`, `e2e/support/tour.ts` and `e2e/tour/together-private.e2e.ts`.

## Bind an open menu to its draft

- Date: 2026-12-12

### What happened

A draft menu stayed open while older drafts were inserted at the beginning of a list. Its label had been correct at the time of the click, but its action now pointed to another version. A command loaded on demand could also consult a later selection.

### How it was caught

A browser exercise opened the menu on Draft 46 while five named drafts were visible. After the remaining 45 arrived, the request named Draft 1. A smaller test reproduced the reassignment on both scripts and rundowns.

### Rule

Keep stable item identities in lists. Carry the intended document and version through asynchronous work. In a restore check, compare the requested identifier and the entire working document with the intended draft. A successful response or a disappearing highlight alone cannot establish the result.

### Enforced by

`apps/web/test/history-dispatch.test.ts`, `apps/web/test/rundown-history.dom.test.tsx` and `bench/client/history-ui/history-ui-120.bench.ts`.

## Test database contents across log reuse

- Date: 2026-12-12

### What happened

One recovery copy held fewer acknowledged markers than an earlier copy. A checkpoint taking place between copying the database and copying its log can leave both copies of a row outside the snapshot.

### How it was caught

A controlled copy forced a checkpoint and a new write between the two file reads. The live database kept its second row and the copy held only the first, even though its structural check passed. The original discrepant copy was unavailable, so the experiment establishes a mechanism without settling its cause.

### Rule

Hold the read marks of active WAL databases through the copy. Verify the writer can continue and compare the acknowledged rows on a fresh reopen. Report incomplete exercises separately.

### Enforced by

Nothing yet protects the copy against WAL reuse. A recovery regression should checkpoint between file reads and compare the copied and live records.

## Carry the parent document through a tab handover

- Date: 2026-12-12

### What happened

A comments request reached the server without the script it belonged to. The tab reader had selected only the fields used by ordinary scripts. A background request from an outgoing screen could also use a replacement session.

### How it was caught

A browser run showed repeated refusals during rapid chapter changes. Two tabs reproduced the missing field in the actual creation request. A service test sent the previous screen’s poll after a different person opened the Library.

### Rule

Check the request that leaves the leading tab. Repair an incomplete local comments entry only with its matching script and home. Check the current session and the active script before a background poll. Preserve refusals for the active request.

### Enforced by

`packages/sync-client/test/comment-creation.test.ts` and `apps/web/test/atomic-person-route.dom.test.tsx`.

## Check work completed as well as time spent

- Date: 2026-12-12

### What happened

A large checkpoint could consume the processor alongside the foreground writer. Waiting for an idle worker alone could not distinguish a published checkpoint from a job that produced nothing. A benchmark run could also complete with missing measurements.

### How it was caught

A constrained run exceeded the foreground stall limit. Separate worker observations checked successful writes, tail sequences and measures. Reading the raw browser results showed missing engines, traces and samples for controls that had moved.

### Rule

Keep budgets and measurements unchanged. Check the latest stored sequence and its measures against the head. Validate equivalent state with pending updates and deletes. Inspect every unmeasured scenario and provide the required browser, display and trace inputs.

### Enforced by

`packages/server-core/test/checkpointer.test.ts`, `bench/test/client-scenarios.test.ts`, `bench/test/compare.test.ts` and `tools/test/ci-workflow.test.ts`.

## Distinguish a refused open from a refused close

- Date: 2026-12-12

### What happened

A project index could still be opening when a person left. The requester handled a refusal, then the clean-up path awaited the same rejected promise and reported it again.

### How it was caught

A test that changed screens while Export and Print were loading reported an unhandled rejection after the sync client began rejecting opens during shutdown. A separate fixture refused the open and then allowed a new one.

### Rule

Report a refused acquisition to its caller. Release only a handle that was acquired. Keep a genuine close refusal observable and allow the next open to start afresh.

### Enforced by

`apps/web/test/project-index.test.ts` and `apps/web/test/send-forms.dom.test.tsx`.

## A refused or repeated tab message proves nothing about storage

- Date: 2026-12-12

### What happened

A following tab forgot an edit after the leader refused it. If the leader closed, the remaining tab could still display the text and call it saved even though reopening the store returned an empty line.

### How it was caught

Two simulated offline tabs shared a store. Tests refused an append, replaced the leader, delayed an earlier write and delivered a duplicate before completion. The checks compared the reopened text with the editor and its save status.

### Rule

Retain unconfirmed edits across elections. Require an ordered storage receipt from the active leader. A generic status or a newer message number cannot establish that an earlier write completed. Drain local opens before closing the store.

### Enforced by

`packages/sync-client/test/multi-tab.test.ts`.

## Wait for the right source before changing shared settings

- Date: 2026-12-12

### What happened

Entering and immediately leaving the book demonstration could write provisional paper and engine values back to a manuscript. A tab that could edit text but could not request settings showed a device warning.

### How it was caught

Rapid navigation produced an export prompt. A delayed manuscript test showed the controls writing settings the chapter had never changed.

### Rule

Track the values supplied by the manuscript and preserve later remote changes. Restore only changed values. Confirm the tab can request a setting before offering to change it. Exercise the browser store’s summary path in the instrumented build as well as the production build.

### Enforced by

`apps/web/test/showcase-runner.dom.test.tsx` and `apps/web/test/sync-services.test.ts`.

## Keep a local edit alive until its write completes

- Date: 2026-12-12

### What happened

A worker could activate while the device was still committing a script. Closing the editor removed the status listener. A reload could then leave the last words out of the script.

### How it was caught

A browser check held a real IndexedDB transaction across an offline edit and an update request. Closing the editor and switching people exposed separate ways to lose track of the pending write.

### Rule

Follow local writes through editor teardown and recheck them at activation. Keep a refused edit available for retry or export. Let a busy peer decline a reload and require an explicit retry after a refusal.

### Enforced by

`apps/web/test/sw-lifecycle.test.ts`, `apps/web/test/close-guard.dom.test.tsx` and `e2e/offline/pwa.e2e.ts`.

## Keep a shared commit inside one writer’s ordering boundary

- Date: 2026-12-12

### What happened

An early optimisation let a later append join a transaction ahead of another connection’s read, acknowledgement or lease transfer.

### How it was caught

Two connections queued a read and acknowledgement between consecutive appends. The second edit appeared in the earlier read. A separate lease handoff also let a deposed writer’s next edit through.

### Rule

Share commits only for an exclusive writer. Seal a group before a journal read or a different write. Bound both bytes and entries. Check replacements, aborts and lease changes with multiple connections.

### Enforced by

`packages/client-web/test/idb-store.test.ts`.

## Check the destination before adopting a disposable studio

- Date: 2026-12-12

### What happened

A new database name could have an old journal alongside it. An incomplete studio or an existing document in another home could be mistaken for an unused destination.

### How it was caught

Tests supplied an orphaned journal, a missing project, an existing private document and an interrupted registration. A new primary file alone could not establish a safe destination.

### Rule

Create a private staging directory per attempt. Validate all expected homes, registrations, tombstones and sidecars before moving closed files. Flush the files before committing visibility. Exercise interrupted adoption and a normal live reopen.

### Enforced by

`apps/server/test/locale-seed.test.ts` and `packages/storage/test/queries.test.ts`.

## Give the visitor’s controls priority over scripted input

- Date: 2026-12-12

### What happened

A scripted key or focus change could close the Demo controls while a visitor was using them. A request to stop simulated writers could also arrive ahead of a delayed start.

### How it was caught

A browser check found another popover blocking the controls. A clock-driven chapter and a delayed response reproduced the competing inputs and out-of-order requests.

### Rule

Let the visitor finish with the controls before a scripted action takes focus. Release pending actions on a chapter change. Send writer changes in order for each script with the identity that requested them.

### Enforced by

`apps/web/test/showcase-runner.dom.test.tsx`, `apps/web/test/api.test.ts` and `e2e/interface/showcase-controls-and-resilience.e2e.ts`.

## Measure a page only after the preceding action has finished

- Date: 2026-12-12

### What happened

A result count arrived while Find was still scrolling. The demo’s writer control could also be absent before a poll completed, and a zoom check left two menus open before typing.

### How it was caught

A Firefox run with smooth scrolling reproduced movement before the replacement field opened. A delayed poll left five writers active. The keyboard walk still found both menus after choosing zoom.

### Rule

Use a visible match and settled position as the baseline, keep the original layout tolerance and check focus on the target field. Verify the writer count and dismiss both levels of the zoom menu explicitly.

### Enforced by

`e2e/interface/demo-stage.e2e.ts`, `e2e/interface/surfaces-a11y.e2e.ts`, `e2e/editor/flow.e2e.ts` and `e2e/editor/zoom.e2e.ts`.

## Observe late Library rows and target the script body explicitly

- Date: 2026-12-12

### What happened

Open beside read the workspace cache once under the default language. A script could be absent until the chooser reopened. With both editors mounted, the first title field could also take focus ahead of the writing surface.

### How it was caught

A delayed project list left an open chooser empty. Keyboard tests then opened the indexed script by its actual contents, and a delayed editor test drew the title field first.

### Rule

Follow the same workspace key as the Library and observe its project and Continue lists only while needed. Resolve a script’s initial focus by its writing surface and preserve any deliberate move elsewhere as it loads.

### Enforced by

`apps/web/test/library.dom.test.tsx`, `apps/web/test/locale-workspaces.dom.test.tsx`, `apps/web/test/shell.dom.test.tsx` and `e2e/interface/focus.e2e.ts`.

## Never infer update order from a changed build hash

- Date: 2026-12-12

### What happened

A release rehearsal started on the requested version, downloaded a bundle from a channel still offering the previous version, then missed the version check on the next launch. A different hash was enough to offer an update.

### How it was caught

The first frame and the fresh reader disagreed on macOS and Linux. An updater fixture reproduced downloads and restarts on older and equal version offers.

### Rule

Compare the three decimal version components before downloading and applying. Recheck the prepared version and hash after asynchronous work. Exercise a real newer release as well as a channel behind the installer.

### Enforced by

`apps/desktop/test/update-policy.test.ts`, the synthetic desktop upgrade and the installed reader in a release rehearsal.

## Recover a SQLite snapshot without copying its live index

- Date: 2026-12-12

### What happened

On Windows the power-cut exercise stopped while copying the source’s locked shared-memory file. The recovery reader never got to check the acknowledged edits.

### How it was caught

The Windows run named the busy project file. A directory fixture exposed the extra index in both the project and control copies.

### Rule

Leave the live SQLite shared-memory index with its writer. Keep the database, write-ahead log and rollback journal, and propagate every other copy failure. A live directory copy models a cut and is unsuitable as a backup procedure.

### Enforced by

`bench/test/server-scenarios.test.ts` and the `server.power-loss` scenario.

## Keep keyboard focus visible and live announcements mounted

- Date: 2026-12-12

### What happened

Changing the interface size kept focus on the pressed button but could move it below the window. In the palette, switching scope recreated the live region along with the list.

### How it was caught

A keyboard walk at 960 × 640 in five languages checked the visible area of the pressed button at each size. A DOM check followed the same live node through consecutive scope changes.

### Rule

Check the focused control after the layout changes. Keep the announcement target outside a list that remounts, and check that the active option still belongs to the list the field names.

### Enforced by

`e2e/interface/palette-accessibility.e2e.ts` and `packages/ui/test/palette.dom.test.tsx`.

## Separate the load generator from the editor

- Date: 2026-12-12

### What happened

The simulated collaborator rebuilt every line of text on the editor’s own thread to look up one block. A two-writer timing included that extra work for every simulated key.

### How it was caught

A long-script profile isolated the cost to position lookup. A small multi-section script showed repeated reads of the underlying text even when only an identifier was needed.

### Rule

Preserve the remote editing rate, location, protocol and assertions. Read only the identifier in the other writer’s current document, following insertions and removals. Distinguish a change to benchmark overhead from a change to production code.

### Enforced by

`packages/crdt/test/block-reads.test.ts` and `apps/web/test/editor-sessions.test.ts`.

## Commit a checkpoint with the information that describes it

- Date: 2026-12-12

### What happened

Stopping the server after storing a checkpoint but before storing its size left earlier measurements behind. The next job saw an up-to-date checkpoint and skipped the missing measurement. Two simultaneous shutdowns could also leave both callers waiting.

### How it was caught

A forced process stop left the two sequences a step apart. A test interrupted the second write, then checked both pieces of the cache and replayed the primary log. A separate process test stopped during queued work.

### Rule

Write the checkpoint and its measurements in one cache transaction. Reuse only unpinned, expired pages when advancing the head. Prevent late jobs from replacing newer measurements. Give all shutdown callers the same completion signal.

### Enforced by

`packages/storage/test/checkpoints.test.ts`, `packages/storage/src/testing/generations-contract.ts` and `packages/server-core/test/checkpointer.test.ts`.

## Count pending lines from the current journal

- Date: 2026-12-12

### What happened

The browser reread every waiting edit on a line change. The session also recounted all lines and searched for the earliest unapplied update on each save. Keeping only the previous count would miss a replacement by another tab.

### How it was caught

An offline session with line changes exposed the repeated reads. A second browser store replaced a line without changing the count, then acknowledged part of the journal before a restart.

### Rule

Keep sequence numbers as hints. Read those records in the same transaction as the new edit and verify that they account for the whole earlier count. Otherwise read bounded pages for this document. Remove a line from a session’s count only when its last pending edit settles.

### Enforced by

`packages/client-web/test/idb-store.test.ts`, `packages/sync-client/test/journal.test.ts` and `packages/sync-client/test/session.test.ts`.

## Measure the observers that run on each keystroke

- Date: 2026-12-12

### What happened

The outline prompt read the full script through both its live editor and its sync handle on each edit. The work grew with the script even when there was no linked outline.

### How it was caught

Profiling a long script put the cost in two outline readers. A count of whole-document reads caught both readers and a separate case where the editor displayed a different copy from the handle.

### Rule

Use the displayed document when it exists, detach old subscriptions on replacement and track changed blocks only while the prompt could be shown. If block identities are ambiguous, read the current document before deciding.

### Enforced by

`apps/web/test/outline-start.dom.test.tsx` and `packages/pagination/test/wrap.test.ts`.

## Distinguish an opening list from an empty one

- Date: 2026-12-12

### What happened

The Library treated the first empty array on a new device as a complete workspace. It briefly moved three actions from the header to the empty view and announced that the writer had no scripts.

### How it was caught

A keyboard run in Firefox landed on Favourites instead of New project. Holding the first connection open reproduced the same five tab stops before any project arrived.

### Rule

Keep the header and its keyboard order stable while the list opens. Show local results immediately when available. End the wait when the list is accessible offline or cannot open.

### Enforced by

`apps/web/test/library-index.test.ts`, `apps/web/test/library.dom.test.tsx` and `e2e/interface/library.e2e.ts`.

## Measure the process that was started

- Date: 2026-12-12

### What happened

The server soak looked for a child by its command line in a Unix process listing. The Windows job could not find it, so the run had no memory result.

### How it was caught

The Windows benchmark report stopped at the first reading. A focused check started, stopped and restarted a server on a temporary store.

### Rule

Use the process identity returned by the launcher. Convert the platform reading to bytes once and reject missing values.

### Enforced by

`bench/test/server-suite.test.ts` and `bench/server/soak.bench.ts`.

## Match the download instructions to the installer

- Date: 2026-12-12

### What happened

The canary instructions asked Windows users to verify an archive name only the stable release supplied. A stale desktop marker could also look like a successful restart.

### How it was caught

Comparing the release file lists with the first-open guides exposed the missing filename. A test supplied a first frame from a previous launch.

### Rule

Use the same filename rule as the packaging step. Prove that an observed frame belongs to the current launch before reading the version or reporting success.

### Enforced by

`tools/test/ci-workflow.test.ts`, `tools/test/desktop-build.test.ts` and `tools/test/desktop-installed-app.test.ts`.

## Verify the source of a desktop copy

- Date: 2026-12-12

### What happened

A window could mistake its empty cache for the complete set of scripts or use the cloud state before the desktop copy arrived. A missing active folder could be treated as an empty migration. Equivalent project titles could refer to a single file on disk.

### How it was caught

A fresh offline desktop window reopened a Private script and a named draft in an existing SQLite store. A file test exercised a missing source, repeated exports and titles with equivalent Unicode spellings.

### Rule

Check the recorded source before copying. Distinguish a local acknowledgement from cloud progress. Wait for a merged snapshot, read each available draft and protect existing destinations even after assigning distinct names.

### Enforced by

`packages/local-node/test/open-store.test.ts`, `packages/local-node/test/export-files.test.ts`, `packages/formats/test/archive.test.ts`, `packages/sync-client/test/via-local-node.test.ts` and `apps/web/test/desktop-archive.test.ts`.

## Update only the readout that changed

- Date: 2026-12-12

### What happened

Showing a pending write immediately also replaced the unchanged server text and icon and reset the status tone. A typing check grouped all these changes under the same element name.

### How it was caught

The browser trace identified writes to both slots. A focused test counted five changes for a single device transition.

### Rule

Compare each displayed value with its previous value before writing. Check every transition from Saved to Saving and back, including its icon. Continue to reject every unrelated change outside the editor.

### Enforced by

`apps/web/test/document-status.test.ts` and `e2e/editor/typing.e2e.ts`.

## Install browsers with the test workspace

- Date: 2026-12-12

### What happened

A browser installer invoked from the repository root resolved a newer Playwright than the locked test workspace. A successful download still left the expected executable absent.

### How it was caught

The macOS and Windows Chromium jobs downloaded revision 1259 and then looked for revision 1255.

### Rule

Run the installer in the same workspace as the tests on every host. Key the cache by operating system, architecture, browser and lockfile. Always let the locked installer check the restored files.

### Enforced by

`.github/actions/install-browser/action.yml` and `tools/test/ci-workflow.test.ts`.

## Keep retries specific to the packaging operation

- Date: 2026-12-12

### What happened

The macOS installer built and installed, then the update build stopped when creation of its writable disk image reported a busy resource.

### How it was caught

The second build in the desktop job stopped before the image attachment step. A simulated command returning the same refusal stopped the packaging test at the first attempt.

### Rule

Retry only a busy image creation, with bounded waits and a new destination for each attempt. Return the path of the completed image. Report persistent and unrelated problems.

### Enforced by

`tools/test/create-dmg.test.ts`.

## Keep the local journal fast while offline

- Date: 2026-12-12

### What happened

Each key made the browser traverse the document journal to count pending lines, even when the previous edit already counted the same line. The saving indicator exposed the backlog on long offline edits.

### How it was caught

The Chromium offline reload test typed 200 words on one line. The local write was still pending at the five-second check. A separate IndexedDB test counted 32 journal scans for 32 additional edits to the same line.

### Rule

Keep each local write durable. Reuse the waiting count only when a new edit cannot alter it. Cover entries that replace an existing sequence, different lines and edits following an acknowledgement.

### Enforced by

`packages/client-web/test/idb-store.test.ts` and `e2e/offline/reload.e2e.ts`.

## Preserve a keyboard action when a panel finishes loading

- Date: 2026-12-12

### What happened

The Ink compiler could finish before the first passage arrived. The first choice then took keyboard focus from the resize divider.

### How it was caught

A WebKit keyboard check left the panel at its original width. Holding the first passage until after the divider took focus reproduced the interruption in a component test.

### Rule

Check focus just before moving it to an asynchronous result. If the user is resizing the panel, keep focus on the divider. Test both delayed content and the usual initial focus.

### Enforced by

`apps/web/test/ink-player.dom.test.tsx` and `e2e/interface/ux-maturity.e2e.ts`.

## Check the words inside a backup immediately after the document says Saved

- Date: 2026-12-12

### What happened

The browser refused to export a clean workspace’s saved script because the local person had no server session. After that was corrected, leaving a new script as soon as it said **Saved** could still produce two valid files without the last edit. Pending storage writes looked the same as completed ones.

### How it was caught

A fresh browser imported a script, went offline and tried to back it up after a reload. A second test typed a scene heading in a new script and navigated straight to the export. Reading the nested Fountain and FDX files exposed the missing heading. Waiting for an extra database read before leaving masked the issue.

### Rule

Distinguish a local writer from an account that needs to sign in again. Derive the document’s saving state from the actual write acknowledgement. Exercise the writer’s next action as soon as the interface promises it is safe, then check the content.

### Enforced by

`apps/web/test/status-facts.test.ts`, `apps/web/test/project-archive.test.ts` and `e2e/interface/clean-workspace.e2e.ts`.

## Check a disk image’s identity before retrying a detach

- Date: 2026-12-12

### What happened

The macOS packaging job retried detaching a volume by name after its path was no longer available. That path alone could not tell the builder whether the disk image was still attached.

### How it was caught

The macOS job stopped after the raw installer was built. A simulated disk inventory reproduced a missing mount, an image already detached and a new disk reusing the same name.

### Rule

Match the disk to the image that the builder attached. Recheck that identity before another attempt. Refuse ambiguous or changed identities and report an image that remains attached.

### Enforced by

`tools/test/desktop-build.test.ts`.

## Prove the exact copy, range and recipient before confirming an action

- Date: 2026-12-12

### What happened

A device write could settle without keeping a version. An archive could package only the first history page. A changed mention retained an earlier recipient. The first key after a double-click could replace a word while the next key went to the old caret.

### How it was caught

Focused tests refused a write, changed text during a pending restore, put a named draft behind a full page of newer versions and replaced one mention with another. In a local Chromium session, typing immediately after selecting a word in an imported script reproduced the caret jump.

### Rule

Confirm a version only after storage accepts that particular snapshot. Recheck the text before replacing it. Reconcile each backup with the complete list available to the person and report anything missing. Use the input range that produced the edit for caret and recipient changes.

### Enforced by

`packages/sync-client/test/history.test.ts`, `apps/web/test/history-source.test.ts`, `apps/web/test/pwa.test.ts`, `apps/web/test/project-archive.test.ts`, `apps/web/test/comment-popover.dom.test.tsx` and `packages/editor/test/keys-detect.test.ts`.

## Gate unseeded locale homes, replay adopted share grants, target live stock slots in RTL CSS, and test UI copy helpers reflectively

- Date: 2026-12-09

### What happened

A cross-layer audit of multilingual seeding, RTL chrome, formats and guardrails surfaced five systemic gaps: (1) reserved unseeded locale workspace and project homes could be addressed before seeding completed, and `adoptLocaleSeed` bypassed `shareLinks.grantsOf()` replay so later role revocations missed adopted documents; (2) RTL overrides in `packages/ui/src/theme.css` targeted legacy Radix selectors instead of live Base UI `[data-slot="select-item"]` and `[data-slot="tooltip-content"]` nodes (while `command-menu.tsx` bypassed `stock-rtl` for `DropdownMenuSubContent`); (3) static English strings still leaked through plain `.ts` helpers (`messageFor`, `receiptText`, `historyMessage`, `writing-announcer.ts`, `titlePageSource`) because `apps/web/test/no-static-words-leak.test.ts` scanned only `.tsx` files and `tools/test/i18n.test.ts` did not invoke every `UiWordTables` function across all locales; (4) `packages/demo/src/locales/` chunks entered Tier-1 service-worker precache while `useShownWorkspace` deadlocked on mid-flight `ar → en → ar` flips; and (5) parallel Windows CI hit transient NTFS `EBUSY` locks during SQLite temporary-directory teardown in `offline-resilience.test.ts`.

### How it was caught

Caught by a multi-engineer codebase audit across `apps/`, `packages/`, `e2e/` and `tools/`, plus a live Windows CI teardown failure in `packages/local-node/test/offline-resilience.test.ts`, then pinned with dedicated unit, DOM and static guardrail tests.

### Rule

Gate every reserved unseeded locale workspace and project home behind `isHomeReady()`, route both `heavy` and locale studio adoption through shared `placeAs()` so share grants replay identically, and await `localeSeed.drain()` before `sync.close()`. Verify RTL overrides in `packages/ui/src/theme.css` against live Base UI `[data-slot="…"]` markup (never editing hash-locked `stock/` primitives) and import `DropdownMenuSubContent` from `stock-rtl`. Keep `packages/demo/src/locales/` in `ON_DEMAND_INPUTS` off Tier-1 service-worker precache, scan both `.ts` and `.tsx` runtime modules in `no-static-words-leak.test.ts`, reflectively invoke every `UiWordTables` function and `whyNot` resolver across all five locales in `tools/test/i18n.test.ts`, and retry transient `EBUSY`/`EPERM`/`ENOTEMPTY` directory removals in Windows SQLite test teardown.

### Enforced by

`apps/server/src/main.ts`, `apps/server/src/seed/adopt.ts`, `apps/server/src/seed/locale-seed.ts`, `packages/ui/src/theme.css`, `packages/ui/src/commands-react/command-menu.tsx`, `apps/web/build.ts`, `apps/web/src/screens/library/use-shown-workspace.ts`, `tools/test/i18n.test.ts`, `apps/web/test/no-static-words-leak.test.ts`, `tools/ci/classify.ts`, and `packages/local-node/test/offline-resilience.test.ts`.

## Pre-render multilingual static pages deterministically and guard upgraded DOM and SVG specimens against async locale swaps

- Date: 2026-12-09

### What happened

Expanding the public `site/` pages to five full languages (`en`, `ar`, `fa`, `fr`, `es`) revealed five recurring static-site pitfalls: (1) leaving `data-i18n` on static container nodes upgraded by scripts (such as `#revisions` `<li>` wrappers turned into `<button class="inst-rev-chip">`) wiped the interactive buttons when async locale packs resolved; (2) `global-lab.js` initialised from static English HTML defaults whenever a cached locale pack emitted `manent:locale-change` before the workbench bound its listener; (3) RTL direction scrambled SVG `<text>` coordinates while stray `dir="ltr"` locks left translated specimens aligned left; (4) Arabic Eastern Indic numerals slipped into GCC copy where Western `0–9` are pinned; and (5) client-side `?lang=` hydration alone hid non-English copy from crawlers until 12 standalone native HTML pages (`site/{ar,fa,fr,es}/{index,compare,design-system}.html`), a 15-URL `hreflang` `sitemap.xml` and per-locale OpenGraph PNGs were pre-rendered deterministically.

### How it was caught

Caught by full-page Persian screenshot review across every interactive specimen, live Chromium and WebKit verification, and automated checks in `tools/test/site.test.ts` and `tools/build-site-locales.ts --check`.

### Rule

Remove `data-i18n` from any container whose children are upgraded dynamically by `site/assets/*.js` and re-sync child labels on `manent:locale-change`. Resolve initial studio, calendar and view defaults in site workbenches from `ManentI18n.getLocale()` ahead of static HTML attributes. Restrict `dir="ltr"` on public pages strictly to SVG calipers, code, brand marks and timecodes — never translated script specimens — and keep `Inter Latin-Ext`, `IBM Plex Sans Arabic` and `Vazirmatn Variable` scoped off English cold boot (`0 KB` overhead). After any `site/` HTML, locale pack or SEO change, run `bun tools/build-site-locales.ts && bun tools/stamp-site.ts` so all 12 pre-rendered locale pages, the 15-URL multilingual `sitemap.xml` and `?v=<sha256>` asset stamps stay deterministic.

### Enforced by

`tools/build-site-locales.ts`, `tools/stamp-site.ts`, `site/assets/i18n.js`, `site/assets/global-lab.js`, `site/assets/playgrounds.js`, `site/assets/design-system.js`, `tools/test/site.test.ts`, and `tools/test/stamp-site.test.ts`.

## Split GitHub Pages build and deploy into separate jobs to avoid artifact-indexing races

- Date: 2026-12-09

### What happened

Running `actions/upload-pages-artifact@v4` and `actions/deploy-pages@v4` back-to-back in a single job inside `.github/workflows/pages.yml` raced GitHub's artifact index (`Found 0 artifact(s)` within half a second of upload completing), and rerunning that single failed job uploaded a second `github-pages` artifact into the same run (`Artifact count is 2`).

### How it was caught

Observed on two live GitHub Pages runs on `main` right after a `site/` push, then confirmed fixed on subsequent pushes once the workflow was split into separate `build` and `deploy` (`needs: build`) jobs.

### Rule

Keep `.github/workflows/pages.yml` split into a `build` job (test, verify stamps/locales, `upload-pages-artifact`) and a separate `deploy` job (`needs: build`, `deploy-pages`), and include `.github/workflows/pages.yml` itself in the workflow's push path filters so workflow edits run on push.

### Enforced by

`.github/workflows/pages.yml` and `tools/test/ci-workflow.test.ts`.

## Scope screen tokens off `:root`, isolate `color-mix()` declarations in `@supports`, and mirror nested RTL stacks inside `.mn-pages`

- Date: 2026-12-08

### What happened

Redesigning `ChooseScreen` as the Editorial Studio Desk exposed three styling pitfalls: (1) adding screen-specific `--choose-*` custom properties onto `:root` (or overriding them on `:root` inside `@media (prefers-contrast: more)`) breaks `tools/test/theme.test.ts`'s exact 26-key `:root` `chromeColours` and demo-scope coverage invariant; (2) placing multiple `color-mix()` custom-property declarations inside the same selector block caused Bun 1.4.5's CSS bundler to emit at most one `color-mix()` declaration per selector inside `@supports`, silently dropping the rest; and (3) because `.mn-pages` enforces `direction: ltr; unicode-bidi: isolate` to preserve paginated sheet geometry, nested revision back-sheets (`.mn-choose-sheet-back-1` and `.mn-choose-sheet-back-2`) inherited left-to-right direction and drew `border-inline-start` on the physical left edge in Arabic and Persian until `.mn-choose-stack` carried an explicit `dir={dir}`.

### How it was caught

Caught by `tools/test/theme.test.ts` on the `:root` contrast matrix, live Light and Dark computed-style inspection of the bundled stylesheet in Chromium, and `1440×900` Arabic and Persian screenshot review paired with `apps/web/test/choose-language.dom.test.tsx`.

### Rule

Scope screen-specific custom properties (such as `--choose-*`) strictly to their screen container (`.mn-choose-stage`), never onto `:root`, so the 26-key `chromeColours` high-contrast contract stays exact. Place each `color-mix()` custom-property declaration in its own selector rule block in `packages/ui/src/theme.css` so Bun 1.4.5's `@supports` lowering retains every token. Whenever an RTL sub-stack (such as `.mn-choose-stack`) renders inside an LTR-isolated `.mn-pages` host, pass `dir={dir}` explicitly on the stack wrapper so logical edges mirror to the reading edge.

### Enforced by

`packages/ui/src/theme.css`, `tools/test/theme.test.ts`, `apps/web/src/screens/choose/persona-spotlight.tsx`, `apps/web/test/choose-language.dom.test.tsx`, and `apps/web/test/choose-screen.dom.test.tsx`.

## Avoid BiDi double-mirroring in RTL Ink catalogues and isolate LTR knot and variable chrome

- Date: 2026-12-08

### What happened

Live playtesting of the Persian Ink story (`فانوس بندر انزلی`) alongside auditing `packages/ui/src/locales/ar/ink-palette.ts` exposed five RTL directionality defects in the live Ink and Game Script players: (1) authoring RTL `takenChoice` prefixes with `‹` (`U+2039`) caused Unicode BiDi to mirror the glyph a second time into a backwards `›`; (2) collapsed disclosure chevrons on the Variables and Flags toggles lacked `.mn-dir-icon` and pointed right in RTL; (3) `snap.place` (`knot · stitch`), variable names and numeric inputs lacked explicit `dir="ltr"`, reversing Latin identifiers and numbers in RTL, while string variable inputs lacked `dir="auto"`; (4) visible choice badges rendered ASCII digits instead of locale numerals; and (5) keyboard choice shortcuts accepted only ASCII `1–9` rather than Persian `۱–۹` and Arabic-Indic `١–٩`.

### How it was caught

Found by live RTL Ink playtesting in Persian and pinned across unit, DOM and end-to-end suites in `packages/ui/test/locales-{ar,fa}.test.ts`, `apps/web/test/ink-player.dom.test.tsx` and `e2e/i18n/multilingual-demo-seed.e2e.ts`.

### Rule

Author RTL `takenChoice` prefixes in `packages/ui/src/locales/{ar,fa}/ink-palette.ts` with `›` (`U+203A`) so Unicode BiDi mirrors the cue once into `‹`. Add `.mn-dir-icon` to every collapsed disclosure chevron in the Ink and Game Script player toolbars. Isolate `snap.place`, variable identifiers and numeric variable inputs with `dir="ltr"` and set `dir="auto"` on string variable inputs. Format visible choice badges through `useI18n().formatters.formatNumber` and route digit hotkeys through shared `choiceDigitIndex` so ASCII `1–9`, Persian `۱–۹` and Arabic-Indic `١–٩` all select choices cleanly.

### Enforced by

`packages/ui/src/locales/ar/ink-palette.ts`, `packages/ui/src/locales/fa/ink-palette.ts`, `packages/ui/test/locales-ar.test.ts`, `packages/ui/test/locales-fa.test.ts`, `apps/web/src/ink/player/ink-player.tsx`, `apps/web/src/ink/player/player-parts.tsx`, `apps/web/src/ink/player/variables-drawer.tsx`, `apps/web/src/game/player/game-player.tsx`, `apps/web/src/game/player/player-toolbar.tsx`, `apps/web/src/screens/reader/reader-ink-parts.tsx`, `apps/web/test/ink-player.dom.test.tsx`, and `e2e/i18n/multilingual-demo-seed.e2e.ts`.

## Pin ICU calendar, numbering and month tables explicitly in Bun

- Date: 2026-12-08

### What happened

Building the five-locale formatter and UTC-noon multi-calendar engine (`gregory`, `persian`, `islamic-umalqura`) surfaced six Bun/CLDR ICU pitfalls: (1) bare `ar-SA` defaulted to the Hijri calendar and Arabic percent sign (`100٪`) rather than unified GCC Gregorian with Western `0–9` numerals; (2) CLDR's Arabic Solar Hijri table misnamed six Persian months; (3) Persian `month: "long"` flipped month/year ordering in month headings, while Latin non-Gregorian `Intl.DateTimeFormat` emitted literal quotes and abbreviated months unless formatted with `month: "long"` and quote-cleaned; (4) unbounded binary search in civil-to-ISO date inversion looped past ISO limits or mishandled `BH`/`Before Hijra`/`BC`/`BCE` eras; (5) local-midnight calendar arithmetic shifted dates across negative/positive UTC offsets (`America/Los_Angeles` and `Asia/Tehran`); and (6) `CalendarGrid` reset the user's stepped month back to the selected/current month whenever its parent re-rendered on a `nowMs` tick.

### How it was caught

Directly while writing and running multi-calendar and locale-formatter unit tests across `TZ=UTC`, `America/Los_Angeles` and `Asia/Tehran`, and during cross-browser date-picker DOM verification.

### Rule

Pin Arabic Gregorian formatting explicitly to `ar-u-ca-gregory-nu-latn`; override CLDR's six Arabic-Persian month names through `AR_PERSIAN_MONTHS`; use `month: "short"` for Persian month-year headings and `month: "long"` with `cleanCldrQuote` for non-Gregorian Latin months; bound civil-to-ISO inversion strictly to canonical ISO `0001-01-01..9999-12-31` while handling `BH`/`Before Hijra`/`BC`/`BCE` eras cleanly; run calendar conversions on UTC-noon (`12:00:00Z`) timestamps; and preserve user-stepped month state inside `CalendarGrid` across parent `nowMs` re-renders.

### Enforced by

`packages/i18n/src/registry.ts`, `packages/i18n/src/format.ts`, `packages/i18n/src/calendar.ts`, `packages/i18n/test/calendar.test.ts`, `packages/i18n/test/i18n.test.ts`, `apps/web/src/rundown/calendar-grid.tsx`, and `apps/web/test/date-picker-multi-calendar.dom.test.tsx`.

## Keep RTL web fonts off Latin cold boot and page layout rules off theme selectors

- Date: 2026-12-08

### What happened

Adding `IBM Plex Sans Arabic` (`ar`) and `Vazirmatn Variable` (`fa`) plus RTL autonym pills on `ChooseScreen` and Arabic/Persian Ink editing risked two silent regressions: (1) any selector pairing `[data-` or `@media` with `.mn-page-view` layout or font properties (or unitless `--lh-ui`) trips the theme pagination-invariance gate (`layoutRulesOnPage`); and (2) referencing RTL web-font names on Latin roots — including `.mn-choose-lang-opt[data-script="rtl"]` autonym buttons or `.mn-plain` Ink editors — or leaving `font-ar-*.woff2` / `font-fa-*.woff2` in Tier-1 service-worker precache causes English, French and Spanish cold loads to download Arabic/Persian `.woff2` bytes.

### How it was caught

Caught by `tools/test/theme.test.ts` (`layoutRulesOnPage` and token checks), `apps/web/test/sw-manifest.test.ts`, and network-request font assertions in `e2e/i18n/multilingual-demo-seed.e2e.ts`.

### Rule

Never write layout or font rules matching both `[data-` (or `@media`) and `.mn-page-view`, and keep `--lh-ui` as a `rem` token (`1.25rem`). Use OS fallback fonts (`"Geeza Pro", "Noto Sans Arabic", ...`) on `.mn-choose-lang-opt[data-script="rtl"]` and `.mn-plain` on Latin roots, upgrading to `IBM Plex Sans Arabic` / `Vazirmatn Variable` strictly under `:lang(ar)` / `:lang(fa)`, and keep `font-ar-*.woff2`, `font-fa-*.woff2` and non-English locale chunks excluded from Tier-1 precache at the head of Tier-2 `self.__WARM_MANIFEST`.

### Enforced by

`packages/ui/src/theme.css`, `packages/editor/src/script-editor/plain-css.ts`, `apps/web/src/sw/manifest.ts`, `tools/test/theme.test.ts`, `apps/web/test/sw-manifest.test.ts`, `apps/web/test/choose-language.dom.test.tsx`, and `e2e/i18n/multilingual-demo-seed.e2e.ts`.

## Ban static UI copy imports, keep i18n at Layer 0 and honour format settings

- Date: 2026-12-08

### What happened

After landing initial multilingual support, three architectural leaks surfaced: (1) 236 secondary React components and helpers still imported static English `*_WORDS` tables or static formatters directly, leaving untranslated strings on live language switches; (2) importing `@manent/i18n` from lower layers or `@manent/demo` would widen copy-change blast radius across server/storage workspaces and violate boundary rules; and (3) naive denylist matching flagged legitimate bare Persian `تولید` (Production), while seeding `script.direction` / `script.paper` onto `format: "ink"` documents or `drop_cap` onto RTL manuscripts violated `appliesToFormat` and broke Arabic/Persian cursive joins.

### How it was caught

By the post-i18n audit that drove the zero-allowlist static-words sweep, `tools/check-boundaries.ts`, Persian catalogue review in `tools/test/i18n.test.ts`, and declarative bundle validation in `packages/demo/test/locale-seeds.test.ts`.

### Rule

Keep `@manent/i18n` strictly Layer-0 pure (`internal: []`, `external: []`, imported only by `commands`, `ui`, `web` and `desktop`, with `apps/desktop` passing `LocaleWorkspaceDescriptor[]` into `@manent/local-node` by dependency injection). Read all UI copy and formatters reactively through `useWords()` / `useI18n()` with zero static `*_WORDS` allowlist entries. Enforce proclitic-aware ADR 0032 banned-word checks across all five locales in `tools/i18n-banned-words.ts` while preserving bare Persian `تولید`. Honour `appliesToFormat` in demo and seed builders (`ink` accepts only `script.format`, and RTL books omit `drop_cap`).

### Enforced by

`tools/boundaries.config.ts`, `tools/check-boundaries.ts`, `tools/i18n-banned-words.ts`, `tools/test/i18n.test.ts`, `apps/web/test/no-static-words-leak.test.ts`, `packages/demo/src/locales/seeder.ts`, and `packages/demo/test/locale-seeds.test.ts`.

## Decouple locale auto-ensure lifecycles from refetch flags and prevent multi-tab language ping-pong

- Date: 2026-12-08

### What happened

Three asynchronous demo-locale lifecycles raced under live switching and multi-tab sessions: (1) tying `useShownWorkspace`'s auto-ensure cleanup flag to effect dependencies (`me.isFetching`, workspace list changes or React `<StrictMode>` double-mounts) cancelled in-flight `ensureDemoLocaleSeed` completions and left `preparingStudio` stuck or re-triggered on window focus; (2) clicking `<Back>` on `ChooseScreen` while a newly selected locale chunk was still loading navigated before the language transition settled; and (3) mirroring remote CRDT `appearance.language` updates back out in `demo-appearance.ts` caused two tabs of the same demo person viewing different languages to oscillate back and forth.

### How it was caught

Through React `<StrictMode>` and mid-seed refetch unit tests (`library-locale-workspace.dom.test.tsx`), `ChooseScreen` loading-state tests (`choose-language.dom.test.tsx`), and multi-tab demo appearance tests (`demo-appearance.dom.test.tsx`).

### Rule

Track mount lifetime in `useShownWorkspace` with a mount-only `mountedRef` paired with `currentKeyRef` and `ensuringKey` rather than resetting cancellation flags on refetch dependency changes, and clear `preparingStudio` in every non-success branch. Disable persona cards and `<Back disabled={busy}>` on `ChooseScreen` while a locale bundle loads. Isolate per-tab demo locale in `sessionStorage` and never echo remote CRDT `appearance.language` updates back out of `apps/web/src/boot/demo-appearance.ts`.

### Enforced by

`apps/web/src/screens/library/use-shown-workspace.ts`, `apps/web/src/screens/choose.tsx`, `apps/web/src/boot/demo-appearance.ts`, `apps/web/test/library-locale-workspace.dom.test.tsx`, `apps/web/test/choose-language.dom.test.tsx`, and `apps/web/test/demo-appearance.dom.test.tsx`.

## Pin Playwright browser locale, isolate per-engine output dirs and guard first-install service workers

- Date: 2026-12-08

### What happened

Running parallel three-browser Playwright suites exposed three environment-dependent flakes: (1) unpinned host browser locale let `"system"` resolve to a non-English locale or shifted default paper size away from US Letter (`54` lines/page) depending on the developer's or CI runner's OS locale; (2) concurrent `test:e2e:parallel` browser runs shared `e2e/test-results`, causing Firefox `EPERM` cleanup races; and (3) `startSwLifecycle` treated a brand-new first-install `waiting` service worker (when no prior active or controlling worker existed) as a ready app update and surfaced a false update notice, while live LTR→RTL flips on Preferences triggered a Gecko `axe-core` crash unless audited in a fresh tab or reloaded document.

### How it was caught

From parallel three-browser Playwright runs across Chromium, Firefox and WebKit, followed by targeted unit tests for parallel runner arguments and service-worker install lifecycles.

### Rule

Pin `e2e/playwright.config.ts` to `locale: "en-US"` so `"system"` resolves deterministically to English with US Letter default paper. Assign distinct `--output=test-results-<engine>` / `--output=test-results-<engine>-shard-<n>` output directories in `tools/e2e-parallel.ts` (matching `.gitignore`'s `e2e/test-results*/`). Guard `startSwLifecycle` with `hasPriorWorker` so first-install `waiting` workers never announce a ready update, and isolate Firefox RTL Preferences `axe-core` audits in a fresh tab or reloaded document.

### Enforced by

`e2e/playwright.config.ts`, `tools/e2e-parallel.ts`, `tools/test/parallel-runners.test.ts`, `apps/web/src/boot/sw-lifecycle.ts`, `apps/web/test/sw-lifecycle.test.ts`, and `e2e/i18n/rtl-and-locales.e2e.ts`.

## Normalise all cross-locale studio targets on ChooseScreen, wait for live `/api/me` over stale pre-seed caches, and enable Arabic/Persian shaping in plain Ink views

- Date: 2026-12-08

### What happened

Switching from Farsi (`fa`) to Spanish (`es`) on `ChooseScreen` after opening a Farsi Ink script (`فانوس بندر انزلی`) landed the writer straight back inside `/s/<fa-ink-doc-id>` under Spanish chrome with the title bar showing `Guion sin título` (Untitled script): (1) `resolveChooseNext` only stripped `?w=` on `/`, leaving `/s/$docId`, `/p/$projectId/*`, `/w/$workspaceId/settings/*`, `/?view=folder&folder=…` and `/?q=…` untouched, while `<Back>` bypassed `resolveChooseNext` altogether; because `GET /api/me?locale=es` intentionally omits `demo-ws-fa`, the new `PersonServices` had no index entry for the Farsi doc and fell back to `untitledScript` while Sync still opened the Farsi CRDT doc directly; (2) switching language on `ChooseScreen` while already signed in caused `person-indexes` to fetch `/api/me?locale=es` before `demo-ws-es` was seeded and cache `[medium, heavy]`, which made `useShownWorkspace` treat stale `initialData` as settled while live `/api/me` was still in flight; and (3) `.mn-plain` (Ink editor) used `"Courier Prime", "Courier", monospace` with `font-variant-ligatures: none`, falling back to monospaced macOS Courier with broken shaping for Persian prose.

### How it was caught

Reported from live testing with a screenshot showing Spanish chrome, `Guion sin título`, and spaced-out Farsi Ink prose, then reproduced in unit tests and Playwright E2E across Switch person, Back link and Browser Back flows before fixing.

### Rule

Normalise every in-app workspace, folder, project, document and settings `next` target (and `<Back>`) in `resolveChooseNext` whenever the writer switches language on `ChooseScreen` or the target entity belongs to another seeded demo studio (`localeForDemoEntityId`), while preserving `/join`, `/r`, same-language persona switches and neutral deep links. Invalidate `api-cache` and React Query `["me", userId]` on chooser sign-in, share the person's cached API with `LibraryScreen` so `ensureDemoLocaleSeed` notifies `person-indexes`, and hold skeleton in `useShownWorkspace` while `!hasExpectedLocaleWs && me.isFetching`. Keep `.mn-plain` free of RTL `.woff2` font names on Latin while applying `Vazirmatn Variable` (`:lang(fa)`) and `IBM Plex Sans Arabic` (`:lang(ar)`) with Arabic/Persian shaping (`clig`/`calt`/`liga`) enabled.

### Enforced by

`packages/demo/src/locales/meta.ts`, `packages/demo/test/locale-seeder.test.ts`, `apps/web/src/screens/choose/choose-next.ts`, `apps/web/src/screens/choose/use-chooser.ts`, `apps/web/src/screens/choose.tsx`, `apps/web/src/services/api-cache.ts`, `apps/web/src/services/person-indexes.ts`, `apps/web/src/routes/library.ts`, `apps/web/src/screens/library/use-shown-workspace.ts`, `apps/web/test/choose-language.dom.test.tsx`, `apps/web/test/library-locale-workspace.dom.test.tsx`, `packages/editor/src/script-editor/plain-css.ts`, `packages/editor/test/rtl-editor.dom.test.ts`, and `e2e/i18n/multilingual-demo-seed.e2e.ts`.

## Match exact Automatic calendar labels on reset, wait for hidden Base UI listboxes, and reload before Firefox axe audits after live RTL flips

- Date: 2026-12-07

### What happened

Running the full three-browser Playwright matrix (`chromium`, `firefox`, `webkit`) on `e2e/i18n/rtl-and-locales.e2e.ts` uncovered three cross-browser E2E pitfalls: (1) `resetLanguageFor` matched `/^Auto\b/` instead of `/^Automatic\b/` and swallowed the unmatched click with `.catch(() => {})`, leaking `ana`'s `islamic-umalqura` calendar preference from Chromium into subsequent Firefox and WebKit runs; (2) Base UI `<Select.Portal>` keeps closed `[role="listbox"]` nodes mounted with `hidden=""`, so waiting for `state: "detached"` stalled for 5 s per interaction; and (3) Firefox Nightly's Gecko engine hit a null-dereference `SIGSEGV` inside `axe-core`'s `target-size` rule whenever auditing Preferences `<main>` immediately after a live `ltr -> rtl` direction flip on the same document.

### How it was caught

From the full three-browser `i18n/rtl-and-locales.e2e.ts` run across Chromium, Firefox and WebKit, followed by DOM-subtree and per-rule `axe-core` bisection and CrashReporter stack inspection confirming the Gecko `XUL` crash inside `target-size`.

### Rule

Match exact option labels (`/^Automatic\b/`) in settings cleanup helpers without swallowing mismatches, and await `committedOnDevice` after resetting persisted preferences. Wait for Base UI `[role="listbox"]` elements with `state: "hidden"` rather than `state: "detached"`. In cross-browser WCAG `axe-core` audits that flip `html[dir]` live from `ltr` to `rtl` on Preferences, commit and `page.reload()` so the pane boots directly in the target direction before running full-page `axe.analyze()` — never weaken axe rules or skip Firefox.

### Enforced by

`e2e/i18n/rtl-and-locales.e2e.ts`.

## Classify prompter direction by strong letters only and share Arabic line height across rendering and scroll math

- Date: 2026-12-06

### What happened

During the Arabic and right-to-left Broadcast Prompter pass, two subtle UAX #9 and layout defects appeared: (1) classifying block direction with a broad Arabic-script range (`\u0590-\u08FF`) treated Arabic-Indic and Extended Arabic-Indic digits, punctuation (`؟`, `،`) and combining marks as strong right-to-left characters while an ASCII-only left-to-right branch misclassified extended-Latin and CJK letters; and (2) `PrompterReading` rendered Arabic stories with a `1.55` line height in CSS while keeping a hardcoded `1.35` line-height multiplier in remote scroll pacing and keyboard stepping, causing scroll travel to drift behind rendered lines on Arabic rundowns.

### How it was caught

During the post-implementation code and minimalism audit before verification, then pinned with targeted unit tests for digit-led mixed stories, extended-Latin/CJK stories and Arabic scroll/step multipliers before fixing.

### Rule

Classify prompter story direction from the first strong letter only (narrowed right-to-left letter ranges with `\p{L}` left-to-right fallback, skipping digits, punctuation and marks) so script-level direction matches browser `dir="auto"`. Share one `PROMPTER_ARABIC_LINE_HEIGHT` (`1.55`) constant across CSS styling, remote scroll calculations and keyboard stepping, and pass computed story direction down from `PrompterReading` rather than scanning stories twice.

### Enforced by

`apps/web/src/screens/present/prompter/prompter-blocks.ts`, `apps/web/src/screens/present/prompter/prompter-reading.tsx`, `apps/web/src/screens/present/prompter/prompter-reading-states.tsx`, and `apps/web/test/prompter-reading.dom.test.tsx`.

## Share Arabic and Persian search normalisation in Layer-0 sync-protocol and collapse ZWNJ offline

- Date: 2026-12-06

### What happened

Adding Arabic and Persian orthographic normalisation initially placed the normaliser inside `@manent/storage`, which left two online/offline parity gaps: (1) `@manent/server-core` imports `@manent/storage` under `typesOnly: ["storage"]` in the package boundary rules, so `folder:` metadata matching in `packages/server-core/src/search/metadata.ts` could not import the normaliser and missed Arabic/Persian folder-name variants; and (2) browser offline search split query words on whitespace only, whereas SQLite FTS5 `unicode61` splits on Persian half-space (`U+200C`, ZWNJ), causing compound Persian titles to match online while missing offline.

### How it was caught

During the post-implementation boundary and parity audit, then reproduced with targeted unit tests covering Arabic/Persian `folder:` filtering and ZWNJ offline title matching.

### Rule

Keep pure cross-layer search text normalisation (`normalizeArabicSearch`) in Layer-0 `@manent/sync-protocol` so `@manent/storage`, `@manent/server-core` (`resolveFolderIds`) and `apps/web` share one exact implementation without adding forbidden package edges. Bump `SEARCH_INDEX_VERSION` whenever FTS5 indexing transforms change so existing `search.sqlite` files refresh cleanly on startup, and collapse `U+200C` alongside whitespace in browser offline matching (`new RegExp("[\\s\\u200c]+", "g")`).

### Enforced by

`packages/sync-protocol/src/search-http.ts`, `packages/storage/src/search/normalize.ts`, `packages/storage/src/ports/search.ts`, `packages/server-core/src/search/metadata.ts`, `apps/web/src/search/search-query.ts`, `apps/web/src/search/offline-search.ts`, `packages/storage/test/search-security.test.ts`, `packages/server-core/test/search-security.test.ts`, and `apps/web/test/search-client.test.ts`.

## Finalise cross-OS SQLite seeds out of WAL, use cross-OS workspace-relative timings caches, and give `startServer` hooks 30 s timeouts on Windows

- Date: 2026-12-03

### What happened

Three cross-OS CI traps surfaced during `v0.1.1` polish and the ADR 0095 CI acceleration pass: (1) after `openSqliteStorage(..., { durability: "off" })` and `storage.close()`, `bun:sqlite` leaves 32 KB host-specific `*-shm` and `*-wal` files beside every seeded `*.sqlite` database with header `journal_mode = WAL`, which breaks cross-OS artifact reuse from Linux to macOS/Windows and even throws `SQLITE_CANTOPEN` when opened read-only; (2) sharing Bun shard timings between Ubuntu `ci-gate` and Windows/macOS jobs via `~/.cache/...` without `enableCrossOsArchive: true` fails to restore across OS boundaries, and overwriting `merged.json` from a 2-shard `os-targeted` run would wipe the remaining ~500 full-suite file timings; and (3) `apps/server/test/main.test.ts` called `startServer()` (spawning the checkpoint worker thread) without explicit timeouts on `afterEach`/`afterAll` or tests, hitting Bun's default `5 s` hook limit under parallel `windows-2025` CPU contention (`ci.yml` `47188926376`) and leaving an open SQLite handle that threw `EBUSY` during `trees.removeAll()`.

### How it was caught

Empirically on Bun `1.4.5` while reviewing `desktop.yml`'s shared Linux `prepare` job, during cross-OS cache review of `ci.yml` (`ADR 0095`), and from live `verify (windows-2025, 4)` logs on `ci.yml` run `47188926376`.

### Rule

Before archiving any SQLite directory for reuse on another operating system, run `PRAGMA wal_checkpoint(TRUNCATE)` (asserting `busy === 0 && log === 0`), switch to `PRAGMA journal_mode = DELETE`, call `db.close(true)`, remove and assert zero `*-wal`/`*-shm` sidecar files, and verify read-only `PRAGMA quick_check` equals `ok`. Store per-OS CI timings under workspace-relative `node_modules/.cache/manent-bun-timings/<os>/merged.json` with `enableCrossOsArchive: true` on both restore and save, merging new shard files over each OS's previously cached `merged.json` and guarding saves with `updated == 'true'`. Give every unit test file that boots `startServer()` explicit `30_000 ms` timeouts on its server-booting tests, `afterEach` stop hook, and `afterAll` temp-tree cleanup.

### Enforced by

`.github/workflows/desktop.yml`, `.github/workflows/ci.yml`, `tools/test/ci-workflow.test.ts`, and `apps/server/test/main.test.ts`.

## Run automatic `ci.yml` macOS shards on the GA `macos-15` pool instead of `macos-26`

- Date: 2026-12-03

### What happened

Twice in one evening on live `ci.yml` runs (`47191679373` `clone (macos-26)` and `47206482055` `verify-cross-os (macos-26, 4)` across two consecutive attempts, even with zero other jobs running in the repository), GitHub Actions cancelled `macos-26` jobs at `15m 01s` with `steps: []` before assigning a runner because the `macos-26` pool had a global provisioning backlog.

### How it was caught

Directly from `gh run view` job metadata showing `"status": "queued", "steps": []` followed by `"conclusion": "cancelled"` at `15m 01s` on both attempts of `47206482055`, while `ubuntu-24.04` and `windows-2025` shards finished in `1m 01s`–`4m 39s`.

### Rule

Run automatic `ci.yml` macOS jobs (`verify-cross-os` and `clone` via `tools/ci/classify.ts`) on GitHub's GA Apple Silicon `macos-15` pool so routine pushes never stall behind `macos-26` provisioning backlogs, while keeping `desktop.yml` and `release.yml` packaging on `macos-26` where needed.

### Enforced by

`.github/workflows/ci.yml`, `tools/ci/classify.ts`, `tools/test/ci-classify.test.ts`, and `tools/test/ci-workflow.test.ts`.

## Keep cross-platform installer paths POSIX/relative, unblock background seed adoption, merge in-memory recovered items, and epoch-guard async file openers

- Date: 2026-12-03

### What happened

Cross-OS `ci.yml` (`verify (windows-2025, 2)` on `b30245b4`) and Linux nightly `e2e.yml` (`47028406631`) surfaced four distinct timing and portability defects: (1) `finderLayoutScript` in `tools/desktop/package-dmg.ts` built macOS AppleScript POSIX paths with `node:path`'s platform-dependent `join`, emitting backslashes on Windows; (2) during background heavy seeding (`Lanternfield Studios`), `apps/server/src/seed/heavy.ts` ran `afterAdopt?.()` — which awaited synchronous `search.catchUpNow()` — before clearing `seeding = null`, while `apps/server/src/seed/page-meter.ts` scanned `starts` linearly (O(P×Q)) across 2,000-page books, stalling `fresh-clone-demo` at `41/41` past its 20-minute ceiling on 4-vCPU runners; (3) `apps/web/src/services/sync/review-moves.ts` read only persisted `sync.store.recovered(docId)` when `handle.recovered` fired, racing `journal.markApplied`'s asynchronous IndexedDB write across two tabs of the same person (`offline/tabs.e2e.ts`); and (4) `registerFileOpener` (`apps/web/src/import/open-files.ts`) registered openers asynchronously without an epoch guard or pending-registration promise, letting a superseded person's opener overwrite the active one or drops execute before registration finished (`formats/pdf-word.e2e.ts` on WebKit).

### How it was caught

From live GitHub Actions logs (`ci.yml` `47180660687` and `e2e.yml` `47028406631`), empirical local profiling of `seed --phase background`, and targeted unit tests reproducing each race deterministically before fixing.

### Rule

Build macOS AppleScript POSIX paths with `posix.join` (never platform `join`) and invoke `tar` from a scratch working directory with relative paths so Windows runs never pass backslashes or drive letters. Clear `seeding = null` before running post-adoption hooks, trigger search indexing asynchronously via `scheduleCatchUp()` rather than blocking adoption on `catchUpNow()`, and keep page-meter passage lookups O(1) via a first-occurrence map. In `review-moves.ts`, serialise per-document moves with re-entry coalescing, merge persisted `sync.store.recovered(docId)` with in-memory `handle.recovered.get()`, await `savedHandle(handle)` before `dismissRecovered`, and track dismissed IDs to prevent duplicate deletes. Guard async file-opener singletons with monotonic registration epochs (`registerPendingFileOpener`) and await `readyFileOpener()` at drop and open entry points.

### Enforced by

`tools/desktop/package-dmg.ts`, `tools/desktop/installer-readme.ts`, `tools/test/desktop-build.test.ts`, `packages/server-core/src/search/types.ts`, `packages/server-core/src/search/service.ts`, `packages/server-core/test/search-security.test.ts`, `packages/local-node/src/node/services/search.ts`, `apps/server/src/main.ts`, `apps/server/src/seed/heavy.ts`, `apps/server/src/seed/page-meter.ts`, `apps/server/test/seed-adopt.test.ts`, `apps/web/src/services/sync/review-moves.ts`, `apps/web/src/services/sync/review.ts`, `apps/web/test/review.test.ts`, `apps/web/src/import/open-files.ts`, and `apps/web/test/file-opener-registry.test.ts`.

## Pair macOS DMG backgrounds with light filename beds, set Finder window bounds after chrome toggles, and state drag-to-Applications explicitly

- Date: 2026-12-03

### What happened

Hands-on installation testing of the published `v0.1.0` macOS disk image (`Manent-macos-arm64.dmg`) exposed two macOS installer traps: (1) Electrobun's default DMG layout placed `Applications` beside `Manent.app` on an unmarked dark Finder window, inviting users to double-click `Manent.app` directly inside `/Volumes/Manent` where Electrobun's in-place self-extractor hit `ReadOnlyFileSystem`; and (2) when styling a custom dark macOS `.dmg` background, Finder draws icon filenames in black ink even in macOS Dark Mode, and toggling `toolbar visible`/`statusbar visible` or reopening the window inside AppleScript resets saved `bwsp` `WindowBounds` unless `bounds` is re-applied after chrome toggles without reopening.

### How it was caught

By downloading and opening `Manent-macos-arm64.dmg` from GitHub Releases directly on macOS, capturing `launcher`'s `ReadOnlyFileSystem` stderr, and visually inspecting real mounted Finder screenshots and `.DS_Store` `bwsp`/`icvp` plists during styled DMG verification.

### Rule

Repackage macOS `.dmg` installers through `tools/desktop/package-dmg.ts` with a multi-representation Retina `@1x`/`@2x` TIFF background (`apps/desktop/assets/dmg-background.tiff`), crisp light label beds behind `Manent.app` and `Applications` so Finder's black filenames keep 16:1+ contrast in every macOS appearance, and Finder AppleScript that applies `bounds` after hiding toolbar/statusbar without a second `open` call. State clearly in `site/index.html` and `tools/desktop/release-notes.ts` to drag Manent into Applications before launching.

### Enforced by

`tools/desktop/dmg-background.ts`, `tools/desktop/package-dmg.ts`, `tools/desktop/build.ts`, `tools/desktop/release-notes.ts`, `site/index.html`, `tools/test/desktop-build.test.ts`, `tools/test/ci-workflow.test.ts`, and `tools/test/site.test.ts`.

## Give full-script pagination tests explicit timeouts and pair single-architecture site downloads with explicit unsupported-arch guards

- Date: 2026-12-01

### What happened

Final `v0.1.0` pre-tag CI and post-tag public-site verification exposed two small operational traps: (1) `bench/test/pagination-bench.test.ts` (`"a script of a given length"`) builds and paginates a 120-page screenplay under Bun's default `5,000 ms` test timeout and clipped `5,076.45 ms` under parallel CPU contention on `macos-26` (`ci.yml` `46648827595`), stalling the final pre-tag gate; and (2) when enabling `DIRECT_DOWNLOADS = true` in `site/assets/site.js` for `v0.1.0` (which ships Apple Silicon macOS `.dmg` only, not Intel `x64`), omitting `defaultFile` on `mac` kept Safari and Firefox on Apple Silicon Macs (which do not expose `navigator.userAgentData.architecture`) falling back to `/releases/latest` instead of starting a direct download, while static HTML `href`s pointed at `/releases` rather than `/releases/latest/download/`.

### How it was caught

By inspecting `verify (macos-26, 2)` logs on `ci.yml` run `46648827595` ahead of tagging `v0.1.0`, and by reviewing `site/index.html` and `site/assets/site.js`'s `fileFor(system, arch)` resolution path across Chrome, Safari, Firefox and no-JavaScript browsers immediately after `v0.1.0` published (`46655075191`).

### Rule

Give every unit test that constructs and paginates full-length scripts or runs heavy property suites an explicit `30_000 ms` timeout rather than relying on Bun's `5 s` default on shared CI runners. For public-site platform downloads when only one CPU architecture is shipped (such as Apple Silicon macOS), set both `defaultFile` and an explicit `null` entry for unsupported architectures (`files: { arm: "Manent-macos-arm64.dmg", x86: null }`) resolved via `Object.hasOwn(system.files, arch)`, and place the direct `/releases/latest/download/` URLs in the static HTML `href` attributes so Chrome, Safari, Firefox and no-JS visitors download directly while unsupported architectures still fall back cleanly to `/releases/latest`.

### Enforced by

`bench/test/pagination-bench.test.ts`, `site/assets/site.js`, `site/index.html`, and `tools/test/site.test.ts`.

## Hold the sync coalescer across reconnect handshakes, keep floating notices full-opacity, and keep Windows background seeds free of `chdir` and Blob workers

- Date: 2026-12-01

### What happened

Cross-OS `e2e.yml` run `46618347571` exposed four distinct product and test-harness classes of defect: (1) during reconnect after remote deletions, `DocSubscription` fed Frame 1 (`SYNC update` deletions) into `LocalCopy`'s coalescer before Frame 2 (`SYNC step2`) arrived; under CI load, a `50 ms` fallback flush applied deletions before `subscription.ts` snapshotted `before_reconnect` and `setAside = copy.recovered.length`, silently dropping `"kept in Recovered text"` receipts; (2) `OfflineReadinessNotice` (`.mn-offline-prompt`) mounted after `250 ms` with `fade-in-0` and exited via `opacity: 0`, so whole-page Axe scans running during transition measured partial-opacity foreground contrast (`1.36:1`–`1.52:1`); (3) `ServerStatusControl` called `onAction?.()` (unmounting the popover) before `action.mutate(kind)`, causing TanStack Query to drop `onSettled` invalidation and `onError` announcements; and (4) on Windows, `startBackgroundSeed` spawned a child with `stderr: "ignore"`, `process.chdir(stagingDir)` across drives and a `blob:` Web Worker watcher (`watchSeed`), failing within 1 s on every start, while `e2e/playwright.config.ts` launched a competing outer `webServer` heavy seed during `fresh-clone-demo.e2e.ts` and `signedInAs` / `isTourStepActive` raced post-redirect `sessionStorage` commits and side-panel DOM swaps.

### How it was caught

By inspecting the raw logs of all nine red cross-OS jobs in `e2e.yml` run `46618347571`, reproducing the sync Frame 1/Frame 2 race, unmount mutation drop, `.mn-offline-prompt` opacity and background-seed failures in deterministic TDD unit and DOM tests, and re-running all affected Playwright suites.

### Rule

Hold `LocalCopy`'s coalescer (without blocking `StepTwo` merge) from `subscribed()` until `merge()` snapshots `before_reconnect` and `setAside`, releasing on `stepTwo` handoff and every disconnect/close path. Keep floating status notices such as `.mn-offline-prompt` at full `opacity: 1` on every animation frame (motion via transform only) so live Axe audits never see sub-contrast fade frames. When a popover button closes its own popover on click, invoke `action.mutate(...)` first and keep required cache invalidations and accessibility announcements inside `mutationFn`'s `try`/`catch`/`finally` so unmount cannot drop them. For cross-OS background workers, pass the owner PID explicitly, use `node:worker_threads` with `.unref()` instead of `blob:` Web Workers, pass working directories explicitly instead of `process.chdir` on Windows, capture bounded child `stderr` diagnostics on failure, and in Playwright omit outer `webServer` for self-spawning specs while waiting atomically for post-redirect session persistence and panel state.

### Enforced by

`packages/sync-client/src/session/step-two.ts`, `packages/sync-client/src/session/local-copy.ts`, `packages/sync-client/src/session/subscription.ts`, `packages/sync-client/test/overlaps.test.ts`, `apps/web/src/pwa/offline-readiness-notice.tsx`, `packages/ui/src/theme.css`, `apps/web/test/offline-readiness-notice.dom.test.tsx`, `apps/web/src/demo/server-status-control.tsx`, `apps/web/test/demo-stage.dom.test.tsx`, `apps/server/src/seed/command.ts`, `apps/server/src/seed/background.ts`, `apps/server/test/background-seed.test.ts`, `e2e/playwright.config.ts`, and `e2e/support/tour.ts`.

## Scope CI benchmark corpus cache hashes to `src/**`, verify release toolkits on cache miss, and resolve CLI output directories with `resolve()`

- Date: 2026-12-01

### What happened

Pre-`v0.1.0` release dry-runs and live CI runs surfaced four operational traps: (1) `.github/workflows/bench.yml` and `.github/workflows/ci.yml` hashed `packages/crdt/**` and `packages/schema/**` for `bench/corpus/cache`, so a test-only edit (`packages/crdt/test/convergence.test.ts`) busted every shard's aged fixture cache on `main`, forcing Shard 1's cold `server.rebuild-stall` (`aged-2000-400x150-s7`) past the 45-minute timeout (`46630918296`) before `actions/cache@v4` could save the warmed cache; (2) `tools/build-server-release.ts` used `join(cwd, outDir)` instead of `resolve(cwd, outDir)`, turning absolute `--out` paths into `<cwd>/tmp/...` and breaking `tar`; (3) `.github/workflows/release.yml`'s `build` job omitted `bun tools/desktop/devkit.ts` on Hutch cache miss, allowing unverified devkit fetches before `desktop:build`, while keeping a dead `macos-x64` unversioned alias loop matching a stale Intel `.dmg` link in `site/assets/site.js` and `site/index.html`; and (4) `tools/notices/packages/{fontkit@2.0.4,brotli@1.3.3,dfa@1.2.0}.txt` still carried unfilled `<year> <copyright holders>` template placeholders instead of upstream attributions.

### How it was caught

Through live `bench.yml` run `46630918296` log inspection, an empirical dry-run of `tools/build-server-release.ts` to an absolute temp directory, line-by-line release-workflow auditing against pinned `hutch v0.29.0`, and full generated `THIRD-PARTY-NOTICES.txt` placeholder scanning ahead of tagging `v0.1.0`.

### Rule

Scope CI fixture cache keys to production source paths (`packages/crdt/src/**`, `packages/schema/src/**`) and set shard ceilings (`60 m`) above the worst cold-cache build so a fresh cache populates and saves on the first run. Resolve user-supplied CLI output paths with `path.resolve(cwd, outDir)` (never `path.join`) and handle cross-root `tar` staging cleanly. In `.github/workflows/release.yml`, run checksum-verified `bun tools/desktop/devkit.ts` on cache miss in `build`, explicitly assert every shipped stable unversioned alias exists (`test -f`), keep `channel-$CHANNEL` marked `--prerelease` so `/releases/latest` points at the stable tag, and keep `site/assets/site.js`, `site/index.html`, `README.md` and `tools/notices/packages/` free of unbuilt platform claims and unfilled copyright templates.

### Enforced by

`.github/workflows/bench.yml`, `.github/workflows/ci.yml`, `.github/workflows/release.yml`, `bench/test/compare.test.ts`, `tools/build-server-release.ts`, `tools/test/parallel-runners.test.ts`, `tools/test/ci-workflow.test.ts`, `site/assets/site.js`, `site/index.html`, `tools/test/site.test.ts`, and `tools/test/notices.test.ts`.

## Pair static Dark/Light SVGs in `README.md`, audit HTML asset paths and tracked SVGs, and keep Mermaid theme-neutral

- Date: 2026-12-01

### What happened

During the dual-theme `README.md` redesign and `docs/images/` refresh, five GitHub-rendering and gate subtleties surfaced: (1) GitHub renders repository-local SVGs through `<img>` (blocking web fonts and making internal SVG `@media (prefers-color-scheme)` unreliable), so a single adaptive SVG or mixed vector-letter + live-text wordmark shifts kerning across platforms; (2) `bun run records` (`scanTracked`) scans every git-tracked UTF-8 file including `docs/images/*.svg` for private terms and private paths, whereas `linkHit` checks Markdown `](target)` links only and ignores HTML `<img src>`, `<source srcset>`, and `<a href>` paths; (3) `site/compare.html` links directly to `README.md#why-manent`, `#what-works-today`, and `#licence`, while `bun run records` pins `## Acknowledgement` and `## Licence` by exact SHA-256 through EOF (any trailing line or HTML comment after `## Licence` breaks the checksum); (4) Markdown tables placed inside `<details><summary>` need a blank line after `</summary>` and before `</details>` so both GitHub Flavoured Markdown and `bun fmt` parse them cleanly; and (5) inline links at the end of narrow two-column HTML gallery cells can leave an orphan trailing arrow (`→`) wrapped onto its own line.

### How it was caught

Through pre-implementation audits of `tools/records-status.ts`, `tools/records-privacy.ts`, `tools/records.config.ts` and `site/compare.html`, paired with full-page headless Chromium renders of `README.md` in GitHub Dark (`#0d1117`) and GitHub Light (`#ffffff`) modes.

### Rule

Use paired static `-dark.svg` and `-light.svg` plates inside `<picture>` (with a framed `ManentMark` medallion plus system sans or outlined paths, zero external badge hosts, and zero banned or private terms inside SVG source) for dual-theme GitHub README visuals, and leave Mermaid blocks free of hardcoded `style`/`classDef` hex fills so GitHub Light and Dark render readable contrast automatically. Keep `## Why Manent`, `## What works today`, and `## Licence` intact, leave `## Acknowledgement` and `## Licence` verbatim as the final two sections with nothing after `## Licence`, put blank lines around Markdown tables inside `<details>`, place gallery card links on their own line with `&nbsp;→`, explicitly verify every HTML `src`/`srcset`/`href` path is git-tracked with exact case, and keep refreshed `docs/images/` captures aligned with `docs/guide/getting-started.md`, `docs/guide/keyboard-shortcuts.md`, and `docs/development/design-system.md`.

### Enforced by

`tools/check-records.ts`, `tools/records-status.ts`, `tools/records-privacy.ts`, `tools/test/check-records.test.ts`, `tools/test/check-tracked.test.ts`, `README.md`, and `docs/development/design-system.md`.

## Pass a deterministic `clientId` when compacting cached CRDT benchmark fixtures

- Date: 2026-12-01

### What happened

Wrapping `ageScript(options)` in `cached(...)` (`bench/corpus/cache.ts`) inside `bench/crdt/rebuild-size.bench.ts` and `bench/crdt/rebuild-time.bench.ts` loaded the cached binary under a random 32-bit `clientId` instead of `ageScript`'s last session ID (`sessions + 1`). Calling `rebuildAged(aged)` then passed `aged.clientId + 1` (a 4–5-byte Yjs varint instead of a 2-byte varint), inflating `crdt.rebuild-size` `bytes_ratio_after` by ~15 % (`5.86` → `6.75`) and triggering a regression in `bun run bench compare`.

### How it was caught

By the first complete 6-shard `bench.yml` `compare` job (`46611843200`) comparing all 73 scenarios against `bench/baseline.json`, then reproduced deterministically in `bench/test/crdt-rebuild.test.ts`.

### Rule

Whenever a deterministic CRDT benchmark loads an aged document via `cached(...)` and compacts it with `rebuildDoc`, pass the explicit deterministic `clientId` (`options.sessions + 2`, matching `GENERATOR_CLIENT_ID + options.sessions + 1`) rather than deriving it from the random `clientId` assigned by `loadDoc`. Refresh `bench/baseline.json` via `bun run bench baseline` whenever intentional schema or measurement changes shift deterministic baseline ratios.

### Enforced by

`bench/crdt/rebuild-size.bench.ts`, `bench/crdt/rebuild-time.bench.ts`, `bench/test/crdt-rebuild.test.ts`, and `bench/baseline.json`.

## Invalidate in-flight retries on close, release shared-handle waiters on shutdown, and synchronise Lenis, modal dialogs, palette DOM and async media events

- Date: 2026-12-01

### What happened

Code review of the sharded-CI sync hardening and public-site navigation changes uncovered six distinct async-lifecycle and interactive-DOM defects: (1) `DocSubscription.close()` (`packages/sync-client/src/session/subscription.ts`) cancelled pending `CreateRetry` timers without incrementing `connection`, clearing `online` or invalidating an in-flight `transport.createDocument` promise, allowing a late `ConnectError("unreachable")` rejection to schedule a leaked retry timer on a closed handle; (2) `shareHandles.close()` (`apps/web/src/services/sync/shared-handles.ts`) delegated directly to `client.close()` without notifying `entry.released` waiters, hanging non-final `handle.close()` awaits during client teardown; (3) in `site/assets/nav.js`, opening `#pg-palette-dialog` or `#site-nav-drawer` called `lenis.stop()`, and calling `scrollTo()` synchronously after `.close()` ran before `MutationObserver` or `"close"` resumed Lenis, causing Lenis to drop every section jump silently; (4) `closeOverlays()` omitted `#watch`, letting `⌘K` open over the playing modal and throwing `InvalidStateError` when `"Watch in 105 seconds"` called `dialog.showModal()` unconditionally; (5) rebuilding `⌘K` scope tabs and context chips via `innerHTML` on every render detached the focused button, while `#watch`'s `keydown` listener returned early for any `<button>` target (making `k`/`m`/`f`/arrow shortcuts dead whenever focus sat on a control); and (6) toggling `video.muted` inside a synchronous `syncingAudio` boolean raced the asynchronous HTML `volumechange` task, permanently persisting autoplay-blocked muting into `localStorage`, while stale `"Watch 45-second demo recording"` footer `aria-label`s slipped past `tools/test/site.test.ts`'s `index.html`-only space-separated regex.

### How it was caught

By line-by-line review before merging, reproduced deterministically with test-first unit tests in `packages/sync-client/test/session.test.ts` and `apps/web/test/sync-services.test.ts`, widened static assertions in `tools/test/site.test.ts`, and live headless Chromium checks against `site/index.html`.

### Rule

Guard every cancellable async retry helper with a monotonic `run` counter checked on promise settlement and invalidate session `connection` and `online` in `close()`; release and clear every shared-handle waiter set inside `shareHandles.close()`. On `site/`, call `lenis.start()` synchronously in `closeOverlays()` and before `lenis.scrollTo()` whenever no modal dialog stays open, coordinate every modal `<dialog>` (`#watch`, `#site-nav-drawer`, `#pg-palette-dialog`) in `closeOverlays()` with `!dialog.open` guards, update palette scope/context buttons in place without replacing focused DOM nodes, allow non-Space `#watch` shortcuts (`k`, `m`, `f`, `ArrowLeft`, `ArrowRight`) when focus sits on buttons while focusing Play/Pause on open, compare `video.muted || video.volume === 0` against an explicit `expectedMuted` state in `volumechange` instead of a synchronous flag, and check every content page for both `N seconds` and `N-second` duration copy in `tools/test/site.test.ts`.

### Enforced by

`packages/sync-client/src/session/create-retry.ts`, `packages/sync-client/src/session/subscription.ts`, `packages/sync-client/test/session.test.ts`, `apps/web/src/services/sync/shared-handles.ts`, `apps/web/test/sync-services.test.ts`, `site/assets/nav.js`, `site/assets/site.js`, `site/assets/landing.js`, `site/assets/landing.css`, and `tools/test/site.test.ts`.

## Keep `#watch` video transport below the frame, centre the three-zone masthead with CSS Grid, and verify chapter seeks over Range `206`

- Date: 2026-12-01

### What happened

During the public-site navigation redesign and 105-second flagship demo video build, three layout and media pitfalls surfaced under live browser inspection: (1) rendering Chromium's native `<video controls>` bar over a video carrying a burned-in lower-third subtitle dock painted a dark bottom gradient scrim whenever the viewer paused or hovered, dimming and colliding with the hard subtitles; (2) laying out the wide desktop masthead with flex `space-between` pulled `.m-nav-primary` `+88.7 px` right of viewport centre whenever the left scene readout and right CTA capsule differed in width; and (3) previewing `<video>` chapter seeks via `python3 -m http.server` (which omits `Accept-Ranges: bytes` / `206 Partial Content`) caused Chromium to snap `video.currentTime` back to `0` on programmatic seeks even though the media file and `site.js` seek handler were sound.

### How it was caught

Directly from full-resolution dark-mode browser inspection screenshots and DOM bounding-box audits at `1440 × 900` and `1280 × 720`, paired with network header checks (`curl -sI -r 0-1023`) against the local preview server.

### Rule

Keep native `controls` in static `<video>` markup for no-JS and fullscreen fallback, then disable native inline controls in `site/assets/site.js` (`video.controls = false`) and expose a dedicated below-video `.watch-controls` transport strip (`Play/Pause`, `tabular-nums` time readout, range scrubber, Fullscreen) outside the video canvas so burned-in lower-third subtitles stay crisp and unobstructed at rest and when paused. Lay out wide-desktop three-zone mastheads (`>= 84rem`) with `grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr)` so primary links remain optically dead-centred (`0 px` offset) regardless of utility-capsule width. Always verify `<video>` chapter seeking locally over an `Accept-Ranges: bytes` (`206 Partial Content`) static server, and keep `tools/test/site.test.ts` locking exact video duration copy, JSON-LD `VideoObject.duration`, WebVTT cue end time, chapter seek timestamps and `?v=<sha256>` asset stamps together.

### Enforced by

`site/index.html`, `site/compare.html`, `site/design-system.html`, `site/404.html`, `site/assets/landing.css`, `site/assets/site.js`, `site/assets/nav.js`, `docs/development/design-system.md`, and `tools/test/site.test.ts`.

## Flush local store durability on non-final shared handle closes and drain React scheduler callbacks before unregistering happy-dom

- Date: 2026-12-01

### What happened

Two subtle asynchronous teardown races surfaced under live CI runs: (1) `shareHandles` (`apps/web/src/services/sync/shared-handles.ts`) returned immediately from `handle.close()` whenever `entry.opens > 0` without waiting for local store writes to settle. Whenever `startDrain` opened a newly created `neverSynced` script as the WebSocket transitioned online during `createScript`, `createScript`'s `await handle.close()` returned while `startScript`'s strict IndexedDB `store.append` transactions were still in flight; an immediate `page.goto('/s/<docId>')` aborted those transactions, leaving the document with zero blocks locally and on the server (`Synced`, `seq=0`) so `<EditorHost>` remained on `"Opening…"` indefinitely; and (2) `apps/web/test/workspace-settings.dom.test.tsx` clicked a `@base-ui/react` `<Select>` combobox in its final test using only `await Promise.resolve()`, leaving Floating UI and React 19 `scheduler` macrotasks queued when `withDom()` (`packages/testkit/src/dom.ts`) tore down `globalThis.window` in `afterAll`, throwing `ReferenceError: window is not defined` between files under `bun test --parallel`.

### How it was caught

From live GitHub Actions `bench.yml` timeout diagnostics (`merge-offline-120` in Shard 3 and `open-2000` in Shard 6) and `ci.yml` `verify (ubuntu-24.04, 1)` logs, then reproduced deterministically in local unit tests before applying fixes.

### Rule

In `shareHandles`, non-final `close()` calls on server-backed leading handles (`via !== "local_node"`) must wait until local store writes have settled (`status.saved || status.side.includes("not_saved") || !client.link.get().leader`) and any overlapping final close finishes, preserving `DocHandle.close()`'s durability contract while background drains or sibling holders keep the document open. In DOM tests that open Base UI or Floating UI popups, flush a macrotask (`setTimeout(..., 0)`) inside `act(...)`, and yield one macrotask in `withDom()`'s `afterAll` before calling `GlobalRegistrator.unregister()` so queued React scheduler callbacks finish while `window` is still registered.

### Enforced by

`apps/web/src/services/sync/shared-handles.ts`, `apps/web/src/services/sync/create-sync.ts`, `apps/web/test/sync-services.test.ts`, `packages/testkit/src/dom.ts`, and `apps/web/test/workspace-settings.dom.test.tsx`.

## Retry `createDocument` on transient unreachable responses, cache every aged benchmark fixture under shard-scoped CI keys, and focus multi-tab E2E helpers

- Date: 2026-12-01

### What happened

Live sharded `bench.yml` and `e2e.yml` runs on Linux exposed three separate classes of issue: (1) `DocSubscription.createThenSubscribe` (`packages/sync-client/src/session/subscription.ts`) caught `ConnectError("unreachable")` from `POST /api/docs` and dropped it silently without scheduling a retry, leaving a never-synced document permanently local whenever a transient loopback reset or `429 busy` occurred while the WebSocket remained open; (2) `bench/crdt/rebuild-size.bench.ts` and `bench/crdt/rebuild-time.bench.ts` called `ageScript(...)` directly without `cached(...)` (regenerating the 12,000-session script for ~13+ minutes on every run), `bench/server/rebuild-stall.bench.ts` ran five 100,000-row iterations even in `--quick` mode (~23 minutes alone), and sharing one `actions/cache@v4` key across parallel matrix shards allowed fast shards to save an incomplete cache before slower shards wrote their aged fixtures; and (3) `deleteSecondScene` and `setConnection` (`e2e/offline/support.ts`) acted on background Playwright tabs without `page.bringToFront()`, allowing Chromium timer throttling to race multi-context offline sync checks.

### How it was caught

From live GitHub Actions logs and downloaded shard artifacts on `bench.yml` (`deterministic (3)` and `deterministic (4)`) and `e2e.yml` (`shard 5/6`).

### Rule

Retry `transport.createDocument` with bounded exponential backoff on `ConnectError("unreachable")` while the connection stays open (`CreateRetry`), cancelling the timer on disconnect, stop or close. Wrap every slow deterministic aged-script fixture in `cached(...)`, scope `bench/corpus/cache` CI cache keys per matrix shard with a shared fallback restore-key, and keep `--quick` sample counts single-pass where `standard` and `full` retain full statistical sample counts. Call `await page.bringToFront()` at the start of every multi-context E2E interaction helper (`deleteSecondScene`, `setConnection`, `typeIn`) and await `committedOnDevice` before polling synced status across contexts.

### Enforced by

`packages/sync-client/src/session/create-retry.ts`, `packages/sync-client/test/session.test.ts`, `bench/crdt/rebuild-size.bench.ts`, `bench/crdt/rebuild-time.bench.ts`, `bench/server/rebuild-stall.bench.ts`, `bench/test/compare.test.ts`, `e2e/offline/support.ts`, and `e2e/offline/scenarios.ts`.

## Guard Windows NTFS sharing locks in background seeding, keep tar paths relative, and call TanStack `lazyRouteComponent.preload()` in DOM tests

- Date: 2026-12-01

### What happened

Cross-OS runs on `windows-2025` exposed three Windows-specific classes of failure: (1) `writeSeedRun` in `apps/server/src/seed/adopt.ts` wrote to a fixed `run.json.tmp` and called `renameSync` while `watchSeed` (`apps/server/src/seed/command.ts`) called `readFileSync` every 100 ms — on Windows NTFS, concurrent readers cause transient `EPERM`/`EACCES`/`EBUSY` sharing violations that `watchSeed` treated as a removed folder, killing the background heavy seed (`Lanternfield Studios`) within ~90 seconds; (2) `archiveWebBundle` in `tools/build-server-release.ts` passed an absolute `D:\...` archive path to MSYS/GNU `tar -czf`, which interpreted `D:` as a remote host and exited 2; and (3) `apps/web/test/atomic-person-route.dom.test.tsx` warmed modules with bare `import(...)` rather than calling TanStack Router's `lazyRouteComponent.preload()`, leaving React 19's `Lazy` wrapper suspending mid-render under slower NTFS I/O (`trackUsedThenable`). Separately, `bench/desktop/wake.bench.ts` posted `/api/local/sign-in-to-sync` without retrying initial `503` boot responses, and running all 73 `ci-shared` benchmark scenarios serially exceeded 60 minutes on a single 4-vCPU runner.

### How it was caught

From live `windows-2025` logs on `e2e.yml` (`fresh-clone-demo` and `demo` Tour), the first 3-OS `main` `ci.yml` push (`verify` shards 1 and 4), `ubuntu-24.04` `verify` shard 3 (`desktop.wake` 503), and `bench.yml` (`deterministic`).

### Rule

Write `run.json` through a per-process temp path (`run.json.<pid>.tmp`) wrapped in `retryTransientFs` (`EPERM`/`EACCES`/`EBUSY`) for both `writeSeedRun` and `readSeedRun`, and distinguish permanent `ENOENT` or mismatched `pid` from brief transient sharing locks in `watchSeed`. Never pass absolute Windows paths with drive letters to `tar`: run `tar` from the staging or workspace root with relative forward-slash paths. Warm TanStack Router `lazyRouteComponent` singletons via `.preload()` in `beforeAll` of DOM router tests. Retry transient `503` responses in `signInToSync` (`bench/desktop/wake.bench.ts`), expand Tour scenario groups directly by `scenario.group` in `selectTourStep`, and shard `bench --tier ci-shared --quick` round-robin (`--shard <k>/<n>`) with `bench merge` ahead of `bench compare`.

### Enforced by

`apps/server/src/seed/adopt.ts`, `apps/server/src/seed/command.ts`, `apps/server/test/seed-adopt.test.ts`, `tools/build-server-release.ts`, `tools/test/parallel-runners.test.ts`, `apps/web/test/atomic-person-route.dom.test.tsx`, `bench/desktop/wake.bench.ts`, `e2e/support/tour.ts`, `bench/shard.ts`, `bench/test/shard.test.ts`, `bench/test/compare.test.ts`, and `tools/test/ci-workflow.test.ts`.

## Match cache restore and save paths exactly, split shared-seed bench jobs, preload lazy DOM chunks, and let empty status snapshots retry

- Date: 2026-12-01

### What happened

Live GitHub Actions runs across the zero-redundancy CI workflows surfaced four subtle classes of defects: (1) `actions/cache/restore@v4` in `.github/workflows/ci.yml` pointed at `~/.cache/manent-bun-timings` while `actions/cache/save@v4` saved `~/.cache/manent-bun-timings/merged.json` — because `actions/cache` hashes the `path` input into its internal cache version, every restore missed silently and left `verify` shard 4 unbalanced; (2) `readStatus()` in `e2e/offline/support.ts` threw whenever `ariaSnapshot()` returned empty during a `ServicesProvider` remount after `"Sign in to sync"`, aborting `expect.poll()` on its first tick across Chromium, Firefox and WebKit; (3) `.github/workflows/bench.yml` ran `test:bench:client` and `bench --tier ci-shared --quick` serially inside one 45-minute job without pre-seeding `MANENT_BENCH_SEED_DIR` (repeating foreground seeding across 44 client scenarios until the 45-minute ceiling hit), while running hard millisecond `@frame-budget` assertions on multi-tenant `ci-shared` VMs ahead of deterministic `bench compare`; and (4) `apps/web/test/ux-editor-chrome.dom.test.tsx` asserted synchronous presence of `Script settings` immediately after opening `DetailsPanel`, racing `React.lazy(() => import("./script-settings.tsx"))` under parallel disk I/O.

### How it was caught

Directly from live GitHub Actions logs across `ci.yml`, `e2e.yml` (`ci:full-matrix`) and `bench.yml` (`ci:bench`), confirmed by inspecting cache version hashes, Playwright traces and `details-tab.tsx`.

### Rule

Keep `actions/cache/restore@v4` and `actions/cache/save@v4` `path` strings identical (and assert exact path equality in `tools/test/ci-workflow.test.ts`). Inside polling helpers such as `readStatus()`, return `""` on transient empty ARIA snapshots during provider remounts so `expect.poll()` retries cleanly. In `.github/workflows/bench.yml`, run `client-scenarios` (`test:bench:client` plus advisory shared-VM `@frame-budget`, keeping hard assertions locally) in parallel beside `deterministic` (`bench --tier ci-shared --quick` + `bench compare`), and pre-seed `MANENT_BENCH_SEED_DIR` once before `bench --tier ci-shared --quick` across Linux, macOS and Windows. Preload any `React.lazy` chunk tested synchronously in `*.dom.test.tsx` (`await import(...)`) before invoking the command that opens its `<Suspense>` boundary.

### Enforced by

`.github/workflows/ci.yml`, `.github/workflows/bench.yml`, `tools/test/ci-workflow.test.ts`, `bench/test/compare.test.ts`, `e2e/offline/support.ts`, and `apps/web/test/ux-editor-chrome.dom.test.tsx`.

## Prepare Electrobun devkit before `desktop:check`, scope `labeled` concurrency keys by label, and keep Chromium bench test files serial on 4-vCPU runners

- Date: 2026-12-01

### What happened

Live pull-request verification of the zero-redundancy CI workflows surfaced three environment-level failure modes: (1) moving `bun run desktop:check` ahead of `desktop:build` in `.github/workflows/desktop.yml` and `.github/workflows/release.yml` broke TypeScript checking (`TS7016`) because `apps/desktop/tsconfig.shell.json` maps `electrobun` to `./.hutch/devkit/api/sdks/main/index.ts`, which `bun tools/desktop/devkit.ts` (not `bun install`) populates; (2) adding two PR labels at once (`ci:e2e,ci:bench`) caused `bench.yml` and `desktop.yml` to cancel their own in-flight runs because their `concurrency.group` only keyed on branch ref rather than label/event; and (3) `bun run test:bench:client` used `bun test --parallel` across three Chromium-spawning test files (`client-scenarios.test.ts`, `typing-bench.test.ts`, `driver.test.ts`), piling four concurrent Chromium browsers and demo servers onto a 4-vCPU runner until `open-120.bench.ts` timed out waiting for `.mn-page-view`.

### How it was caught

By watching the live GitHub Actions logs for `desktop`, `bench`, and simultaneous `ci:e2e,ci:bench` label triggers on a pull request.

### Rule

Cache `apps/desktop/.hutch` alongside `~/.cache/electrobun` and run `bun tools/desktop/devkit.ts` on cache miss before `bun run desktop:check` in every desktop/release workflow. Include `-${{ github.event.label.name || github.event_name }}` in `concurrency.group` for workflows triggered by `pull_request` `labeled` events so unrelated or simultaneous labels never cancel active runs. Run `test:bench:client` serially across files (`bun test --no-orphans`) while letting `client-scenarios.test.ts` manage its own `AT_ONCE` cap, and pass a single prebuilt test bundle via `MANENT_BENCH_WEB_DIR` across `bench.yml`.

### Enforced by

`.github/workflows/desktop.yml`, `.github/workflows/release.yml`, `.github/workflows/bench.yml`, `package.json`, `bench/test/client-scenarios.test.ts`, `tools/test/ci-workflow.test.ts`, and `bench/test/compare.test.ts`.

## Verify Playwright shard parity with `--list`, mark large stateless E2E files `mode: "parallel"`, and pass `--project=<name>` with file filters

- Date: 2026-12-01

### What happened

When adding 4-way Playwright sharding (`--shard=1/4..4/4`) to `.github/workflows/e2e.yml` and `tools/e2e-parallel.ts`, two Playwright CLI traps surfaced immediately: (1) `e2e/interface/focus.e2e.ts` holds 147 independent tests in a single file without `mode: "parallel"`, so Playwright's file-level sharder assigned 237 tests to shard `1/4` and **0 tests** to shard `2/4` (which causes Playwright to exit non-zero); and (2) Playwright's `--project` flag is variadic, so `--project tour demo/fresh-clone-demo.e2e.ts` consumed the file path as an unknown second project name instead of a file filter.

### How it was caught

Running `bun run --filter @manent/e2e test --list` across every `--shard=1/4..4/4`, `--grep @frame-budget`, `--grep-invert @frame-budget`, and standalone `fresh-clone-demo` invocation locally before pushing the workflow changes.

### Rule

Whenever sharding or filtering Playwright suites, verify exact test-count parity and per-shard balance locally with `--list` before pushing. Declare `test.describe.configure({ mode: "parallel" })` on large stateless E2E files (while keeping `workers: 1` in `e2e/playwright.config.ts` so intra-shard execution remains serial against one demo server) so Playwright balances shards evenly (`105 × 4 = 420` + `2` `@frame-budget` = `422`), and always pass `--project=<name>` with `=` when combining a project selector with positional file filters. Also strip `MANENT_DEMO_SKIP_BUILD` inside tests (`fresh-clone-demo.e2e.ts`, `reset-forgets.e2e.ts`) that spawn isolated child demos against fresh `MANENT_WEB_DIR` folders.

### Enforced by

`e2e/interface/focus.e2e.ts`, `e2e/offline/sentences.e2e.ts`, `e2e/playwright.config.ts`, `e2e/demo/reset-forgets.e2e.ts`, `e2e/demo/fresh-clone-demo.e2e.ts`, `tools/test/ci-workflow.test.ts`, and `tools/test/parallel-runners.test.ts`.

## Audit every transitive browser caller before running browserless CI unit tests (`test:unit:ci`)

- Date: 2026-12-01

### What happened

While removing Playwright Chromium installation from `.github/workflows/ci.yml`'s `verify` job by routing `bench/test/client-scenarios.test.ts` to `bench.yml`, an import-and-spawn audit of `bench/test/` revealed two additional unit test files that launch real headless Chromium: `bench/test/typing-bench.test.ts` (calling `typingScenario().run()` directly) and `bench/test/driver.test.ts` (spawning `bench/run.ts --child client/typing/typing-30.bench.ts`). Leaving either file inside `test:unit:ci` would stop browserless CI runners and waste several minutes on Chromium work outside `bench.yml`.

### How it was caught

Grepping all workspace test directories for `driver.ts` imports and `run.ts` subprocess spawns, then running `PLAYWRIGHT_BROWSERS_PATH=/nonexistent` against the remaining `bench/test/` suites and verifying quoted `--path-ignore-patterns='...'` syntax in `package.json` so shells do not expand `**`.

### Rule

Any browserless CI unit-test script must exclude every test file that launches a real browser (directly or through a child process), route all of them together into the Chromium-equipped workflow (`test:bench:client` in `.github/workflows/bench.yml`), single-quote `--path-ignore-patterns='...'` in `package.json`, and be verified under `PLAYWRIGHT_BROWSERS_PATH=/nonexistent`.

### Enforced by

`package.json` (`test:unit:ci`, `test:bench:client`), `tools/test/ci-workflow.test.ts`, and `bench/test/compare.test.ts`.

## Derive route `docId` synchronously, await command readiness and unaborted flushes in showcase steps, and prove server teardown and settled animations in E2E

- Date: 2026-11-30

### What happened

Follow-up three-OS, three-browser CI runs (`ubuntu-24.04`, `macos-26` and `windows-2025` across Chromium, Firefox and WebKit) exposed four additional runtime and E2E harness races: (1) `useDemoContext` read `docId` from `environment.shellState` (published inside `AppShell`'s `useLayoutEffect`), so during an atomic person-and-route switch `ShowcaseRail` / `useScriptWriters` rendered one tick with the incoming person's token and the outgoing person's private `docId` (`403 POST /api/demo/writers/running` on macOS WebKit); (2) `createShowcasePorts.runCommand` called `commands.run(id, "control")` immediately after typing three blocks onto the 120-page locked screenplay in Chapter 05, silently no-oping whenever `production.issue` (`ONLINE_AND_SYNCED`) was still disabled while edits synced on Windows Firefox, Windows WebKit and macOS Firefox; (3) `prepareChapterEntry` cleared `pendingFlushDocs` before awaiting an abortable `flushDocBeforeSwitch` (capped at `1.5 s`), dropping unflushed Chapter 01 fence reverts whenever a rapid `Prev`/`Next` mash aborted the intermediate epoch or Windows WebKit IndexedDB/WebSocket ACKs took longer than `1.5 s`, leaving duplicate text on the shared server across downstream runs; and (4) `e2e/interface/budgets.e2e.ts`'s `finally` block omitted the Library heading focus wait before running `SYSTEM_THEME` and asserted `not.toHaveAttribute("data-theme", "dark")` on a fresh context (which passed on frame 0 before WebSocket hydration), `e2e/interface/clean-workspace.e2e.ts` ran whole-page Axe without settling finite `document.getAnimations()` (sampling mid-fade `OfflineReadinessNotice` opacity at `3.54:1` on WebKit), and Windows WebKit timed out when `showcase-chapters.e2e.ts` checked Chapter 11's brief palette opening after six prior DOM round-trips or `showcase-controls-and-resilience.e2e.ts` clicked `Open second window` mid-Chapter 03 without retrying popover dismissal.

### How it was caught

Diagnosed directly from GitHub Actions `e2e` job logs across `ubuntu-24.04`, `macos-26` and `windows-2025` (Chromium, Firefox and WebKit), then verified locally with unit tests (`showcase-runner.dom.test.tsx`) and repeated Chromium and WebKit Playwright runs.

### Rule

Derive route `docId` synchronously from `useRouterState` in `useDemoContext` (falling back to `environment.shellState.docId` only on `/__stand-in`) so person switches never pair an incoming token with an outgoing document. In `createShowcasePorts.runCommand`, subscribe to `commands.subscribe` via `waitWithSignal` until `commands.state(id)` is `visible && enabled` before calling `commands.run`. Keep pre-switch fence flushes on an `8 s` ceiling (resolving immediately once `isHandleFlushed` is true) and remove each ID from `pendingFlushDocs` only after its flush finishes unaborted (`!signal.aborted && !isStale()`). In shared-server E2E teardowns, always await screen focus before palette shortcuts and prove a real server round-trip across two isolated contexts (`dark` → cleared) rather than asserting initial attribute absence; settle finite `document.getAnimations()` before every whole-page Axe scan, observe short-lived Chapter 11 palette states immediately on entry, and retry Controls popover actions when an active chapter can dismiss popovers.

### Enforced by

`apps/web/src/demo/demo-context.ts`, `apps/web/src/demo/showcase/showcase-ports.ts`, `apps/web/src/demo/showcase/showcase-entry.ts`, `apps/web/test/showcase-runner.dom.test.tsx`, `e2e/interface/budgets.e2e.ts`, `e2e/interface/clean-workspace.e2e.ts`, `e2e/interface/showcase-chapters.e2e.ts`, and `e2e/interface/showcase-controls-and-resilience.e2e.ts`.

## Isolate companion boot caches, key `useOpenDocument` by `documents`, keep scripted typing frame-rate-independent, and pick in-viewport repeated Tour markers

- Date: 2026-11-30

### What happened

Cross-OS, cross-browser CI runs across Chromium, Firefox and WebKit exposed five subtle runtime and harness races: (1) `BOOT_SCRIPT` replayed `sessionStorage` and `localStorage` `manent.boot` onto `<html>` even for companion launch URLs (`?person=<id>&panels=closed`), and `clearCompanionTabState` only removed `sessionStorage` keys without stripping already-applied `data-theme`/`data-palette` attributes, letting a Dark opener tab bleed into an unpinned companion window before hydration; (2) `useOpenDocument(docId)` returned `opened.doc` whenever `opened.docId === docId` without checking `opened.documents === documents`, leaking the outgoing person's `access: "edit"` handle during the transitional person-switch render so `useScriptWriters` sent `POST /api/demo/writers/running` with the incoming person's token (`403`) on WebKit; (3) `runTypingSteps` dispatched one ProseMirror transaction per character with no wall-clock catch-up, turning a 6-second Chapter 05 typing beat on a 120-page locked-page screenplay into a 90–150 second timeout on shared CI runners; (4) `resolveTourStepTarget` always picked the first DOM match for repeated virtualised markers like `[data-tour="page_lock"]`, causing `useTourRing` + `MutationObserver` on Page 18 to scroll up to an earlier mounted sheet's lock and cascade away from Page 18; and (5) `e2e/rundown/axe.e2e.ts` audited `prompter:window` without settling `[data-slot="toggle-group-item"]` colour transitions, while `e2e/interface/demo-stage.e2e.ts` went Offline before verifying blocks had mounted, `jumpToChapter` did not pause active chapters before opening the Chapters popover, and `e2e/support/showcase.ts` missed WebKit's aborted-fetch `pageerror` and stopped-server console messages.

### How it was caught

Diagnosed from GitHub Actions `e2e` and `demo` logs across `ubuntu-24.04`, `macos-26` and `windows-2025` (Chromium, Firefox and WebKit), then reproduced and verified locally with unit tests and three-browser Playwright runs.

### Rule

Skip `manent.boot` replay in `BOOT_SCRIPT` for `?person=…&panels=closed` companion launches and strip `data-theme`/`data-palette` in `clearCompanionTabState`. Always key `useOpenDocument` on both `documents` and `docId` so a person switch never returns the outgoing person's `DocumentServices` during render. Drive scripted showcase typing with wall-clock catch-up against the same injected `now`/`sleep` clock (`environment.now`) so slow devices batch behind-schedule characters into single transactions while fast devices preserve single-character cadence. When resolving repeated `[data-tour="…"]` markers across virtualised pages, prefer the visible match closest to the viewport centre rather than DOM index `0`. Settle CSS transitions before running Axe on `prompter:window`, wait for editor blocks before cutting the network in offline tests, pause active chapters before opening Demo popovers, and filter browser-specific expected stopped-server and aborted-ws-ticket messages cleanly in showcase error trackers.

### Enforced by

`apps/web/test/boot.test.ts`, `apps/web/test/demo-appearance.dom.test.tsx`, `apps/web/test/showcase-runner.dom.test.tsx`, `apps/web/test/tour-step-locator.dom.test.tsx`, `apps/web/src/screens/document/open-document.ts`, `e2e/rundown/axe.e2e.ts`, `e2e/interface/demo-stage.e2e.ts`, `e2e/interface/showcase-chapters.e2e.ts`, `e2e/interface/showcase-controls-and-resilience.e2e.ts`, `e2e/tour/production-locked-page.e2e.ts`, and `e2e/support/showcase.ts`.

## Keep `<html>` style-free, hide unlayered Demo Bar controls in `@container`, preserve stand-in mounts across Send, scope demo pinning, and guard skipped heavy seeding and cross-browser Tour steps

- Date: 2026-11-30

### What happened

Three-OS, three-browser CI runs (`ubuntu-24.04`, `macos-26`, `windows-2025` across Chromium, Firefox and WebKit) exposed seven distinct cross-engine and integration defects after the unified Demo Tour landed: (1) setting `--demobar-active-h` on `document.documentElement.style` broke the invariant that `<html>` carries no inline `style` attribute; (2) hiding narrow-viewport Demo Bar pills with Tailwind v4 `hidden sm:inline-flex` lost the CSS cascade to unlayered `.mn-demo-pill { display: inline-flex; }` in `theme.css`, crowding `demo:person` down to `6 × 26 px` at `375 px`; (3) switching `ShellPage` from `standInMount` to `services.mount` (and clearing `shellState.docId` on `/__stand-in` in `onBeforeRouteMount`) unmounted the stand-in editor when Send covered it, losing caret and scroll on Back; (4) pinning every local `appearance.theme` write even outside the tour hijacked manual person switches (`sam` → `leo`), while shared E2E tests left `sam` in Dark mode for downstream companion checks; (5) under `MANENT_SKIP_BACKGROUND_SEED=1`, leaving `heavy` as `seeding: null` triggered `403 POST /api/docs` for the unseeded heavy workspace index, whereas leaving `seeding.failed === false` kept every client polling `/api/me` indefinitely, and an outgoing person's `runningWriters` interval could send the incoming person's token right after `commitStaged`; (6) smooth-scrolling 10+ pages via `scrollIntoView` inside Firefox side-panel step clicks stalled before `TourSpotlightOverlay` settled; and (7) `selectTourStep` in `e2e/support/tour.ts` called `openTourPanel` while `Details` or `Beside` was open in the side panel, hiding step targets before `TourFloatingBar` finished mounting.

### How it was caught

Diagnosed from GitHub Actions `verify`, `e2e` and `demo` logs across all three operating systems and browsers, then reproduced and verified locally in Chromium, Firefox and WebKit Playwright runs alongside targeted DOM unit tests.

### Rule

Publish layout custom properties such as `--demobar-active-h` on `AppShell`'s `.mn-wco` grid container rather than `document.documentElement.style`. Put responsive `display: none` rules for unlayered `.mn-bar` pills inside unlayered `@container mn-bar (width < 40rem)` blocks so they win the cascade at `375 px`. Retain `standInMount` while a covered route displays the same stand-in `docId`, and skip `/__stand-in` in `onBeforeRouteMount`. Gate `bindDemoAppearancePin` local writes behind an existing tab pin or an active/pending showcase session (`ShowcaseSession` pins the resolved polarity on tour entry), and always restore shared-server persona theme mutations in E2E `finally` blocks. When `MANENT_SKIP_BACKGROUND_SEED=1` skips Lanternfield Studios seeding, mark `heavy` non-ready via `heavy.failed()` so clients neither open the unseeded workspace index nor poll `/api/me` forever; key `WRITERS_QUERY` by `userId` and short-circuit `runningWriters` once `usePerson` switches. Scroll `[data-region="page"]` directly with instant jumps beyond `1.5` viewports and a single post-pagination re-centre check in `useTourRing`. In E2E helpers, use `pressKeyOf(page, "edit.find")`, gate Chromium-only clipboard permissions, settle transient toast animations before Axe scans, and never click `openTourPanel` while `[data-region='side_panel']` is already showing another panel.

### Enforced by

`apps/web/test/atomic-person-route.dom.test.tsx`, `apps/web/test/demo-appearance.dom.test.tsx`, `apps/web/test/editor-host.dom.test.tsx`, `apps/web/test/tour-spotlight.dom.test.tsx`, `e2e/interface/appearance.e2e.ts`, `e2e/interface/budgets.e2e.ts`, `e2e/interface/demo-stage.e2e.ts`, `e2e/interface/send.e2e.ts`, `e2e/interface/ux-maturity.e2e.ts`, `e2e/interface/showcase-chapters.e2e.ts`, `e2e/interface/showcase-controls-and-resilience.e2e.ts`, and `e2e/support/tour.ts`.

## Thread real settings origin, commit `?person=` atomically at route mount, never mutate ProseMirror DOM attributes for overlays, and put typed metadata on Tour steps instead of regex parsing

- Date: 2026-11-30

### What happened

During live-browser testing and structural review of the unified Demo Tour and pinpoint Tour Spotlight, five distinct classes of subtle defects surfaced: (1) setting `data-tour-spotlight-active="true"` on a block `<p data-id>` inside `.ProseMirror` caused ProseMirror's `DOMObserver` to detach and re-render the block in a loop, making spotlighted lines unclickable; (2) inferring whether a setting change came from the user or remote hydration by spying on `guard.check("settings")` and microtasks in `services/context.tsx` leaked mid-batch CRDT partial writes and polluted shared services, even though `BagStore.changed` in `packages/settings/src/store.ts` already received `origin: "local" | "remote"`; (3) committing `usePerson.getState().setPerson(...)` inside `router.tsx` `beforeLoad` ahead of route commit caused mounted outgoing screens to render a frame with the incoming person's workspace or token (and swapping a shared `scopedApi` on `RootLayout` leaked the staged token to outgoing `api.me()` calls and bypassed `onBuildId`); (4) leaving Chapter 11 before restored user preferences flushed on `Y.Map` index docs allowed subsequent sessions to inherit `dark` + `nightfreq` because `isHandleFlushed` checked only `waiting === 0` rather than `synced && waiting === 0 && saved !== false`; and (5) parsing authored English Tour prose with a 1,014-line regex locator produced brittle edge cases on unnumbered scenes and empty virtualised page sheets while leaving six retired demo files and four >1,000-line monoliths in the tree.

### How it was caught

Live Chromium Playwright walkthroughs caught the ProseMirror detach loop, Chapter 11 preference flush lag and cross-person 403 race; a full structural audit and paired adviser reviews then surfaced the `BagStore` deferred-remote/hold-release origin races, `scopedApi` token leak, stale staged-person leak on superseding navigations, unnumbered `scene`/`page` locator fallbacks, `ShowcaseSession.dispose()` unmount leaks and house size/glossary/unused-export violations.

### Rule

Never set overlay attributes on nodes inside `[contenteditable="true"], .ProseMirror` — drive in-page highlights strictly through an external portal overlay. Expose `SettingOrigin = "local" | "remote"` directly from `SettingsStore.subscribe` (keyed by per-key `version` and `pendingRemote` across `deferRemote` and `hold()`/`release()`) rather than inferring origin through guard spies, and keep demo pinning isolated in `apps/web/src/boot/demo-appearance.ts`. Stage `?person=` switches in `router.tsx` `beforeLoad`, confirm them through per-request `api.me({ token })` without replacing `deps.api` on mounted screens, commit atomically in `onBeforeRouteMount`, and clear staged state on superseding navigations and `onResolved`. Wait for `synced && waiting === 0 && saved !== false` when flushing `Y.Map` index docs before person switches or disconnect. Store typed `cue` and `focus` metadata directly on `TourStep` (validated by `checkTourFile`) instead of regex-parsing prose, retire superseded files and CSS immediately, and keep every source file within the 400-line ceiling checked by `tools/test/size.test.ts`.

### Enforced by

`packages/settings/test/store.test.ts`, `apps/web/test/demo-appearance.dom.test.tsx`, `apps/web/test/atomic-person-route.dom.test.tsx`, `apps/web/test/tour-spotlight.dom.test.tsx`, `apps/web/test/tour-step-locator.dom.test.tsx`, `apps/web/test/showcase-runner.dom.test.tsx`, `packages/demo/test/tour.test.ts`, `tools/test/size.test.ts`, `tools/test/glossary.test.ts`, `e2e/interface/showcase-chapters.e2e.ts`, `e2e/interface/showcase-controls-and-resilience.e2e.ts`, `e2e/interface/demo-stage.e2e.ts` and `e2e/tour/write-game-script.e2e.ts`.

## Serialise supervisor stop/start, reset facts on editor unmount, keep O(N) book context off dispatch, pass live furniture into Export tiles, and clear `until_dismissed` receipts ahead of queued toasts

- Date: 2026-11-29

### What happened

CI Wave 2 across `ubuntu-24.04`, `macos-26` and `windows-2025` exposed six distinct runtime and harness races: (1) `ServerProcess.stop()` in `tools/demo/supervisor.ts` had no in-flight mutex, so an overlapping `POST /start-server` during a slow Windows `stop` could return immediately while `stop()` still set `state = "stopped"` and cleared `this.child`, leaving 78 downstream E2E tests hitting `ERR_CONNECTION_REFUSED`; (2) `EditorHost` unmounted an editor without resetting `FactsWriter`, leaking the previous script's `scene` readout onto a newly opened blank script when the mount arrived a frame later; (3) `createFurnitureSync` called `pageRunningContext(pagination)` synchronously inside `plugin().update()` on every keystroke and remote edit (an O(N) scan of all 32,000 blocks on a 2,000-page book), while `firstsOnPages` scanned all pages and `labelSyncPlugin` rebuilt a 2,000-element label array per keystroke; (4) `PageTiles` in `apps/web/src/send/page-tiles.tsx` called `drawSheet(engine, p, index)` without `liveFurniture(docId)`, omitting custom headers, footers and titles on the Export preview; (5) `SceneSection` passed the full `OutlineRow` object into an unmemoised `SynopsisField`, causing Base UI `<Input>` to re-render and mutate `<input>` whenever the 250 ms outline word-count tick landed mid-typing on slower CI runners; and (6) `until_dismissed` `"N changes synced"` receipts stayed at the head of `MessageSlot`, blocking subsequent lock/import toasts indefinitely until dismissed, while un-awaited initial sync on `/__stand-in` caused `StatusButton` to flip `data-tone` and trigger `transitionrun` mid-typing.

### How it was caught

Diagnosed from GitHub Actions `verify`, `e2e` and `demo` logs across all three operating systems and browsers, then reproduced with targeted test-first unit tests in `supervisor.test.ts`, `editor-host.dom.test.tsx`, `furniture.test.ts`, `sw-lifecycle.test.ts` and `page-tiles.dom.test.tsx`.

### Rule

Track an in-flight `stopping` promise in `ServerProcess` so `begin()` and `reset()` always await an active `stop()` before inspecting `state` or spawning a child. Call `facts.reset?.()` in `EditorHost`'s effect cleanup whenever an editor unmounts. Keep full-document book running-context updates debounced (`250 ms`) off the keystroke/remote-edit dispatch path, binary-search page ranges in `decorationsFor`, and skip `setPageLabels` when labels are unchanged. Always pass `liveFurniture(docId)` when rendering `PageTiles` for Export/Print previews. Memoise `<Input>` wrappers (`SynopsisField`) on primitive props so unrelated outline metrics never mutate form controls during typing. In E2E tests, wait for initial `"Saved · Synced"` before measuring typing animations, dismiss any visible `until_dismissed` sync receipt before asserting a queued toast, call `page.bringToFront()` in multi-context WebKit helpers, and use `MANENT_DEMO_FAST_RESET=1` snapshot copies in Playwright's shared web server while keeping full `seedAgain()` tested in standalone demo specs.

### Enforced by

`tools/test/supervisor.test.ts`, `apps/web/test/editor-host.dom.test.tsx`, `packages/editor/test/furniture.test.ts`, `packages/editor/test/pagination-decorations.test.ts`, `apps/web/test/page-tiles.dom.test.tsx`, `apps/web/test/sw-lifecycle.test.ts`, `tools/test/demo-cli.test.ts`, `e2e/interface/typing.e2e.ts`, `e2e/production/lock-issue-recall.e2e.ts`, `e2e/offline/support.ts`, and `e2e/tour/write-header-footer.e2e.ts`.

## Rewrite universal `group-has` `:is(... *)` selectors at build time, revoke background staging claims safely before reset, and guard typing silence, Tour popover re-open and WebKit SW reload

- Date: 2026-11-29

### What happened

Cross-platform CI runs on `ubuntu-24.04`, `macos-26` and `windows-2025` exposed six subtle browser-engine and OS defects: (1) Tailwind v4 compiled 7 `group-has-*` utilities in pinned stock components into 11 `.cls:is(:where(.group/...):has(...) *)` selectors whose universal descendant `*` inside `:is(...:has(...))` disabled Blink's `:has()` fast-reject filter, turning every DOM edit on a 2,000-page manuscript (~19,936 DOM nodes) into a `62–71 ms` full-document `UpdateLayoutTree` (`148 ms` per remote-edit dispatch, failing `editor/remote.e2e.ts` and inflating `editor/budgets.e2e.ts` past `16 ms`); (2) `tools/demo/seed.ts:seedAgain()` removed `<dataDir>/data` while a background seed still held open SQLite handles and `cwd = data/staging/heavy`, throwing `EBUSY` on Windows `POST /reset` without revoking `staging/heavy/run.json`; (3) `bench/test/client-scenarios.test.ts` and non-tour E2E runs launched the 5-minute background Lanternfield Studios seeder alongside every process and stopped demo supervisors with raw `SIGINT` instead of `POST /shutdown`; (4) `OfflineReadinessNotice` auto-dismissed after `5 s` without deferring during active editor keystrokes or suppressing on `/__stand-in`, mutating `<aside>`/`aria-live` and firing button transitions mid-typing on Firefox and WebKit; (5) `useTourPopoverSync` memoised only the `demo:*` target string, so advancing from step 0 (`demo:connection`) to step 2 (`demo:connection`) after clicking into the page never re-opened the Live popover; and (6) `startSwLifecycle` gated `controllerchange` reloads behind `hadController` even after an explicit `apply()`, and relied solely on `controllerchange`, which WebKit can omit when activating a waiting Service Worker.

### How it was caught

Item (1) was isolated by Chromium CDP CPU profiling, Blink tracing and a stylesheet rule-rewrite ablation on a 2,000-page manuscript (`148 ms` → `11.6–12.7 ms`); items (2)–(6) were caught from the `ubuntu-24.04`, `macos-26` and `windows-2025` GitHub Actions logs (`verify`, `e2e`, `demo`) and reproduced directly in unit tests.

### Rule

Post-process built web CSS (`apps/web/src/build/css-selectors.ts`) to hoist single-compound `:is(<ancestor>:has(...) *)` (and `-webkit-any` / `-moz-any`) selectors to ancestor-first `<ancestor>:has(...) .cls` form without touching SHA-256-pinned stock TSX files, and pin zero universal `group-has` selectors in `apps/web/test/build.test.ts`. Before removing `<dataDir>/data` during `resetSeed`, atomically revoke `data/staging/heavy/run.json` (`pid: 0`) and wait for a fresh live seed PID to self-exit via its 100 ms watch without ever signalling `run.pid`. Support `MANENT_SKIP_BACKGROUND_SEED=1`, shared pre-seeded benchmark data (`MANENT_BENCH_SEED_DIR`) and graceful `POST /shutdown` teardown in benchmark and non-tour E2E harnesses. Defer `OfflineReadinessNotice` phase transitions and auto-dismiss for `2 s` after editor keystrokes and suppress it on `/__stand-in`. Key `useTourPopoverSync` on `${scenarioId}:${step}:${locateNonce}:${target}` so repeated `demo:*` targets re-open their popover. In `startSwLifecycle`, honour explicit `updateRequested` ahead of `hadController` and reload once a waiting worker transitions to `activated` as a WebKit fallback.

### Enforced by

`apps/web/src/build/css-selectors.ts`, `apps/web/test/css-selectors.test.ts`, `apps/web/test/build.test.ts`, `tools/demo/seed.ts`, `tools/test/demo-cli.test.ts`, `apps/server/src/main.ts`, `bench/client/driver.ts`, `bench/test/client-scenarios.test.ts`, `apps/web/src/pwa/offline-readiness-notice.tsx`, `apps/web/test/offline-readiness-notice.dom.test.tsx`, `apps/web/src/demo/demo-stage-hooks.ts`, `apps/web/test/demo-stage.dom.test.tsx`, `apps/web/src/boot/sw-lifecycle.ts`, `apps/web/test/sw-lifecycle.test.ts`, and `tools/test/ci-workflow.test.ts`.

## Keep `.pb-col` clear of float clearing, keep chrome writing-focus pure CSS, share prebuilt bundles in parallel bench tests, and guard Windows TCP close and WebKit SW relaunch

- Date: 2026-11-29

### What happened

Auditing cross-platform GitHub Actions (`verify` and `e2e` across `ubuntu-24.04`, `macos-26` and `windows-2025` in Chromium, Firefox and WebKit) uncovered five distinct product and harness regressions: (1) adding `clear: both` to `.pb` in `packages/editor/src/page/page-css.ts` caused `.pb-col` breaks inside non-floated `.el.dual-r` columns to clear left-floated `.el.dual-l` blocks and drop below the left column; (2) `useWritingFocusAttr` toggling `data-writing="true"` with CSS transitions on `.mn-bar` and `.mn-book-pill`, plus un-gated 2 s `useLiveKeystrokeP50` state updates, caused DOM mutations and `transitionrun` animations outside `[data-region="page"]` during active typing (violating ADR 0031); (3) `bench/test/client-scenarios.test.ts` spawned 12 parallel demo processes each running `bun install --frozen-lockfile` and `apps/web/build.ts`, exhausting CI runners past the 240 s startup window; (4) `bench/desktop/wake.bench.ts`'s `startTcpProxy` called `client.destroy()` on `upstream.on("close")`, aborting in-flight HTTP responses on Windows IOCP before `upstream.pipe(client)` flushed them (`503` on `/api/local/sign-in-to-sync`), while `NodeCore.signInToSync` did not await `reseed.wait()`; and (5) cross-browser E2E harnesses tripped over Linux WebKit replacing spaces with underscores in `download.suggestedFilename()`, WebKit tearing down persistent contexts when closing the last tab or racing waiting Service Worker activation without a profile relaunch, `offline/support.ts`'s `serverTo()` using Playwright's context-bound `request.post` (leaving the shared demo server stopped after a timeout), and dark-mode axe sampling running mid-`fade-in-0` on Base UI popovers.

### How it was caught

By inspecting the `ubuntu-24.04`, `macos-26` and `windows-2025` `verify` and `e2e` GitHub Actions logs and reproducing every case locally across Chromium, Firefox and WebKit.

### Rule

Keep `.pb-col { clear: none; }` alongside `.pb { clear: both; }` so split dual-dialogue right columns never clear the left float. Style editor-focus chrome settling with pure CSS (`body:has([data-editor-host]:focus-within)`) without transitions or keystroke timers, and suppress periodic Demo Bar readout updates while keystrokes are active (`>= 1,500 ms` quiet window). Prebuild the test web bundle once in parallel benchmark test suites (`MANENT_BENCH_WEB_DIR`, `MANENT_DEMO_SKIP_INSTALL=1`, `MANENT_DEMO_SKIP_BUILD=1`). Never destroy the downstream socket inside `upstream.on("close")` when piping a TCP proxy (let `pipe()` drain and end cleanly, destroying only on `error` or explicit `suspend`), and await `reseed.wait()` before `signInToSync`. In Playwright tests, capture `HTMLAnchorElement.prototype.click` `download` attributes instead of asserting spaces in `suggestedFilename()`, keep an uncontrolled page alive or relaunch the persistent profile folder when testing Service Worker updates across WebKit, use plain `fetch()` with teardown recovery when controlling a shared demo server, wait for script content before going offline, use `waitUntil: "domcontentloaded"` in `signedInAs` so Firefox font-stalling tests do not hang on `window.load`, and wait for popover entrance animations to reach `opacity: 1` before running axe contrast scans.

### Enforced by

`packages/editor/test/page-styles.test.ts`, `packages/local-node/src/node/core.ts`, `bench/client/driver.ts`, `bench/desktop/wake.bench.ts`, `bench/test/client-scenarios.test.ts`, `e2e/typesetting/editor-decorations.e2e.ts`, `e2e/editor/typing.e2e.ts`, `e2e/interface/typing.e2e.ts`, `e2e/interface/demo-stage.e2e.ts`, `e2e/offline/shell.e2e.ts`, and `e2e/offline/support.ts`.

## Pre-arm below-the-fold masked headings at full opacity before scroll, pad clip masks for descenders, and bind every two-tone display accent to `var(--accent)`

- Date: 2026-11-29

### What happened

Reviewing all display headings across `site/index.html`, `site/compare.html` and `site/design-system.html` during live scrolling uncovered three compounding typographic and motion defects: (1) `.lp-mask { overflow: clip; padding-bottom: 0.05em }` paired with tight `line-height: 1` / `1.05` sliced off the bottom of every descender (`g`, `p`, `y`, `q`) across Inter and Source Serif 4 Italic; (2) `[data-kinetic-head]` headings started un-armed at `translateY(0%)`, scrolled visibly into the bottom 8% of the viewport, and were then yanked back down to `translateY(104%)` and `opacity: 0.001` mid-scroll before re-sliding up; and (3) two headings on `index.html` and the closing headings on `compare.html` and `design-system.html` kept hardcoded neon-lime `.lp-lime` (`#d4f27a`) while every other heading used theme-reactive `var(--accent)`, Act 5's heading was centred against five left-aligned siblings, and `#faq-title` lacked masked reveal markup altogether.

### How it was caught

Reported by the project owner with eight annotated screenshots from the live site showing flat-clipped `g`/`y`/`p` descenders, colour/alignment drift, and headings vanishing mid-scroll before re-animating, then audited across all 15 `[data-kinetic-head]` elements in Playwright and `@axe-core/playwright`.

### Rule

Give display line-masks negative-compensated descender and italic-overhang clearance (`padding-bottom: 0.22em; margin-bottom: -0.22em; padding-inline-end: 0.08em; margin-inline-end: -0.08em` on `line-height >= 1.06` / `1.1`) and release `.lp-mask` to `overflow: visible` on hero headings and on `.is-revealed` once each entrance finishes. Pre-arm below-the-fold masked headings at `translateY(112%)` with `opacity: 1` before observation so they glide up cleanly once without flashing out or tripping WCAG contrast checks, flush skipped headings when scrolled past above the viewport, and clear transforms whenever reduced motion or Pause is active. Bind every two-tone display accent line to `var(--accent)` so headings stay cohesive across all 24 studio themes.

### Enforced by

`site/assets/landing.css`, `site/assets/compare.css`, `site/assets/design-system.css`, `site/assets/landing.js`, `site/assets/compare.js`, `site/assets/design-system.js`, and `docs/development/design-system.md`.

## Keep CSS scroll-driven entrances at full opacity, make scrollable regions keyboard-focusable, and extend visible labels with `.m-sr` spans

- Date: 2026-11-29

### What happened

During the ground-up redesign of `site/index.html`, `site/compare.html` and `site/design-system.html`, four accessibility and rendering pitfalls surfaced across desktop and `390 × 844` mobile views: (1) starting `@supports (animation-timeline: view())` keyframe animations at `opacity: 0` left text partially faded mid-scroll and caused `@axe-core/playwright` to flag ~130 WCAG contrast violations, while dimming buried sticky stacking cards with translucent `opacity` let underlying card ink bleed through; (2) adding overriding `aria-label` attributes onto visible controls (`.brand.brand-ligature`, `.lp-kbd-pill`) triggered WCAG 2.5.3 `label-content-name-mismatch`; (3) horizontally scrollable `<pre>` code blocks (`.lp-dl-pre`) and comparison/credits table containers on `390 px` viewports triggered WCAG 2.1.1 `scrollable-region-focusable` when they lacked keyboard focusability; and (4) omitting explicit `height: auto` on responsive `<img>` captures distorted aspect ratios once explicit width/height attributes were set.

### How it was caught

By automated Playwright and `@axe-core/playwright` WCAG 2.2 AA audits across Desktop Dark/Light (`1440 × 900`), tablet (`1024 × 768`) and Mobile (`390 × 844`) alongside live screenshot inspection across all three public pages and all 48 studio skins.

### Rule

Animate scroll-driven entrances with `transform` only while keeping `opacity: 1`, and dim recessed sticky cards with `filter: brightness(...)` rather than partial opacity. Never override visible control text with a different `aria-label`; extend accessible names cleanly using visually hidden `.m-sr` spans. Give every horizontally scrollable `<pre>` or table wrapper `tabindex="0"` and a descriptive `aria-label`. Keep `img { height: auto }` on fluid screenshots while sizing full-bleed backdrop artwork explicitly.

### Enforced by

`site/assets/landing.css`, `site/assets/compare.css`, `site/assets/design-system.css`, `site/index.html`, `site/compare.html`, `site/design-system.html`, and `docs/development/design-system.md`.

## Keep multi-column desktop disclosures height-invariant, isolate theme switchers on 24-theme pages, check vendor licences before bundling into `site/`, and map canvas overlays in image space

- Date: 2026-11-29

### What happened

Four structural pitfalls surfaced while unifying `site/index.html`, `site/compare.html` and `site/design-system.html` onto the shared `landing.css` + `landing-vendor.js` + `footer-sketch.js` stack: (1) pairing two columns of expanding `<details>` boxes in `#faq` left wide empty voids and shifted parent height whenever one question opened; (2) `playgrounds.js` intentionally skips `[data-theme-picker]` whenever `#ds-theme-grid` exists, so `design-system.html` cannot rely on `[data-theme-picker]` for masthead polarity switches; (3) evaluating third-party scrollytelling libraries initially surfaced GSAP, whose proprietary Webflow Standard "No Charge" licence is incompatible with permissive open-source redistribution; and (4) pinning Canvas 2D ambient animations (cloak wind flutter, canyon mist) to raw viewport percentages drifted across desktop/mobile aspect ratios and between Dark and Light artwork poses, while any un-stamped edit to `site/` broke deterministic `?v=<sha256>` cache verification.

### How it was caught

By licence screening during ADR 0091 authoring, live multi-viewport inspection of `#faq`, `design-system.html` and the dual-theme canyon footer, and running `bun tools/stamp-site.ts --check` alongside `tools/test/site.test.ts` and `tools/test/build-site-vendor.test.ts`.

### Rule

Keep multi-column desktop disclosure lists height-invariant by anchoring the open answer panel inside a fixed-height master-detail split (`position: absolute` on desktop, degrading to a static single-column accordion on narrow screens). On pages that mount `#ds-theme-grid`, bind masthead polarity controls directly to `design-system.js` instead of `[data-theme-picker]`. Vendor only OSI-permissive libraries into `site/` (MIT `animejs` and `lenis` via `tools/build-site-vendor.ts` with notices in `site/assets/vendor-LICENSE.txt`). Map artwork-locked Canvas 2D overlays through an `object-fit: cover` image-coordinate transform (`imgToCanvas(u, v)`) calibrated per polarity asset, and always run `bun tools/stamp-site.ts` after editing any `site/` file.

### Enforced by

`tools/build-site-vendor.ts`, `tools/test/build-site-vendor.test.ts`, `tools/stamp-site.ts`, `tools/test/site.test.ts`, `docs/decisions/0091-landing-page-motion-stack-and-asset-isolation.md`, `site/assets/footer-sketch.js`, and `docs/development/design-system.md`.

## Scope ARIA role selectors, omit `border-radius` on directional accent borders, sync theme-transition UI via listeners, and avoid hardcoded inverted section colours on multi-theme pages

- Date: 2026-11-28

### What happened

Four classes of visual regression surfaced during live multi-theme review of `site/`: (1) an unscoped `[role="tab"]` selector in `site/assets/site.css` bled into `#pg-palette-dialog`'s scope buttons, stretching the active tab into a tall vertical box; (2) combining `border-radius` with a single-side `border-inline-start` or `border-left` accent bar curved the accent rail awkwardly on palette rows, history timeline items, revision sheets, notice cards and the AI pledge plaque; (3) toggling Dark mode inside `#pg-palette-dialog` called `renderPal()` synchronously before `document.startViewTransition` mutated `activeScheme`, leaving the switch stuck on `Off`; and (4) legacy `.closing` CSS hardcoded `background: var(--code-bg)` and `--fg: var(--code-fg)` without updating `--paper`, turning `#download` into a black band in Light mode and rendering white-on-white invisible text inside `.mv-desktop`.

### How it was caught

By live visual inspection of `site/index.html` across Dateline Dark and Light modes at `1280 × 800` and `390 × 844`.

### Rule

Scope ARIA role selectors (`[role="tab"]`, `[role="option"]`) to their owning component container (`.tabs [role="tab"]`). Keep `border-radius: 0` on every element carrying a directional accent border (`border-inline-start` or `border-left`). Subscribe theme-reactive widgets (`#pg-palette-dialog`, `[data-inst-rev]`) to `onThemeChangeListeners` rather than reading theme state synchronously after `startViewTransition`. Never hardcode inverted background or `--fg` overrides on page sections inside a multi-theme site — derive every section and embedded vignette strictly from active studio tokens (`--desk`, `--raised`, `--paper`, `--fg`, `--accent`, `--frame-border`, `--frame-shadow`).

### Enforced by

`tools/test/site.test.ts`, `docs/development/design-system.md`, `site/assets/site.css`, `site/assets/playgrounds.css`, `site/assets/playgrounds.js`, and `site/assets/vignettes.css`.

## Mark canary tag releases as `--prerelease` and give parallel CI Playwright setup waits headroom

- Date: 2026-11-28

### What happened

Two small release and CI rough edges appeared during end-to-end GitHub Actions verification: (1) `.github/workflows/release.yml` created `channel-canary` with `--prerelease` but created the tagged `v0.1.0-canary` release without `--prerelease`, causing a canary build to appear as the repository's latest stable release on GitHub; and (2) `bench/client/driver.ts`'s `signIn` setup waited for `[data-editor-host] .mn-page-view` with Playwright's default `30 s` timeout, which timed out across Linux, macOS and Windows `verify` runners when `bun test --parallel` ran 685 test files concurrently.

### How it was caught

By inspecting the published `v0.1.0-canary` release metadata (`isPrerelease: false`) after `release` run completion and the `verify` failure logs across all three OSes.

### Rule

Pass `--prerelease` to `gh release create` whenever `CHANNEL=canary` in `.github/workflows/release.yml`, and give pre-measurement Playwright setup waits (`signIn` in `bench/client/driver.ts`) explicit `90 s` headroom so parallel `verify` CPU contention does not cause false failures.

### Enforced by

`.github/workflows/release.yml`, `tools/test/ci-workflow.test.ts`, and `bench/client/driver.ts`.

## Avoid unbounded `Math.min`/`Math.max` spreads and quadratic queue copies, scope WebSocket CSP to allowed hosts, isolate `@manent/demo` in `apps/web`, and guard async screen-title announcements

- Date: 2026-11-28

### What happened

An architectural review of the repository surfaced five recurring classes of subtle defect across sync, server security and the web shell: (1) `packages/sync-client` (`journal.ts`, `recover.ts`, `move.ts`), `apps/web/src/services/sync/device-trust.ts` and `packages/server-core/src/sync/write-path.ts` spread unbounded entry/queue arrays into `Math.max(...arr)` / `Math.min(...arr)`, which throws `RangeError: Maximum call stack size exceeded` once an offline journal grows large enough, while `write-path.ts` (`keepHeld`, `flush`) copied entire batch arrays on every queued item; (2) `htmlCsp` emitted wildcard `ws: wss:` in `connect-src` instead of host-scoped origins; (3) `tools/boundaries.config.ts` allowed `@manent/demo` anywhere in `apps/web`, letting 14 product screens import `DEMO_PEOPLE`, `demoPersonName` or `TOUR` directly; (4) `DocumentScreen` and `RundownScreen` called `dom.announce(title)` inside `[docId]`-only effects, reading a stale fallback title when metadata arrived asynchronously; and (5) `ZOOM_PRESETS`/`ZOOM_MIN`/`ZOOM_MAX` were recomputed in four separate modules across `@manent/commands` and `apps/web`.

### How it was caught

By a full-repository advisory audit of hot paths, security headers, boundary rules and screen hooks, then verified test-first with 700,000-entry spread-overflow tests, CSP host/HTTPS assertions, boundary checks and async-title DOM tests.

### Rule

Never spread user-scaled or journal-scaled arrays into `Math.min(...)` / `Math.max(...)` or rebuild map-held arrays with `[...prev, item]` inside batch loops — use linear `for` loops and local `.push()`. Never emit bare `ws:`/`wss:` wildcards in HTML CSP: derive host-scoped `ws://<host>` / `wss://<host>` (only `wss://` on `https:`) strictly after `allowedHosts.has(url.host)`. Keep `@manent/demo` confined to `apps/web/src/demo/` (and test-only `src/screens/states/`) via `tools/boundaries.config.ts` zones and a single bridge module (`apps/web/src/demo/demo-bridge.ts`). Separate navigation focus effects (`[docId]`) from guarded async title announcements (`useScreenAnnounce`) so resolved titles are announced without stealing focus or re-announcing on rename, and export shared zoom bounds once from `@manent/commands`.

### Enforced by

`packages/sync-client/test/journal.test.ts`, `packages/sync-client/test/recovery.test.ts`, `packages/sync-client/test/move.test.ts`, `apps/web/test/device-trust.test.ts`, `packages/server-core/test/write-path.test.ts`, `packages/server-core/test/static.test.ts`, `tools/boundaries.config.ts`, `tools/test/rules.test.ts`, `apps/web/src/demo/demo-bridge.ts`, `apps/web/src/screens/document/use-screen-announce.ts`, `apps/web/test/document-frame.dom.test.tsx`, `apps/web/test/rundown-screen.dom.test.tsx`, and `apps/web/test/zoom.test.ts`.

## Run headless Linux CEF smoke inside `dbus-run-session` with portals and keyring disabled to avoid 25 s D-Bus stalls

- Date: 2026-11-28

### What happened

Even after switching Linux `desktop:smoke` to a 24-bit Xvfb display and disabling GPU/Vulkan, `firstFrameMs` consistently stayed at `25.3–27.5 s` (`25,000 ms` plus normal startup), while `windows-2025` passed in `966 ms` and `macos-26` in `1,351 ms`. Under headless Xvfb on Ubuntu 24.04 without a live desktop session bus, GTK and Chromium synchronously wait for the hardcoded 25-second D-Bus timeout querying `org.freedesktop.portal.Desktop`, AT-SPI and GNOME Keyring/KWallet.

### How it was caught

By comparing `firstFrameMs` across three consecutive `desktop (ubuntu-24.04)` smoke runs (`25,368 ms`, `27,570 ms`, `26,462 ms`) against the GTK/D-Bus warnings printed at launch.

### Rule

Wrap headless Linux `desktop:smoke` in `dbus-run-session` with `GTK_USE_PORTAL=0` and `NO_AT_BRIDGE=1`, install `dbus`, and pass `"password-store": "basic"` in `apps/desktop/electrobun.config.ts` when `MANENT_CEF_DISABLE_GPU=1` is set.

### Enforced by

`.github/workflows/desktop.yml`, `apps/desktop/electrobun.config.ts`, and `tools/test/ci-workflow.test.ts`.

## Wait for Windows Task Scheduler binary swaps before reopening `MANENT_DATA_DIR`, and disable Linux Vulkan SwiftShader under CEF

- Date: 2026-11-28

### What happened

The third cross-platform `desktop` workflow run confirmed Windows built, installed, launched, synced and downloaded `0.0.2` cleanly, and Linux PSS dropped `idleRssBytes` from `1.17 GB` to `536.8 MB`, leaving two runtime quirks: (1) on Windows, Electrobun's `Updater.applyUpdate()` hands off to a Windows Task Scheduler job (`schtasks.exe /run`) whose clean session does not inherit `smoke.ts`'s temporary `MANENT_DATA_DIR`, so `smoke.ts` timed out waiting for `node.json` in the temp directory while `0.0.2` had already relaunched under `%APPDATA%\Manent`; and (2) on Linux (`ubuntu-24.04`), Electrobun preloads `libvk_swiftshader.so`, causing CEF GPU/SwiftShader helper processes to abort with `*** stack smashing detected ***` and stall `firstFrameMs` to `27.5 s` under Xvfb.

### How it was caught

By reading `windowsTaskPlan` in Electrobun's `updater_handoff.zig` alongside the `desktop (windows-2025)` and `desktop (ubuntu-24.04)` smoke logs.

### Rule

In Windows update smoke checks, wait for `Resources/version.json` inside the install root to reach the offered version, stop the Task-Scheduler-relaunched default-profile process, and relaunch the updated binary with `MANENT_DATA_DIR` so pending outbox sync is verified on the exact data folder. In `apps/desktop/electrobun.config.ts`, disable Vulkan on Linux CEF builds (`disable-vulkan` + `Vulkan` in `disable-features`) and allow `MANENT_CEF_DISABLE_GPU=1` for headless Linux Xvfb CI runs.

### Enforced by

`tools/desktop/smoke.ts`, `tools/test/desktop-installed-app.test.ts`, `apps/desktop/electrobun.config.ts`, and `.github/workflows/desktop.yml`.

## Drive Electrobun's Windows installer with `ELECTROBUN_INSTALLER_UI_AUTOCLOSE=1`, use 24-bit Xvfb + PSS on Linux smoke, and construct OS-native `file://` URLs in tests

- Date: 2026-11-28

### What happened

The second cross-platform GitHub Actions `desktop` and `ci` run uncovered three Windows/Linux harness defects after both platforms built cleanly: (1) `.github/workflows/desktop.yml`'s `Install (Windows)` passed `/S` and `--silent` to Electrobun's self-extractor (`Manent-Setup-canary.exe`), which expects no CLI flags and `ELECTROBUN_INSTALLER_UI_AUTOCLOSE=1` (leaving `MANENT_SMOKE_APP` empty); (2) Linux `desktop:smoke` passed every functional and live-update check (`saved`, `synced`, `secondInstanceDeferred`, `offlineSaved`, `updatedWithOutbox`, `noticesBeside`) but ran under `xvfb-run -a`'s default `640×480×8` paletted screen (triggering SwiftShader crashes and a 25 s first frame) while `ps -axo rss=` double-counted shared `libcef.so` mappings across all CEF helper processes (`1.17 GB`); and (3) `apps/desktop/test/url-scheme.test.ts` passed POSIX-only `file:///` paths without a drive letter to Node's `fileURLToPath`, which throws on Windows where absolute file URLs require a drive letter.

### How it was caught

By inspecting the `desktop (windows-2025)`, `desktop (ubuntu-24.04)` and `verify (windows-2025)` GitHub Actions logs alongside Electrobun's official `normal-installer.integration.test.mjs`.

### Rule

Run Electrobun's Windows setup executable with `ELECTROBUN_INSTALLER_UI_AUTOCLOSE=1` and no `/S`/`--silent` switches, fail loudly if `launcher.exe` is missing, and terminate any auto-launched instance before smoke begins. Run Linux `desktop:smoke` under a 24-bit `1440x940x24` Xvfb display and read Linux `/proc/<pid>/smaps_rollup` PSS in `tools/desktop/installed-app.ts` so shared `libcef.so` pages count once. Build `file://` URL test fixtures with `pathToFileURL` from OS-native absolute paths.

### Enforced by

`apps/desktop/test/url-scheme.test.ts`, `tools/test/desktop-installed-app.test.ts`, and `tools/test/ci-workflow.test.ts`.

## Keep Windows desktop PNG icons within `256 × 256` and install `libwebkit2gtk-4.1-0` on Linux Electrobun runners

- Date: 2026-11-28

### What happened

The first cross-platform GitHub Actions `desktop` run after unifying the Bound "M" icon set passed on `macos-26` (including full live `0.0.1 → 0.0.2` auto-update smoke) but failed on the other two platforms for two platform-specific Electrobun constraints: (1) `tools/desktop/generate-icons.ts` emitted `apps/desktop/assets/icon.png` at `512 × 512`, which Electrobun's `hutch` Windows `.ico` packager rejected with `invalid Windows PNG icon: PngTooLarge` (Windows ICO headers encode dimensions up to `256 × 256`); and (2) `ubuntu-24.04` built and installed both `0.0.1` and `0.0.2` cleanly but failed `desktop:smoke` at launch because `libNativeWrapper.so` dynamically links `libwebkit2gtk-4.1.so.0`, `libsoup-3.0.so.0` and `libjavascriptcoregtk-4.1.so.0` even when `defaultRenderer: "cef"` is configured.

### How it was caught

By running `.github/workflows/desktop.yml` across `macos-26`, `windows-2025` and `ubuntu-24.04` and inspecting the `windows-2025` build log and `ubuntu-24.04` smoke log.

### Rule

Keep `apps/desktop/assets/icon.png` at `256 × 256` (`ASSET_ICON_SIZE = 256`) so Windows `.ico` embedding always succeeds, and install `libwebkit2gtk-4.1-0` alongside `libgtk-3-0` and `libayatana-appindicator3-1` in Linux CI workflows and release notes whenever Electrobun's native launcher runs.

### Enforced by

`apps/desktop/test/icons.test.ts` and `tools/test/ci-workflow.test.ts`.

## Keep custom `.mn-table` rows on the shared `px-3` rail, budget fixed columns below each `@container` breakpoint, and never style status cells via `span:last-child`

- Date: 2026-11-28

### What happened

Reviewing the Library's Series, Projects, Continue and Rundowns tables with side panels open surfaced four compounding CSS layout defects: (1) refactoring `EpisodeRow` onto a custom `.mn-row` div omitted `flex` and `px-3`, leaving episode numbers and status labels flush against the card border and shifted relative to `.mn-table-head`; (2) fixed `shrink-0` episode columns revealed at `@2xl` (`672 px`) summed to `828 px`, crushing `flex-1` `Title` to `0 px` so `TITLE` painted over `WRITER` and the locked-pages icon collided with the writer avatar; (3) `PagesCell` switched `.mn-num` (`justify-content: flex-end`) to `flex-col` without `items-end`, left-aligning numeric page counts while `PAGES` and `—` rows stayed right-aligned; and (4) `PLACE_COLUMN` targeted `.mn-row > span:last-child`, which hit `Row`'s trailing `[data-menu-spacer]` whenever a row carried a menu (widening the menu spacer to `168 px` and shifting `PlainTable` columns out of alignment with its header, which also lacked a trailing `w-6` spacer).

### How it was caught

Reported by the project owner with a dark-mode screenshot of the Library's Series tables with the Tour panel open, then audited across every `.mn-table` view and confirmed with real-browser bounding-box measurements in Chromium, Firefox and WebKit.

### Rule

Every custom `.mn-row` inside `.mn-table` must carry `flex` and `px-3` matching `.mn-table-head`, and the sum of fixed column widths, padding and gaps enabled at any `@container` breakpoint must leave comfortable width for the `flex-1` primary column (at least `120 px` on desktop and `90 px` on narrow mobile), with `truncate` on flex-1 header labels. Whenever a `.mn-num` cell stacks content vertically with `flex-col`, pair it with `items-end` so numbers and bars stay on the same right rail as the header and `—` placeholders. Target status cells on `Row` explicitly via `[data-trailing]` and `[data-unavailable]` (never `span:last-child`), and reserve a matching trailing `w-6` spacer in `.mn-table-head` (and `PLACE_MENU_OFFSET` on unavailable rows) whenever sibling rows render a row menu.

### Enforced by

`packages/ui/src/components/row/row.tsx`, `apps/web/src/screens/library/row-place.tsx`, `apps/web/src/screens/library/project-list.tsx`, `apps/web/src/screens/library/project-row.tsx`, `apps/web/src/screens/library/series/episode-cells.tsx`, `apps/web/src/screens/library/series/episode-row.tsx`, `apps/web/src/screens/library/series/season-section.tsx`, `packages/ui/test/row.dom.test.tsx`, `apps/web/test/series-overview.dom.test.tsx`, `apps/web/test/library.dom.test.tsx`, and `e2e/series/episode-table.e2e.ts`.

## Persist desktop-wide preferences in `local-node` rather than `localStorage` alone, and shield local workspaces from demo resets

- Date: 2026-11-28

### What happened

During the architectural audit for Clean workspace mode (ADR 0090), two non-obvious failure modes surfaced across Web and Desktop: (1) Desktop binds `local-node` to `127.0.0.1:0` (an ephemeral loopback port per launch), so any WebView `localStorage`-only preference is lost on every Desktop restart; and (2) both Web (`followDemoSeed` in `device-trust.ts`) and Desktop (`createReseed` in `packages/local-node/src/node/reseed.ts`) wiped local storage whenever a remote demo server's `seedId` changed — which would have destroyed local-only scripts written by `You` after leaving Demo mode.

### How it was caught

Caught during the pre-implementation Head of Engineering and Senior Staff Engineer architecture review of `apps/desktop/src/shell/main.ts`, `packages/local-node/src/node/reseed.ts`, and `apps/web/src/services/sync/device-trust.ts`.

### Rule

Any preference that must survive Desktop restarts belongs in `local-node`'s `records.sqlite` (with a local route behind `createLaunchGuard` and frame-0 injection in `bootScript`) alongside `localStorage` for Web/PWA. Whenever a writer dismisses Demo mode to work locally, gate both Web `followSeed` and Desktop `createReseed` / `resumeCloudPeople` so a remote demo seed change can never wipe local user scripts.

### Enforced by

`packages/local-node/src/records/open.ts`, `packages/local-node/src/http/boot-script.ts`, `packages/local-node/src/http/local-routes.ts`, `packages/local-node/src/node/reseed.ts`, `apps/web/src/services/sync/device-trust.ts`, `packages/local-node/test/clean-workspace.test.ts`, and `apps/web/test/clean-workspace.dom.test.tsx`.

## Mount required UI providers inside standalone routes, avoid negative margins under `overflow-auto`, and close SSE streams on node shutdown

- Date: 2026-11-28

### What happened

Building the bespoke `/about` desktop window and running the packaged macOS `desktop:smoke` gate uncovered three subtle cross-layer pitfalls: (1) `/about` bypassed `<AppShell>` in `RootLayout`, so `<AboutScreen />`'s `<BusyButton />` threw at runtime for a missing `<TimingProvider>` while `about-screen.dom.test.tsx` had masked the error by wrapping `<TimingProvider>` around the screen in the test harness; (2) applying `-mt-2` inside `<main className="... overflow-auto">` clipped the top 8 px of the About icon tile's rounded border; and (3) `/api/local/shell/events` `EventStream` instances had no `close()` method wired into `NodeCore.close()`, leaving open SSE streams and heartbeat timers alive during shutdown until Electrobun's shutdown timeout fired.

### How it was caught

Items (1) and (2) were caught immediately by live visual review of **Manent → About Manent** in `Manent-dev.app`, and item (3) was caught by running `bun run desktop:smoke` and inspecting surviving `Manent-canary.app` processes after `SIGINT`.

### Rule

Any standalone route rendered outside `<AppShell>` must mount the UI providers it depends on (such as `<TimingProvider>`) directly inside the screen, and its DOM tests must render the screen standalone without extra test-only provider wrappers. Never pull top content with negative margins inside an `overflow-auto` container; adjust container padding and window frame height instead. Always expose `close()` on server-side `EventStream` / `ShellChannel` instances and close every open stream and heartbeat timer inside `NodeCore.close()`.

### Enforced by

`apps/web/src/screens/about/about-screen.tsx`, `apps/web/test/about-screen.dom.test.tsx`, `apps/desktop/src/shell/about-window.ts`, `apps/desktop/test/about-window.test.ts`, `packages/local-node/src/http/sse.ts`, `packages/local-node/src/http/shell-channel.ts`, and `packages/local-node/test/shell-channel.test.ts`.

## Never scan all documents, reload CRDTs or write per-keystroke durability transactions inside sync commit hooks, and guard background search catch-up against damaged files

- Date: 2026-11-28

### What happened

Diagnosing the `D-small` benchmark failures in `rundown.w4`, `server.persistence` and `server.power-loss` uncovered five compounding server hot-path and recovery bugs: (1) `StoryLinks.ensureHome()` called `directory.documentsIn(home)` across all 4,021 project documents on startup and on every commit hook (two instances × 8,042 SQLite queries); (2) `prompter/auto-send.ts` reloaded both rundown and story CRDTs from SQLite and queued `syncRowStates` on every keystroke even when no row had ever been sent to the prompter; (3) `sharing/service.ts:committed` ran a `FULL`-durability `control.sqlite` `markActive` transaction on every keystroke, while `rundown/durations.ts` fired one separate `authorityWrite(rundownId)` per dirty story instead of coalescing per rundown; (4) `measureDoc` materialised the entire ProseMirror JSON tree and called `encodeState()` a second time on the checkpoint worker (`103.4 ms` on a 12,000-block script); and (5) an uncaught `SQLiteError: database disk image is malformed` inside `search/service.ts:stepCatchUp` crashed the server during `server.power-loss` recovery. Additionally, `bench/tiers/orchestrate.ts` caches Docker tier images by `sha256(bun.lock + commit)`, so benchmarking uncommitted edits requires removing the cached `manent-bench:<hash>` image first.

### How it was caught

By profiling `rundown.w4` and `server.persistence` directly inside a 1-core `D-small` Docker container (`--cpus=1 --memory=1g`), inspecting the `server.power-loss` failure in `docs/benchmark/runs/2026-11-27T11-06-09Z-D-small-1x.json`, and isolating SQLite `PRAGMA synchronous = FULL` tail latency on Docker-for-Mac virtual disks.

### Rule

Keep `SyncHooks.committed` O(1) on the hot path: filter directory scans by kind via `directory.documentsIn(home, kind)` (backed by `doc_directory_by_home_kind`), cache rundown link/snapshot views by `(generation, headSeq)` and check cheap database flags (`file.prompter.latest`) before loading any CRDT from storage, coalesce multi-story duration writes into one `authorityWrite` per rundown, and throttle best-effort metadata writes (`markActive`) to bounded intervals. On the checkpoint worker, reuse a tiny warm CRDT LRU, pass pre-encoded `liveBytes` into a direct Yjs XML tree walk in `measureDoc`, compress checkpoints with level-1 `deflateRawSync`, and wrap every derived background indexer step (`stepCatchUp`, `triggerCatchUp`, `refreshRoom`) in `try/catch` so a damaged cache or project file never terminates the server.

### Enforced by

`packages/storage/test/schema-golden.test.ts`, `packages/storage/test/queries.test.ts`, `packages/storage/test/checkpoints.test.ts`, `packages/crdt/test/measure.test.ts`, `packages/server-core/test/checkpointer.test.ts`, `packages/server-core/test/rundown-guards.test.ts`, `packages/server-core/test/search-caching.test.ts`, and `packages/server-core/test/sharing.test.ts`.

## Gate HTTP CloudApi calls in offline mode, flush SSE headers on stream open, and wake offline-created scripts on reconnect

- Date: 2026-11-28

### What happened

Auditing `packages/local-node` for zero-server and no-internet desktop reliability surfaced three silent offline gaps: (1) `POST /api/local/connection { mode: "offline" }` muted upstream WebSockets (`setOnline(false)`) but left HTTP `CloudApi` calls (`signIn`, `adopt`, `describe`, `demo`, `forward`) hitting the live network without a timeout; (2) `/api/local/shell/events` wrote zero bytes on connect, causing `Bun.serve` to buffer SSE response headers until `idleTimeout` closed the connection with `ECONNRESET` before the first 30 s heartbeat; and (3) a registered user who chose their person or created a script while offline (`cloudToken === null`) stayed stuck without retrying cloud sign-in or adoption once reachability returned.

### How it was caught

Caught by auditing every HTTP/WS code path in `packages/local-node/src/` and exercising a live `serveWithBun` local-node against both a dead loopback port and a toggled cloud server in `packages/local-node/test/offline-resilience.test.ts`.

### Rule

Wrap every `CloudApi` consumer in `createCloudStatus` so `"offline"` mode immediately refuses HTTP cloud calls with `ConnectError("unreachable")` and every remote HTTP fetch uses a bounded `AbortController` timeout (`fetchWithTimeout`). Flush an initial `cloud_state` SSE event immediately in `createShellChannel`'s `onOpen` hook so Bun commits response headers right away, and run `recover()` whenever cloud reachability returns so offline-chosen users re-authenticate, upstream sync wakes up, and offline-created documents hand off automatically.

### Enforced by

`packages/local-node/src/node/cloud-status.ts`, `packages/local-node/src/http/shell-channel.ts`, `packages/local-node/src/upstream/cloud-requests.ts`, `packages/local-node/src/node/core.ts`, and `packages/local-node/test/offline-resilience.test.ts`.

## Keep Book front matter additive on `titlePage`, gate blank-page keys and theme CSS, and settle DOM selections in Firefox/WebKit E2E

- Date: 2026-11-28

### What happened

During Book Phase 3 (cover/front/back matter, Engine 3 recto chapters, Markdown, Book checks and multi-part compile), four subtle cross-layer issues surfaced: (1) appending `:${side}` unconditionally to every `BreakSpec` key broke `pagination-decorations.test.ts` on standard non-blank breaks, whereas only blank verso breaks (`side === -2`) need a `:blank` key suffix; (2) adding `rgb(...)` shadow/border values inside `packages/editor/src/front-pages/front-css.ts` violated `tools/test/colours.test.ts` (`colour-outside-theme`); (3) adding `"On chapter opening pages too"` unconditionally to `HeaderFooterRow` leaked a manuscript-only control into Screenplay `Script settings` (`document-panels.dom.test.tsx`); and (4) running `e2e/interface/book-format-bar.e2e.ts` sequentially across `chromium`, `firefox`, `webkit` and `tour` against one shared live demo server revealed that Firefox/WebKit need two animation frames after programmatic `Selection` updates for ProseMirror's DOM observer to publish updated toolbar facts, and shared-document E2E tests must guard toggle state rather than assuming untouched initial defaults.

### How it was caught

Items (1)–(3) were caught by `bun run verify` (`pagination-decorations.test.ts`, `colours.test.ts`, `document-panels.dom.test.tsx`), and item (4) was caught by running `book-format-bar.e2e.ts` and `write-book-publishing.e2e.ts` sequentially across `--project=chromium --project=firefox --project=webkit --project=tour`.

### Rule

Keep new book-specific document metadata additive on existing CRDT maps (`TITLE_PAGE_MAP` via `bookMatter(doc)`) whenever a schema bump is unnecessary, suffix `BreakSpec` keys only for new special cases (`side === -2` → `:blank`), use strictly theme CSS custom properties (`var(--elev-page)`, `var(--page-edge)`) in editor stylesheets, gate manuscript-only setting rows on `store.get("script.format") === "manuscript"`, and in multi-browser Playwright specs wait two animation frames after programmatic DOM selection changes while making toggle/annotation assertions idempotent across shared demo runs.

### Enforced by

`packages/crdt/test/book-matter.test.ts`, `packages/editor/test/pagination-decorations.test.ts`, `tools/test/colours.test.ts`, `apps/web/test/document-panels.dom.test.tsx`, `e2e/interface/book-format-bar.e2e.ts`, and `e2e/tour/write-book-publishing.e2e.ts`.

## Lock the app viewport to `100%` and make every scroll container `relative` with `overscroll-contain` so `.sr-only` labels never scroll the shell

- Date: 2026-11-28

### What happened

On tall settings screens such as Project settings (`Format and style`) and Preferences, fast trackpad or wheel scrolling scrolled the entire app shell upward off the top of the viewport, lifting the bottom status bar (`Commands ⌘K`) into the middle of the screen over an empty dark area. Two factors combined: (1) `SettingRow` and `TitlePageRow` render `position: absolute` `.sr-only` elements inside scrollable containers (`SettingsShell`'s `<main>`, `ScreenArea`) whose ancestors all had `position: static`, so those elements took the initial containing block (`<html>`) as their containing block and inflated `document.documentElement.scrollHeight` past `2,000 px` even though `AppShell` was `h-dvh`; and (2) `AppShell` only clipped horizontally (`overflow-x-clip`), `html` and `body` had `overflow: visible` and `overscroll-behavior: auto`, and inner scroll regions lacked `overscroll-contain`, so fast scroll momentum chained out of `<main>` straight into `window.scrollY` and macOS elastic overscroll.

### How it was caught

By live user report with a screenshot of Project settings (`section=format_style`), reproduced directly in Chromium where `document.documentElement.scrollHeight` measured `2,052 px` against an `800 px` viewport and a fast wheel gesture moved `window.scrollY` to `1,252 px` and pushed `[data-region="status_bar"]` to `top: -480 px`.

### Rule

Keep `html`, `body` and `#root` locked to the viewport (`height: 100%; width: 100%; overflow: hidden; overscroll-behavior: none`) in `packages/ui/src/theme.css`, restoring `height: auto; width: auto; overflow: visible` inside `@media print`. Keep `AppShell` and `RootLayout`'s non-shell frame at `relative h-dvh w-full overflow-hidden overscroll-none`, and give every scrollable pane (`ScreenArea`, `ShellPage`, `SettingsShell`, `PanelTabs`, `VirtualRows`, `EditableGrid`, `SendLayout`, `History`, `ReaderPage`) and every component hosting `.sr-only` controls (`SettingRow`) explicit `relative` positioning and `overscroll-contain` so absolutely positioned screen-reader labels stay inside their scroll container and wheel momentum never scrolls the outer shell.

### Enforced by

`packages/ui/src/theme.css`, `apps/web/src/shell/app-shell.tsx`, `apps/web/src/root-layout.tsx`, `apps/web/src/settings-shell/settings-shell.tsx`, `packages/ui/src/settings-react/setting-row.tsx`, `docs/development/design-system.md`, `apps/web/test/shell-narrow.test.ts`, `apps/web/test/settings-unify.dom.test.tsx`, and `e2e/interface/preferences.e2e.ts`.

## Keep editor-only helpers off the command-context entry path, send canonical user homes on desktop adopt, and guard Windows tar/hotkeys in CI

- Date: 2026-11-28

### What happened

Three subtle cross-layer regressions surfaced during integration and cross-platform CI auditing: (1) adding `driverCommandContext` to `apps/web/src/services/command-context.ts` imported `room/pitch.ts`, which statically imported `remoteCursorsOf` from `editor-host/margin-people.ts` (`@manent/editor`), pulling ProseMirror and the entire editor bundle into the entry, document and palette chunks; (2) `packages/local-node/src/node/core.ts` wrote `home: "user:<id>"` instead of canonical `"user"` when snapshotting private indexes and listed scripts ahead of index documents during handoff, deadlocking `POST /api/docs/adopt` during first-run desktop sign-in (`desktop-first-script`); and (3) on Windows and Linux CI, MSYS GNU `tar` parsed `D:\...` absolute archive paths as remote hosts (`D:`), `bash -eo pipefail` exited on non-ELF `ldd` checks, and E2E tests called `pressKeyOf(..., "view.leftPanel" | "view.sidePanel")` for commands that intentionally carry no default shortcut on Linux or Windows.

### How it was caught

Item (1) was caught immediately by `apps/web/test/build.test.ts` on the combined merge; item (2) was caught by running `e2e/tour/desktop-first-script.e2e.ts` against `--project=tour-desktop`; and item (3) was caught by inspecting GitHub Actions logs across `windows-2025` and `ubuntu-24.04` runners.

### Rule

Never import a module that value-imports `@manent/editor` (such as `editor-host/margin-people.ts`) from `services/` or `room/` modules reached by the entry chunk: expose lazy runtime readers on the zero-editor-import `LiveEditor` interface (`editor-host/live-editor.ts`) and populate them inside `connect-editor.ts`. In `packages/local-node`, always send canonical `home: "user"` for private snapshots and order index documents ahead of regular documents during first-sync handoff. For cross-platform CI, run `tar` from the archive's parent directory with relative filenames on Windows, guard optional `ldd` probes with `|| true`, and drive panels in cross-platform E2E tests via palette/UI controls rather than macOS-only default shortcuts.

### Enforced by

`apps/web/src/editor-host/live-editor.ts`, `apps/web/src/editor-host/connect-editor.ts`, `apps/web/test/build.test.ts`, `packages/local-node/test/core.test.ts`, `e2e/tour/desktop-first-script.e2e.ts`, `tools/test/desktop-devkit.test.ts`, `.github/workflows/desktop.yml`, and `e2e/support/interface.ts`.

## Keep proportional book fonts, non-inclusive inline marks and format-scoped engines isolated from v1/v2 invariants

- Date: 2026-11-28

### What happened

During Book Phase 2 (Schema v5 craft elements, pure-TS EPUB 3, DOCX round-trip and opt-in Layout Engine 3), four cross-layer subtleties surfaced: (1) `fontkit@2.0.4` threw a `RangeError` inside `_getCBox` on empty-contour whitespace codepoints (`U+2002`, `U+2009`, `U+200B`) when generating build-time FUnit advance tables from `@fontsource/source-serif-4`; (2) because the inline `footnote` mark is `inclusive: false` (so typing after a footnoted word does not extend the note), reading only `$from.marks()` missed a footnote when the caret sat immediately at its right edge; (3) upgrading `LayoutEngineRow` to offer `ENGINE_VERSIONS.at(-1)` (`3`) globally would have changed the screenplay `write-layout-engine` Tour scenario (which expects Engine 2 on screenplays); and (4) `section-height.ts`, `drift.ts`, `graphic-height.ts` and `sheet-sync.ts` assumed fixed `LINE_PX = 16` / `UNIT_PX = 8`, which would mis-measure Engine 3's `20 px` (`15 pt`) book leading.

### How it was caught

Item (1) surfaced when running `bun tools/unicode/generate-tables.ts`; item (2) was caught by unit tests in `packages/editor/test/book-authoring.test.ts`; item (3) was caught by auditing `packages/demo/src/tour/scenarios/write/write-layout-engine.ts` before changing `LayoutEngineRow`; and item (4) was caught during the Engine 3 editor-geometry audit across `packages/editor/src/pagination/`.

### Rule

When generating font metric tables with `fontkit`, guard each glyph lookup (`glyphForCodePoint(cp).advanceWidth`) in a `try/catch` so empty-contour glyphs are skipped cleanly and never break runtime PDFKit embedding. For any `inclusive: false` inline mark whose popover edits the mark at a collapsed caret, check `$from.nodeBefore.marks` when `$from.marks()` lacks the mark (and never set `inclusive: true`). Scope format-specific layout engines through `latestEngineForFormat(format)` rather than `ENGINE_VERSIONS.at(-1)`, and read dynamic line/unit screen metrics through `linePxOf(profile)` / `unitPxOf(profile)` across `section-height.ts`, `drift.ts`, `graphic-height.ts` and `sheet-sync.ts`.

### Enforced by

`tools/unicode/generate-tables.ts`, `packages/pagination/src/engines/registry.ts`, `packages/pagination/test/v3-book-publishing.test.ts`, `packages/editor/test/book-authoring.test.ts`, `packages/formats/test/pdf.test.ts`, and `e2e/interface/book-format-bar.e2e.ts`.

## Never clobber `dom.className` in a ProseMirror NodeView, guard Base UI floating controls against stealing focus, and keep writing-mode pills at full AA contrast

- Date: 2026-11-28

### What happened

During the floating Book Format Bar rollout on _The Salt Almanac_, four distinct defects surfaced in live browser verification: (1) `blockNodeView`'s `syncPlainBlockAttrs` assigned `dom.className = "el el-..."` on every block update, permanently wiping ProseMirror's outer `Decoration.node` classes (`.pg-first`, `.dual-l`, `.dual-r`, `.lb-forced`, `.el-hidden`) because `patchAttributes` skips re-applying classes whose decoration value did not change — collapsing Chapter `dropLines: 18` top padding by `272 px` and sending following prose across `.mn-sheet` gaps; (2) Base UI `PopoverContent` renders `role="dialog"` (causing `focusKind() === "dialog"` and silently short-circuiting `commands.run(...)` to `"passed"`), while `DropdownMenu` and `Popover` popups stole focus from `.ProseMirror` on pointer clicks so the caret and highlighted selection disappeared; (3) an uncaptioned inline `graphic` block still rendered ProseMirror's `<br class="ProseMirror-trailingBreak">` inside `.mn-graphic-caption`, adding `+1 line` (`16 px`) of DOM height relative to `measure.ts`; and (4) `.mn-book-pill[data-writing="true"]` dimmed the floating pill to `opacity: 0.38`, failing WCAG 2.2 AA `color-contrast` (`3.16:1`) in Chromium axe scans.

### How it was caught

Items (1) and (2) were caught by live visual testing of the Book Format Bar on _The Salt Almanac_ (highlighting a phrase in Chapter 2 and clicking toolbar styles) and an audit of `node-view.ts`, `prosemirror-view`, Base UI `MenuPopup`/`PopoverPopup`, and `menu-focus.ts`; item (3) was caught by comparing DOM heights of uncaptioned graphics against `measure.ts`; item (4) was caught directly by `@axe-core/playwright` in `e2e/interface/book-format-bar.e2e.ts`.

### Rule

In any ProseMirror `NodeView`, mutate only the element's own classes with `classList.add`/`classList.remove` (never assign `dom.className = ...`) so outer decoration classes survive updates, collapse trailing-break-only empty captions (`.mn-graphic-caption:has(> br.ProseMirror-trailingBreak:only-child)`) to zero line-height, and keep every schema-rendered block attribute (`data-first-line`) synced in the NodeView whenever it overrides `toDOM`. On editor-adjacent floating toolbars, popovers and dropdown menus, prevent focus loss on pointer `mousedown` (except on text inputs) via `keepEditorFocus`, pass `initialFocus={false}` (on popovers) and `finalFocus={false}`, restore focus to `.ProseMirror` (`dom.focusPage()`) on non-outside close, and dispatch editor actions directly from popover controls instead of routing through keyboard-guarded `commands.run(...)`. For `[data-writing="true"]` floating chrome, settle onto `--bg-chrome` with `box-shadow: none` (never fractional `opacity`, and never transitioning `box-shadow`) so WCAG 2.2 AA text contrast and Manent's motion rule hold in every state.

### Enforced by

`packages/editor/src/graphics/node-view.ts`, `packages/ui/src/theme.css`, `apps/web/src/screens/document/book-toolbar/keep-editor-focus.ts`, `packages/editor/test/graphics-editor.dom.test.ts`, `apps/web/test/book-toolbar.dom.test.tsx`, `tools/test/ui-rules.test.ts`, and `e2e/interface/book-format-bar.e2e.ts`.

## Seed aged multi-session benchmarks directly into storage, cache aged corpora and exclude Base UI focus guards in WebKit axe scans

- Date: 2026-11-27

### What happened

Two cross-tier and cross-browser harness bugs surfaced while triaging failing benchmark runs and running three-browser Playwright verification: (1) `bench/client/locked/locked-120.bench.ts` created a script with `bot.client.create` and pushed an aged 400-session state (`401` distinct Yjs client IDs) over a single WebSocket `SUBSCRIBE`, which exceeded `DEFAULT_LIMITS.clientIdsPerSubscribe` (`256`) in `packages/server-core/src/sync/subscribe.ts` and hung until the 180 s sync timeout across `D-modest`, `D-typical` and `host`, while `bench/server/rebuild-stall.bench.ts` rebuilt an uncached 2,000-page / 60,000-edit aged corpus on every process; and (2) `e2e/interface/demo-stage.e2e.ts` ran `@axe-core/playwright` over an open Base UI `<Popover>` without excluding `[data-base-ui-focus-guard]`, which passed in Chromium and Firefox but failed in WebKit on Base UI's invisible Safari focus-guard `<span role="button">` sentinel.

### How it was caught

Item (1) was caught by inspecting the `could not finish` entries in `docs/benchmark/report.md`, reproducing the hang in `--tier host --quick --filter locked-120`, and matching the aged document's 401 client IDs against `clientIdsPerSubscribe`; item (2) was caught immediately by running `e2e/interface/demo-stage.e2e.ts` against `--project=firefox --project=webkit`.

### Rule

Never push an aged CRDT document with more than `DEFAULT_LIMITS.clientIdsPerSubscribe` (`256`) client IDs through a single client WebSocket `SUBSCRIBE` in a benchmark or test harness: create the document via `POST /api/docs` and append the aged state into SQLite storage during `whileStopped` (mirroring `shareScript` in `bench/server/support.ts`), and wrap expensive `ageScript(...)` builds in `cached(...)` from `bench/corpus/cache.ts`. In every Playwright `@axe-core/playwright` audit that opens a Base UI `<Popover>` or `<Dialog>`, chain `.exclude("[data-base-ui-focus-guard]")` and verify on WebKit as well as Chromium and Firefox.

### Enforced by

`bench/client/locked/locked-120.bench.ts`, `bench/server/rebuild-stall.bench.ts`, `bench/test/aged-cache.test.ts`, `e2e/interface/demo-stage.e2e.ts`, and `packages/server-core/src/sync/subscribe.ts`.

## Keep `<dl>` groups single-depth, avoid dimming chrome below AA contrast, emit `aria-pressed` on button rows and keep raw benchmark runs unformatted

- Date: 2026-11-27

### What happened

Four distinct accessibility and release-hygiene defects surfaced during the authoring/production polish, cross-browser WCAG 2.2 AA audit and benchmark publication pass: (1) `NumbersCast` wrapped `<dt>` and `<dd>` inside two nested `<div>` elements under `<dl>`, triggering serious `dlitem` (WCAG 1.3.1) violations; (2) `.mn-bar[data-writing="true"]` dimmed the Demo Stage bar to `opacity: 0.54` while writing, dropping `var(--fg-muted)` labels and controls to `2.4:1`–`3.37:1` contrast (WCAG 1.4.3); (3) `<Row selected onActivate={...}>` emitted `aria-selected="true"` on `role="button"` (disallowed by ARIA 1.2) and `PagesTab` mounted `<RenumberField>` inside `<Row onActivate>` (nesting an `<input>` inside `role="button"`); and (4) publishing raw unedited benchmark JSON files under `docs/benchmark/runs/` would fail `bun run format:check` unless excluded in `.prettierignore`, while relative `runs/*.json` links inside `/benchmark-report.html` 404ed until `apps/web/build.ts` copied them beside the HTML report.

### How it was caught

Items (1) and (2) were caught directly by running `@axe-core/playwright` (`wcag2a`, `wcag2aa`, `wcag21aa`, `wcag22aa`) in `e2e/interface/surfaces-a11y.e2e.ts` across Light and Dark schemes; item (3) was caught during the Production Revisions Staff Adviser audit; and item (4) was caught during the Benchmark & Report pipeline audit before running `bun run bench publish`.

### Rule

Keep `<dl>` children strictly `<dt>`/`<dd>` or a single `<div>` grouping `<dt>`/`<dd>` (use CSS grid on the single wrapper `<div>` rather than nested flex wrappers). Never dim entire toolbars with fractional `opacity` while visible text sits inside them — quiet the chrome with a subtle border token instead so WCAG 1.4.3 contrast holds in every state. On `<Row>`, emit `aria-pressed="true"` + `data-selected="true"` (not `aria-selected="true"`) whenever `effectiveRole === "button"`, and pass `onActivate={undefined}` whenever an inline editing `<Input>` renders inside a row. Keep `docs/benchmark/runs/` in `.prettierignore` so published raw JSON remains unedited, and copy `docs/benchmark/runs/*.json` into `outDir/runs/` during `buildWeb()`.

### Enforced by

`apps/web/src/screens/document/numbers-cast.tsx`, `packages/ui/src/theme.css`, `packages/ui/src/components/row/row.tsx`, `apps/web/src/production/pages-tab.tsx`, `apps/web/test/production-sync-maturity.dom.test.tsx`, `e2e/interface/surfaces-a11y.e2e.ts`, `.prettierignore`, and `apps/web/build.ts`.

## Accept null docKind on local scripts, avoid opacity over fg-muted, exclude page totals from place search and isolate E2E builds

- Date: 2026-11-27

### What happened

During Smart Command Palette Phases 2 and 3, four subtle classes of defect surfaced in live cross-browser Playwright and `@axe-core/playwright` runs: (1) `doc.linesPerPage` checked `ctx.docKind === "script"`, hiding the command on local or unindexed scripts (such as a fresh `You` script) where `ctx.docKind` is `null`; (2) `.mn-palette-kbd` applied `opacity: 0.78` on top of `var(--fg-muted)`, which pulled light-mode contrast down to `4.11:1` (below WCAG 1.4.3's `4.5:1` floor); (3) `createPlaceSource` matched queries against each page's full display string (`"Page N of M"`), so typing `"page 12"` in a 12-page script matched every page from Page 1 to Page 12 via `"of 12"`, while `"scene 4"` missed `"Sc. 4 · …"`; and (4) running Playwright against the shared `apps/web/dist` directory allowed concurrent non-test builds to overwrite the test-flavour sync hooks, while calling `emulateMedia({ colorScheme: "light" })` without reloading caused `transition-colors` to report mid-blend grey text during immediate axe contrast scans.

### How it was caught

Item (1) was caught by Chromium/Firefox live E2E (`e2e/interface/smart-palette.e2e.ts`); item (2) and the mid-transition contrast reading were caught by light-mode `@axe-core/playwright` WCAG 2.2 AA scans across Chromium, Firefox and WebKit; item (3) was caught during Phase 3 query auditing and locked in `apps/web/test/palette-phase3.test.ts`; and item (4) surfaced when a parallel session built `apps/web/dist` during a three-browser Playwright run.

### Rule

For script-only commands that should work on local/unindexed scripts too, guard visibility with `ctx.docKind === null || ctx.docKind === "script"` (or `ctx.docKind !== "rundown"`), never `ctx.docKind === "script"` alone. Never stack fractional `opacity` on top of `var(--fg-muted)` text — keep full opacity and shift from `color: var(--fg-muted)` to `color: var(--fg)` on hover/highlight so WCAG 1.4.3 contrast holds in every Light and Dark theme. Match page place rows against `["page <label>", "p <label>", "<label>"]` (excluding `"of <total>"`) and scene rows against `[label, "scene <n>", "sc <n>"]` with word-boundary prefix priority in `rankRows`. When running targeted Playwright tests alongside other builds, isolate `MANENT_WEB_DIR` and `MANENT_E2E_PORT`, and set `emulateMedia` before `page.reload()` prior to full-page axe contrast audits.

### Enforced by

`packages/commands/src/definitions/document.ts`, `packages/ui/src/theme.css`, `packages/ui/src/palette/palette-rank.ts`, `apps/web/src/shell/palette-places.ts`, `apps/web/test/palette-phase3.test.ts`, `packages/ui/test/palette.dom.test.tsx`, `e2e/interface/smart-palette.e2e.ts` and `docs/development/testing.md`.

## Place pure format walkers in `@manent/schema` and keep contextual Play chrome aligned across playable formats

- Date: 2026-11-27

### What happened

Game Script (`script.format = "game"`) is the default format for a new Game project and colours `*`/`**` choices, `-` gathers, `#set` flags and `{condition}` gates on the page, yet `ink.play` and `InkPlayButton` were gated strictly to `format === "ink"`, leaving Game Script writers with no Play button beside **History**. While unifying playback across `game` and `ink`, two build and design-system constraints mattered immediately: (1) `apps/web/test/build.test.ts` marks `packages/formats/` as an on-demand heavy boundary (because it bundles `pdfkit`, `inkjs` and `pdfjs-dist`), so statically importing a Game Script walker from `@manent/formats` in the document screen's Beside registry would bloat eager chunks; and (2) combining the Game Script parser, evaluator and walker (or the Beside player and its toolbar/rows) into single files exceeded `tools/test/size.test.ts`'s 400-line ceiling.

### How it was caught

The missing Play button was caught by live user review on _Twelve on Foot — Chapter 1: Fog Bell_; the `packages/formats/` chunk boundary was caught by inspecting `apps/web/test/build.test.ts` before wiring; and the 400-line ceiling was caught immediately by `tools/test/size.test.ts`.

### Rule

When two formats share syntax that signals the same writer action (such as branching choices on `game` and `ink`), unify the contextual title-bar button, command IDs and Command Palette recommendations across both formats rather than stranding one behind a format check—while dispatching to each format's own appropriate engine. Keep pure, zero-dependency document walkers in `@manent/schema` (alongside `classifyLine` and `prompterBlocks`) so `apps/web` never statically imports `@manent/formats` or `@manent/editor` into eager screen chunks, and split parser, evaluator, toolbar and row modules cleanly below 400 lines.

### Enforced by

`packages/schema/test/game-playthrough.test.ts`, `packages/commands/test/recommend.test.ts`, `apps/web/test/game-player.dom.test.tsx`, `apps/web/test/title-bar-contextual.dom.test.tsx`, `apps/web/test/build.test.ts`, `tools/test/size.test.ts`, and `tools/check-boundaries.ts`.

## Append new foreground seed steps at the tail, initialise project indexes before asset uploads, and keep Tour targets isolated

- Date: 2026-11-27

### What happened

While expanding Writers' room and Lanternfield Studios to cover all eight project kinds, all eight formats, inline graphics, reusable Show/News templates and recoverable Trash, four seed-architecture constraints surfaced: (1) `buildSeed` shares one `DEMO_SEED` RNG stream across every foreground step, so inserting a new step before existing steps shifts generated block IDs and page fits downstream; (2) `PUT /api/projects/:projectId/assets/:assetId` checks roles on `indexDocId("project", projectId)` and returns `403 forbidden` if the project index document has not been created yet, while `@manent/demo` runs in the browser boundary and cannot import `node:crypto` or `node:zlib` to create PNG binaries; (3) pre-seeding inline graphics on `medium/lannick-one-news/stories/01`, a rundown default skeleton on `medium/the-late-desk`, extra documents inside `medium/the-lamp-room`, or filing `The Lamp Room` into a folder would collide with `write-inline-graphics`, `rundown-show-template`, `duplicate-and-archive` and `write-library-organise` E2E assertions; and (4) combining five showcase builders and content banks into single files tripped `tools/test/size.test.ts`'s 400-line ceiling.

### How it was caught

The shared RNG stream, project-index asset precondition and Tour target collisions were caught by design review against `packages/demo/src/seed/seed.ts`, `packages/server-core/src/assets/service.ts` and the Tour E2E specs before wiring; the 400-line limit was caught immediately by `tools/test/size.test.ts`, and every end-to-end invariant was verified by `apps/server/test/writers-room-showcase-seed.test.ts` plus live Chromium Playwright Tour runs.

### Rule

Place any new foreground seed steps at the tail of `SEED_STEPS` (immediately before `WORKSPACE_ORGANISATION`) so existing steps keep their exact `DEMO_SEED` RNG stream. Keep seeded binary image generators pure JavaScript inside `@manent/demo` (`packages/demo/src/seed/png.ts`), route uploads through `SeedDriver.uploadAsset` (`apps/server/src/seed/assets.ts`), and ensure `indexDocId("project", projectId)` exists before issuing `PUT /api/projects/:projectId/assets/:assetId`. Never mutate Tour fixture targets (`stories/01` graphics, `the-late-desk` `project.rundownSkeleton`, `the-lamp-room` single-doc root placement), and split seed content/step modules cleanly below 400 lines.

### Enforced by

`packages/demo/test/writers-room-showcase.test.ts`, `apps/server/test/writers-room-showcase-seed.test.ts`, `tools/test/size.test.ts`, `tools/test/check-boundaries.test.ts`, `e2e/interface/library.e2e.ts`, `e2e/tour/write-library-organise.e2e.ts`, `e2e/tour/write-inline-graphics.e2e.ts`, and `e2e/tour/rundown-show-template.e2e.ts`.

## Keep To review quote attribution outside `<p>` and preserve DOM test contracts during inspector polish

- Date: 2026-11-27

### What happened

During the three-track Rundown, Comments/Share and Editor Inspector maturity wave, two subtle test and accessibility contracts surfaced: (1) adding an attribution label `<span>` inside `To review`'s quoted `<p>` elements and turning the row header into a clickable `<Row onActivate>` broke `apps/web/test/to-review.dom.test.tsx`, which asserts exact `p.textContent` values and expects focus on the first action button (`Keep as merged`) inside `[data-review-block]`; and (2) `PrompterControlBar`'s `Play`/`Pause` button is asserted to carry `aria-pressed` in `apps/web/test/prompter-remote-scroll.dom.test.tsx`, while `Library` rundowns had a `<button>` nested inside a clickable `<Row>`, tripping WCAG 4.1.2 `nested-interactive`.

### How it was caught

By running the targeted `apps/web/test/` DOM regression suites immediately after each track (`to-review.dom.test.tsx`, `prompter-remote-scroll.dom.test.tsx`, `share-dialog.dom.test.tsx`) and auditing row disclosures against `Row`'s `leadingControl` slot.

### Rule

Place attribution labels on `To review` and suggestion wordings as sibling `<span>` elements above each quoted `<p>` (keeping `<p>` text pure) and keep the row header non-focusable so `focusPending()` lands on the primary decision button. Always place disclosure chevrons on clickable `<Row>` items in `Row`'s `leadingControl` sibling slot (never inside `children`), and grep existing DOM test assertions before altering ARIA attributes on transport buttons or dialog labels.

### Enforced by

`apps/web/test/to-review.dom.test.tsx`, `apps/web/test/prompter-remote-scroll.dom.test.tsx`, `apps/web/test/rundown-a11y.dom.test.tsx`, `apps/web/test/comments-tab.dom.test.tsx`, and `apps/web/test/inspector-writing-tools.dom.test.tsx`.

## Narrow shellState subscriptions off the caret path and guard opaque URL origins in companion launchers

- Date: 2026-11-27

### What happened

Three subtle runtime and test defects surfaced while building Concept A's Smart Demo Stage: (1) subscribing `DemoBarControls` directly to raw `shellState` (whose `spaceBeforeSet` flips as the caret moves across blocks) and `WritersControl` directly to `useEditorFact("blockId")` re-rendered demo toolbar components on caret movement; (2) `companionUrlFor` passed `window.location.origin || "http://manent.invalid"` to `new URL(...)`, which threw on opaque `about:blank` origins where `location.origin` is the truthy string `"null"`; and (3) picking the first non-current person from `DEMO_PEOPLE` paired Dana with Sam on Lanternfield Studios (`heavy`), where only Dana and Priya are members, and `TourFloatingBar` broke standalone unit mounts when it called `useServices()` unconditionally.

### How it was caught

By the Principal Architecture audit before implementation and by DOM unit tests in `apps/web/test/demo-stage.dom.test.tsx` and `apps/web/test/tour-redesign.dom.test.tsx`.

### Rule

Never subscribe persistent shell chrome to full `shellState` or `useEditorFact("blockId")` when it only needs route, document or panel identity—use `useNarrowedShellState()` and read caret facts lazily from `FactsContext` inside click handlers. When constructing relative URLs from `window.location.origin`, reject `"null"` as well as empty strings (`origin && origin !== "null"`). Resolve demo companions against the active workspace's `memberUserIds`, and keep `TourFloatingBar` free of `ServicesProvider` hooks so standalone mounts remain pure.

### Enforced by

`apps/web/src/demo/demo-context.ts`, `apps/web/src/demo/demo-stage-hooks.ts`, `apps/web/src/demo/writers-control.tsx`, `apps/web/test/demo-stage.dom.test.tsx`, and `apps/web/test/tour-redesign.dom.test.tsx`.

## Gate initial selectionEmpty facts on blockId and rank runnable palette rows ahead of unavailable sections

- Date: 2026-11-27

### What happened

Two subtle context and ranking bugs surfaced when exercising the Smart Command Palette against a live browser session: (1) `INITIAL_FACTS` in `apps/web/src/state/facts.store.ts` initialises `selectionEmpty` to `false` before the editor publishes its first selection fact, so reading `!facts.get("selectionEmpty")` on a newly opened script treated the empty page as having a text selection and recommended `Comment`, `Note` and `Dual dialogue` instead of script-body actions; and (2) `rankRows` in `packages/ui/src/palette/palette-rank.ts` sorted strictly by section kind (`command` before `setting`) ahead of `row.enabled`, allowing an unavailable command (`Numbers — works on a script`, matching `"scene numbers"` only via keywords) to sit at index 0 ahead of enabled exact-prefix setting rows (`Scene numbers: None`).

### How it was caught

Both defects were caught immediately by live Chromium Playwright execution and screenshot inspection of `e2e/interface/smart-palette.e2e.ts` on a fresh script.

### Rule

Never treat `facts.get("selectionEmpty") === false` alone as an active text selection before `facts.get("blockId") !== null` (pair it with `blockId !== null`, `selectedText.length > 0`, or `material?.selection === true`). In `rankRows`, order runnable rows before unavailable rows (`disabled` before `section`) so a disabled command never outranks an actionable setting, place or script match.

### Enforced by

`apps/web/src/shell/palette-context.ts`, `packages/ui/src/palette/palette-rank.ts`, `packages/ui/test/palette.test.ts` and `e2e/interface/smart-palette.e2e.ts`.

## Avoid nested interactive controls inside table rows and keep status announcements outside aria-busy

- Date: 2026-11-27

### What happened

Auditing the Series Overview, Prompter and External Reader surfaces uncovered three recurring accessibility and lifecycle defects: (1) Series episode rows rendered `<button>`, `<Select>` and `<Input>` editors inside a clickable `<button>` row container, tripping WCAG 4.1.2 `nested-interactive` and swallowing inline cell edits; (2) loading states in Prompter and External Reader placed their `"Opening…"` `<p>` inside an `aria-busy="true"` container, which suppresses screen-reader announcements while busy; and (3) `ReaderScreen` started browser Read aloud via `startReaderReadAloud` without subscribing its `StateBar` to `readAloud` state or stopping speech on unmount, leaving no visible `"Reading aloud · Stop"` control and leaking speech across navigation.

### How it was caught

By the four-track Staff Adviser audit across Series Overview, Send, Present/Prompter/Reader and Board prior to implementing the maturity wave.

### Rule

Never nest interactive buttons, menus or inputs inside a clickable row button: make the row container a non-interactive layout element (`.mn-row`) whose title link/button and sibling cell controls sit side by side with a sibling `RowMenu`. Keep `<p role="status">` loading announcements as siblings outside `aria-busy="true"` skeleton wrappers so assistive technology announces loading immediately. Whenever a standalone screen invokes global browser speech (`readAloud`), bind its status bar to a dedicated reactive hook (`useReaderReadAloudFacts`) that stops speech on unmount.

### Enforced by

`apps/web/test/series-overview.dom.test.tsx`, `apps/web/test/present-maturity.dom.test.tsx`, `apps/web/src/read-aloud/state-facts.ts`, and `e2e/interface/ux-maturity.e2e.ts`.

## Sync page-sheet underlays to rendered page breaks whenever inline diff widgets add height

- Date: 2026-11-27

### What happened

In Version history (`On the page` and both panes of `Side by side`), `changesPlugin` injects inline `<del class="mn-removed">` widgets and block-level `del[data-changes="removed"]` widgets into `.mn-page-view` without changing `@manent/pagination`'s page table. Because `.mn-sheet` underlays and `.mn-zoom` height stayed on fixed `index × (pageHeight + PAGE_GAP_PX)` geometry, cumulative extra height from earlier removed scenes and wrapped deletions shifted every subsequent page break downward by up to `1,152 px` on _203 Undertow_, pushing text across sheet gaps and onto page-number headers (`11.`) while overflowing the final page past `.mn-zoom`. At the same time, removed block widgets lacked block screenplay classes (collapsing consecutive removed elements onto one inline run), trailing removed blocks used `side >= 1` (sorting after `pb-last`), and `mountHistoryWorkingView` omitted `changeMarksPlugin()`, leaving `Asterisks only` without margin asterisks.

### How it was caught

By visual inspection of _203 Undertow_ on `/s/$docId/history` comparing `Working` against `Network draft`, followed by live Chromium DOM geometry measurements across all five History view modes.

### Rule

Whenever `changesPlugin` renders inline changes (`display: "page"`), keep `.mn-sheet` underlays and `.mn-zoom` height synchronised with rendered `.pb-head` / `.pb-foot` boundaries via `sheetBoxSyncPlugin` and `PageScaffold.setPageBoxes`, absorbing excess height into each page's `.pb-fill` via `--fill-trim` before expanding that sheet and anchoring footers from the sheet's bottom edge. Style removed block widgets with their screenplay element classes (`mn-removed el el-<type>`), place trailing removed blocks strictly before `pb-last` (`side < 1`), and pair `changesPlugin()` with `changeMarksPlugin()` on read-only History views so `Asterisks only` draws right-margin asterisks.

### Enforced by

`packages/editor/test/sheet-sync.dom.test.ts`, `packages/editor/test/page-scaffold.test.ts`, `packages/editor/test/changes-plugin.test.ts`, `packages/editor/test/page-styles.test.ts`, and `apps/web/test/history-version-view.dom.test.ts`.

## Guard Bun CSS logical-edge merges and hover-revealed action overlays on compact cards

- Date: 2026-11-27

### What happened

During the Series Board redesign and `Fit`-default horizontal scroll pass, two subtle CSS interaction defects surfaced: (1) Bun's CSS bundler merged `[dir="rtl"] .mn-board-fade-start` and `.mn-board-fade-end` because both shared an identical `linear-gradient(to right, …)` declaration, dropping `inset-inline-end: 0` from `.mn-board-fade-end` so the right-edge fade veil rendered on top of the left `STORYLINES` corner; and (2) adding a 3-button hover overlay (`~86 px` wide) in the top-end corner of a `~166 px` card overlapped the card's center click target, while setting `pointer-events: none` at rest blocked direct clicks on the `RowMenu` trigger once focus moved elsewhere (as in the `write-board` Tour scenario).

### How it was caught

The dropped `inset-inline-end: 0` veil was caught by visual inspection of live Playwright screenshots and confirmed via `grep` on `apps/web/dist/*.css`; the hover overlay center interception and `pointer-events: none` block were caught immediately by `e2e/tour/write-board.e2e.ts`.

### Rule

Keep absolutely positioned start/end edge veils and pan buttons on explicit `left`/`right` declarations paired with `[dir="rtl"]` overrides so CSS minifiers never drop an edge position when merging identical gradients. Keep sibling `[data-row-menu]` hover clusters compact (`<= 2` icon buttons, clear of the card's center click target) and never set `pointer-events: none` on resting `RowMenu` triggers so keyboard, screen-reader, and automated clicks work without requiring a prior hover.

### Enforced by

`packages/ui/src/theme.css`, `apps/web/src/screens/board/board-card.tsx`, `apps/web/test/board-redesign.dom.test.tsx`, and `e2e/tour/write-board.e2e.ts`.

## Guard Demo Stage popovers against exit ghosting, duplicate status slots, listener races and premature destructive wipes

- Date: 2026-11-27

### What happened

During the Demo Stage toolbar redesign and live Chromium E2E sweep, four subtle UI and async reliability bugs surfaced: (1) Base UI popovers that triggered a route navigation (`All demo people…` → `/choose`) stayed mounted briefly during their exit animation, leaving duplicate person buttons in the DOM; (2) stopping the server inside **Demo controls** left the popover open while a pinned **Start the server** pill mounted on the bar, creating both a duplicate `[data-slot="bar-status"]` and two **Start the server** buttons; (3) `ReorganiseControl` previously fired `api.rebuild(docId)` synchronously before its `useEffect` attached the handle's `rebuilt` listener, risking a stuck busy state on fast compactions; and (4) `ResetControl` closed `ConsequenceDialog` and wiped Tour progress before `client.reset()` resolved, losing progress silently if the supervisor was unreachable.

### How it was caught

The listener race and premature reset wipe were caught during the reliability architecture audit of `apps/web/src/demo/`; the exiting-popover ghosting, duplicate status slot and open-popover server-button collision were caught immediately by live Chromium Playwright execution of `e2e/smoke/demo-skeleton.e2e.ts`.

### Rule

Add `data-closed:hidden` to demo `PopoverContent` surfaces that navigate or switch global state so closed popovers never ghost over destination screens, close **Demo controls** immediately when triggering a global server action, and mount `[data-slot="bar-status"]` in exactly one branch at a time. Attach async completion listeners (`openHandle(docId)` → `handle.on`) strictly _before_ issuing server mutation requests (`api.rebuild`), with a bounded timeout and explicit refusal announcements. Keep destructive confirmation dialogs (`ConsequenceDialog`) open with `busyLabel` until the remote request resolves, clearing local state only after acceptance and surfacing `refusal` otherwise.

### Enforced by

`apps/web/test/demo-stage.dom.test.tsx`, `apps/web/src/demo/demo-bar-controls.tsx`, `apps/web/src/demo/showcase/showcase-controls-popover.tsx`, `apps/web/src/demo/reset-control.tsx` and `e2e/smoke/demo-skeleton.e2e.ts`.

## Forward benchmark environment overrides explicitly into Docker tier containers

- Date: 2026-11-27

### What happened

Host benchmark runs inherit `process.env` into scenario child processes via `scenarioEnv` in `bench/env.ts`, so a scenario reading `MANENT_SOAK_MINUTES` works on `host` without extra wiring. Inside Docker tier containers (`D-modest`, `D-typical`, `D-small`), however, `dockerRunArgs` in `bench/tiers/tiers.ts` only passed `MANENT_BENCH_TIER` and `MANENT_BENCH_THROTTLE`, so setting `MANENT_SOAK_MINUTES` on the host was silently dropped and containers fell back to the mode default.

### How it was caught

During a Docker-tier soak run and follow-up review of `bench/tiers/orchestrate.ts` and `bench/tiers/tiers.ts`, which also spotted that an empty `soakMinutes: ""` passed directly to `dockerRunArgs` would emit `--env MANENT_SOAK_MINUTES=`.

### Rule

Whenever a benchmark scenario reads a host `MANENT_*` environment variable, forward it explicitly from `runContainer` (`bench/tiers/orchestrate.ts`) through `dockerRunArgs` (`bench/tiers/tiers.ts`), guard against both `undefined` and empty strings at both boundaries, cover both container-argument construction and `runTiers` orchestration in `bench/test/tiers.test.ts`, and keep `docs/development/benchmarks.md` aligned.

### Enforced by

`bench/test/tiers.test.ts` — "a tier's container is started with its caps and its throttle" and "a Docker tier forwards MANENT_SOAK_MINUTES only when non-empty".

## Resolve light-dark() tokens through a CSS probe for Canvas 2D and swallow WAAPI cancel rejections

- Date: 2026-11-27

### What happened

When building `GemStage` (`packages/ui/src/components/brand/gem-stage.tsx`) with Canvas 2D and the Web Animations API, two subtle runtime issues appeared: (1) reading semantic tokens via `getComputedStyle(el).getPropertyValue("--fg-accent")` returns an unresolved `light-dark(...)` string that Canvas 2D ignores, and (2) calling `heroAnim.cancel()` on replay or unmount rejected `heroAnim.finished` with `AbortError` per the Web Animations specification, surfacing as unhandled rejections under `happy-dom` in Bun tests.

### How it was caught

The unresolved `light-dark(...)` behaviour was caught during design architecture review before writing the renderer, and the `AbortError` rejection was caught immediately by `packages/ui/test/brand-and-palettes.dom.test.tsx`.

### Rule

Never hard-code colour literals in TypeScript for Canvas 2D or read raw CSS custom properties that may hold `light-dark(...)`. Map semantic tokens onto standard CSS colour properties on a zero-layout probe element (`.mn-gem-stage-probe`) in `packages/ui/src/theme.css` and read `getComputedStyle(probe)` once on mount or theme change (never inside `requestAnimationFrame`). Whenever code starts a Web Animations API `Animation` that may be cancelled on replay or unmount, attach `anim.finished?.catch(() => {})` immediately.

### Enforced by

`packages/ui/test/gem-scenes.test.ts`, `packages/ui/test/brand-and-palettes.dom.test.tsx` and `tools/test/colours.test.ts`.

## Resolve private_folder scripts directly in shelves and render Private projects as plain rows

- Date: 2026-11-27

### What happened

Private scripts live in each person's `private_folder` map (`workspaceId: null`) rather than any workspace's `documents` map, and Private projects hold a single personal script with no series or rundown sub-index. Two subtle bugs surfaced as soon as realistic Private drafts were seeded: (1) `findIn` in `apps/web/src/services/sync/index-shelves.ts` searched only workspace `shelves`, so opening any Private script showed `"Untitled script"` and dropped renames and `editedAt` updates; and (2) `PrivateView` passed Private projects into `ProjectList` without disabling workspace-only custom project views (`SeriesView`, `RundownsView`), so a Private `series` project rendered `"No episodes yet"` with a disabled `+ New season` button and requested a non-existent series sub-index (`403` on `/api/docs/describe`).

### How it was caught

The title-lookup gap was caught during design-review tracing of `apps/web/src/services/sync/`, and the Private `series` rendering bug was caught immediately by opening Dana's Private view in the live demo browser.

### Rule

Whenever `index-shelves.ts` resolves document metadata, fall back to `liveMap(privateIndex.handle, "private_folder")` when no workspace shelf holds the document, route renames and `editedAt` writes to `found.mapName`, and skip `continueMap.set` whenever `found.workspaceId === null` so Private drafts stay out of workspace `Continue`. Render `PrivateView`'s list with `ProjectList plainOnly` so every Private project opens its personal script directly without mounting workspace sub-index views.

### Enforced by

`apps/web/test/library-index.test.ts` (asserting Private script title, kind, project lookup, rename and `Continue` exclusion) and `apps/web/src/screens/library/private-view.tsx` (`plainOnly`).

## Gate localStorage session fallback on offline or standalone PWA launch, and keep leading Row disclosures in a sibling slot

- Date: 2026-11-27

### What happened

Two subtle boundary slips appeared after combining multi-tab demo isolation with PWA cold-launch persistence and activatable list rows: (1) reading `localStorage`'s `LAST_PERSON_KEY` unconditionally whenever `sessionStorage` was empty broke online multi-tab demo isolation — opening a second browser tab while online silently inherited the first tab's person instead of showing `"Choose who you are"`; and (2) `FolderBranch` still passed its expand/collapse `<Button>` through `Row`'s `leading` slot after activatable rows gained `role="button"`, nesting a `<button>` inside `role="button"`.

### How it was caught

Multi-tab session bleed was caught by `e2e/smoke/demo-skeleton.e2e.ts` (`"two tabs are two people"`), and the nested folder disclosure control was caught by auditing every `<Row onActivate>` caller alongside `packages/ui/src/components/row/row.tsx`.

### Rule

Only fall back from empty browser `sessionStorage` to `localStorage`'s `LAST_PERSON_KEY` when `shouldRestoreLastPerson()` holds (`isStandalone()` or `navigator.onLine === false`) so online browser tabs remain isolated while installed PWA windows and cold airplane-mode relaunches resume automatically. Never place interactive buttons inside `Row`'s `leading` or `trailing` slots on an activatable row: use `Row`'s sibling `leadingControl` or `menu` slots so interactive controls sit beside `role="button"`, never inside it.

### Enforced by

`apps/web/src/session.ts`, `apps/web/test/session.test.ts`, `e2e/smoke/demo-skeleton.e2e.ts`, `e2e/offline/pwa.e2e.ts`, `packages/ui/src/components/row/row.tsx`, `packages/ui/test/row.dom.test.tsx`, and `apps/web/src/screens/library/folder-tree.tsx`.

## Keep row menus in Row's sibling menu slot, scope title-menu commands by document kind, and filter infinite animations in E2E settles

- Date: 2026-11-27

### What happened

Three subtle regressions surfaced during the discoverability and cross-browser accessibility pass: (1) passing `<RowMenu>` inside `Row`'s `trailing` prop on `ProjectRow` and `ContinueList` nested a `<button>` inside `<div role="button">`, violating WCAG 4.1.2 (`nested-interactive`) once activatable rows gained explicit `role="button"`; (2) adding script commands (`Rename character`, `Read aloud`, `Reports…`) to `menu: "title"` with `visible: null` leaked a `Tools ▸` submenu onto Rundown title menus where those commands do not apply; and (3) waiting on `element.getAnimations({ subtree: true }).map((a) => a.finished)` over `body` in Playwright timed out in WebKit whenever an infinite CSS keyframe animation was active on the page.

### How it was caught

The `nested-interactive` violation was caught by `@axe-core/playwright` on the Library screen; the Rundown `Tools ▸` leak was caught by DOM menu-model inspection in `apps/web/test/discoverability-wave.dom.test.tsx`; and the WebKit timeout was caught by running `e2e/interface/ux-maturity.e2e.ts` against the `webkit` project.

### Rule

Always pass `<RowMenu>` to `Row`'s sibling `menu` prop rather than `trailing` so interactive row menus stay outside the row's `role="button"` surface. Gate any script-only command placed in `menu: "title"` or `menu: "view"` with an explicit `visible` predicate (such as `onPagedScript` or `ctx.docKind === "script"`) so rundowns and specialised modes stay uncluttered. When settling animations before axe or screenshot checks in Playwright, filter strictly to finite running animations (`animation.playState === "running" && Number.isFinite(animation.effect?.getComputedTiming().iterations)`).

### Enforced by

`apps/web/src/screens/library/project-row.tsx`, `apps/web/src/screens/library/continue-list.tsx`, `packages/commands/src/definitions/script.ts`, `packages/commands/src/definitions/material.ts`, `packages/commands/src/definitions/room.ts`, `apps/web/test/discoverability-wave.dom.test.tsx`, and `e2e/interface/ux-maturity.e2e.ts`.

## Separate one-shot completion latches from sticky session flags on transient offline notices

- Date: 2026-11-27

### What happened

`OfflineReadinessNotice` gated its `"Ready offline"` state on `wasActiveInSession()`, which stays `true` for the whole tab after first-visit service-worker installation or Tier-2 warming. When the `5 s` auto-dismiss timer faded the notice out and returned `phase` to `"hidden"` while `offlineReadiness` still held `status: "ready"`, the next render re-read `wasActiveInSession() === true` and immediately reopened the notice in an infinite loop. Separately, `createOfflineWarm` defaulted `container === null` (non-secure HTTP origins) to `shell_only` instead of `online_only`, making static offline badges read `"Preparing…"` where service workers cannot run.

### How it was caught

The auto-dismiss re-open loop was caught immediately by the fake-clock lifecycle test in `apps/web/test/offline-readiness-notice.dom.test.tsx`; the `online_only` gap was caught during the PWA telemetry and `StudioFooter` audit.

### Rule

Keep a dedicated per-cycle completion latch (`completedReadyRef`) on transient completion notices — set it when exiting `"ready"` and clear it only when a new active `"installing"` / `"warming"` pass starts — rather than resetting or re-reading a sticky session-wide activity flag alone. In `apps/web/src/boot/offline-warm.ts`, report `status: "online_only"` whenever `container === null` or service-worker registration is unavailable so Preferences and `StudioFooter` state honestly when offline caching cannot run.

### Enforced by

`apps/web/test/offline-readiness-notice.dom.test.tsx`, `apps/web/test/sw-lifecycle.test.ts` and `e2e/offline/pwa.e2e.ts`.

## Never fall back missing static assets to index.html, and flip hadController once the first service worker claims

- Date: 2026-11-27

### What happened

Serving `index.html` (`200 text/html`) for missing static asset URLs allowed a browser or service worker fetching an old hashed chunk after a deploy to store HTML under a `.js` or `.css` runtime cache key. Separately, capturing `const hadController = navigator.serviceWorker.controller !== null` once at boot kept `hadController` fixed at `false` even after the first-visit service worker called `clientsClaim()`, so clicking **Reload to update** later in that same opening session sent `SKIP_WAITING` and activated the new worker without reloading the tab.

### How it was caught

The static fallback cache-poisoning hazard was caught during the PWA freshness architecture audit; the immutable `hadController` bug was caught by the live Chromium Playwright update test in `e2e/offline/pwa.e2e.ts` when a waiting build activated during an initial session.

### Rule

Return `404` with `Cache-Control: no-store` from `packages/server-core/src/http/static.ts` for any missing static asset extension, and reject `text/html` responses in service-worker runtime asset caches (`apps/web/src/sw/precache.ts`). In `apps/web/src/boot/sw-lifecycle.ts`, keep `let hadController` mutable so the first `controllerchange` claim sets `hadController = true` without reloading, allowing any subsequent explicit **Reload to update** (`SKIP_WAITING`) in the same session to reload cleanly.

### Enforced by

`packages/server-core/test/http.test.ts`, `apps/web/test/sw-lifecycle.test.ts`, `apps/web/test/sw-manifest.test.ts` and `e2e/offline/pwa.e2e.ts`.

## Desktop local HTTP origins are secure contexts and inject a second inline script into index.html

- Date: 2026-11-27

### What happened

Because `http://127.0.0.1:<port>` is treated as a secure context by Chromium and WebKit, registering `/sw.js` unconditionally in `apps/web/src/main.tsx` could register a service worker inside the Electrobun desktop WebView and cache `local-node`'s per-launch injected desktop bootstrap script. Adding a strict HTML `Content-Security-Policy` in `server-core` also exposed two coupled origins: `packages/local-node/src/http/launch-guard.ts` injects a dynamic inline `<script>` whose hash must be added to `script-src` (with `ETag` removed and `Cache-Control: no-store`), and the demo control server runs on a separate localhost port whose origin must be permitted in `connect-src`.

### How it was caught

The desktop WebView service-worker and `launch-guard` CSP traps were caught during the architecture review; the demo control-port CSP block was caught immediately by live Chromium Playwright execution of `e2e/offline/pwa.e2e.ts` listening for `securitypolicyviolation` events.

### Rule

Never register `/sw.js` when running inside the desktop WebView (`desktopGlobal !== undefined`), and return `404` for `/sw.js` in `packages/local-node/src/http/launch-guard.ts`. Whenever `launch-guard.ts` injects its per-launch inline script into `index.html`, append that script's SHA-256 hash to the response's `Content-Security-Policy` `script-src`, strip `ETag` and set `Cache-Control: no-store`. Pass any configured demo control origin into `applySecurityHeaders` so `connect-src` allows demo control calls without loosening production CSP.

### Enforced by

`packages/local-node/test/launch-guard.test.ts`, `packages/server-core/test/http.test.ts`, `apps/web/test/boot.test.ts` and `e2e/offline/pwa.e2e.ts`.

## Inject root-relative PWA head links after Bun.build and stamp site/ asset hashes deterministically

- Date: 2026-11-27

### What happened

Placing root-relative `<link rel="manifest" href="/manifest.webmanifest">` and `/icons/*` tags directly in `apps/web/src/index.html` caused Bun's HTML bundler to look up `/manifest.webmanifest` on disk at bundle time and stop the build. On the static landing pages under `site/`, unversioned asset URLs (`assets/site.css`, `assets/icons.svg`, `og.png`, fonts and demo media) allowed browsers and GitHub Pages edge caches to keep serving stale assets after updates.

### How it was caught

The Bun HTML bundler constraint was caught immediately by `apps/web/test/build.test.ts`; the static landing-site freshness gap was caught during the delivery audit.

### Rule

Inject root-relative manifest and icon `<link>` tags in `apps/web/build.ts` right after `<meta name="manent-build">` (keeping `<head><script>${BOOT_SCRIPT}</script><meta name="color-scheme" content="light dark" />` first and zero literal hex colours in `apps/web/src/index.html`). After editing any file under `site/`, run `bun tools/stamp-site.ts` so every mutable local CSS, HTML, SVG sprite, OpenGraph and JSON-LD reference carries its exact `?v=<8-char-sha256>` query stamp before running `bun run verify`.

### Enforced by

`apps/web/test/build.test.ts`, `tools/test/colours.test.ts`, `tools/test/stamp-site.test.ts`, `tools/test/site.test.ts` and `.github/workflows/pages.yml`.

## CSS @container cannot match its own classes, and row hover must preserve active fill

- Date: 2026-11-27

### What happened

Placing `@container` and `@[42rem]:flex-row` on the same wrapper `<div>` in `SettingsShell` caused desktop viewports (1440 px) to stack the left rail vertically above `<main>` because CSS container queries only evaluate against descendants. Separately, `button:not(:disabled, [aria-disabled="true"]):hover > .mn-row:not([aria-selected="true"])` in `packages/ui/src/theme.css` had higher specificity than `.mn-row[aria-current]` and did not exclude `[aria-current="true"]` or `[aria-current="page"]`, turning active settings-rail tabs grey under the pointer.

### How it was caught

By capturing and visually inspecting live Chromium screenshots of Preferences, Project settings and Workspace settings at 1440 px, 375 px and 200 % interface size.

### Rule

Always place `@container` on an ancestor wrapper strictly above any element carrying `@[…]` container-query utilities. In `packages/ui/src/theme.css`, exclude `[aria-current="true"]` and `[aria-current="page"]` from `.mn-row` hover rules so active tabs and links keep `--bg-selected` under the pointer, and include `a[href]:not([aria-current="page"]):hover > .mn-row` so navigation links match tab hover feedback.

### Enforced by

`apps/web/src/settings-shell/settings-shell.tsx`, `packages/ui/src/theme.css`, `apps/web/test/settings-unify.dom.test.tsx`, `e2e/interface/preferences.e2e.ts` (200 % and 320 px overflow checks) and `tools/test/theme.test.ts`.

## Unify full-page settings through SettingsShell and collapse default-heavy style matrices

- Date: 2026-11-27

### What happened

Preferences, Project settings and Workspace settings had drifted into three separate chrome shells, headers, status bars and responsive breakpoints (viewport `md:` vs container queries, causing horizontal overflow at 200 % interface size), while Project settings rendered all 48 screenplay element style fields open by default with repeated `"As the format sets it"` placeholders that hid real format defaults and pushed Title page, Names and facts, People and Drafts far down the page.

### How it was caught

By a UX and visual review of live Project settings and Preferences screenshots reported as inconsistent and confusing.

### Rule

Build every full-page settings screen on `apps/web/src/settings-shell/` (`SettingsShell`, flat sibling `SettingsCard`s with no card-in-card nesting, and `SettingsNotice`), preserving the direct `div > header > h1` focus contract, `activeNavId={null}` for filter overlays such as `Set by you`, and `@[42rem]` container-query collapse for narrow viewports and 200 % interface sizes. Collapse large format-default grids (such as `ElementStyleRow`) into single-line summaries reading real defaults from `@manent/pagination`, expanding on demand into a two-column editor with `Default: …` placeholders, per-element `Reset`, an `N changed` badge and `Reset all` with Undo.

### Enforced by

`apps/web/test/settings-unify.dom.test.tsx`, `apps/web/test/ux-library-settings.dom.test.tsx`, `e2e/series/project-style.e2e.ts`, `e2e/tour/together-style.e2e.ts` and `docs/development/design-system.md`.

## Explicit keyboard semantics on activatable rows, editable scroll regions and inline clear buttons

- Date: 2026-11-27

### What happened

Three WCAG 2.2 AA keyboard and target-size regressions surfaced together during accessibility auditing: (1) `<Row onActivate={…}>` rendered a `<div tabIndex={0}>` with no `role="button"` and no `Space` handler, causing Library Search's `ArrowDown`/`ArrowUp` queries (`[role="listitem"] [role="button"]`) to return `null`; (2) editable `.ProseMirror` omitted `tabindex="0"` (setting it only when read-only), causing axe-core's `scrollable-region-focusable` check to flag `[data-region="page"]` for Safari keyboard scrolling; and (3) the Library Search inline clear button used `size="icon-xs"` (`20 px × 20 px`), falling below WCAG 2.2 AA 2.5.8's `24 px` minimum target size.

### How it was caught

By live Playwright `@axe-core/playwright` WCAG 2.2 AA sweeps (`e2e/interface/ux-maturity.e2e.ts`) and keyboard navigation DOM tests (`apps/web/test/library-search-keyboard.dom.test.tsx`).

### Rule

Give every activatable non-native row explicit `role="button"` and `Space` activation alongside `Enter`, keep `tabindex="0"` on `.ProseMirror` in both editable and read-only states so scrollable script regions always have explicit keyboard access, and size interactive inline icon buttons at least `size="icon-sm"` (`24 px × 24 px`) to meet WCAG 2.2 AA target-size requirements.

### Enforced by

`packages/ui/test/row.dom.test.tsx`, `apps/web/test/library-search-keyboard.dom.test.tsx`, and `e2e/interface/ux-maturity.e2e.ts`.

## Dropdown checkbox clearance specificity and toggle suffixes in menuModel

- Date: 2026-11-27

### What happened

In `packages/ui/src/theme.css`, the shared rule `[role^="menuitem"]:not(.mn-swatch-item)` (specificity `(0,2,0)`) set `padding-inline: 0.5rem`, which overrode the lower-specificity rule `:is([role="menuitemcheckbox"], [role="menuitemradio"])` (`(0,1,0)`) meant to reserve `2.25rem` of trailing space for checkmarks. Checked items with keyboard shortcuts (such as `Left panel ⌘⌥1`) or long labels collided directly with the trailing checkmark, and toggle commands emitted `: turn on` / `: turn off` suffixes beside an already-visible checkmark.

### How it was caught

By visual inspection of the `View ▾` dropdown menu in the running app after the unified menu redesign.

### Rule

Match or exceed the base menu-item selector specificity when reserving trailing indicator clearance (`[role^="menuitem"]:is([role="menuitemcheckbox"], [role="menuitemradio"]) { padding-inline-end: 2.25rem; }`). In `menuModel`, strip `: turn on` / `: turn off` suffixes when an item renders a checked state (`state.checked !== null`) while keeping full action phrasing in the Command Palette where no checkmark is shown.

### Enforced by

`packages/commands/test/menu.test.ts` (asserting stripped checkbox labels in `menuModel`) and `tools/test/theme.test.ts`.

## Scale read-only PageView panes via scaffold.applyZoom, not --page-zoom alone

- Date: 2026-11-27

### What happened

`mountHistoryPageView` initially wrote `--page-zoom` onto the scroll container to fit `816px` screenplay sheets inside narrower `Side by side` comparison panes. Setting `--page-zoom` alone only changed outer desk padding while `.mn-pages` stayed unscaled inside `.mn-zoom`, clipping the right edge of both screenplay sheets at `1280×800`.

### How it was caught

By opening `/s/$docId/history` in `Side by side` mode in the live browser and checking `scrollWidth > clientWidth` on each comparison pane.

### Rule

Whenever a read-only `PageView` must fit inside a variable-width pane, call `page.scaffold.applyZoom(percent)` (backed by a `ResizeObserver`) so `.mn-zoom` scales both visual width and layout height in lockstep with zero horizontal clipping.

### Enforced by

`apps/web/src/editor-host/history-page-view.ts` (`attachAutoFitZoom` calling `page.scaffold.applyZoom`) and live viewport verification in `Side by side` mode.

## Wrap menu text beside icons in a span and keep floating minimaps weightless

- Date: 2026-11-27

### What happened

Two small interface regressions appeared during the menu and History page work: (1) placing bare text beside a leading Lucide `<svg>` inside `workspace-switcher.tsx` menu items caused `rowWords` in `apps/web/test/library.dom.test.tsx` to skip the label; and (2) prototyping Version history with a permanent `280px` docked left minimap sidebar plus duplicated `Restore` / `Copy link` buttons ate horizontal room needed by screenplay sheets and introduced redundant chrome.

### How it was caught

`apps/web/test/library.dom.test.tsx` caught the unwrapped menu label immediately; visual review of `/s/$docId/history` caught the cramped docked sidebar and duplicate actions.

### Rule

Always wrap label text next to an icon inside a `<span>` inside menu items. Keep full-screen reading and review minimaps (`MiniMapToc`, `HistoryMinimapToc`) weightless on the floating right edge (`end-4`, closed at rest, expanding on hover/click with a `Pin` toggle) and keep primary actions (`Restore`, `Copy link`, `Name this draft…`) in a single bar without repeating them in side rails.

### Enforced by

`apps/web/test/library.dom.test.tsx`, `apps/web/test/history-minimap.test.ts` and [ADR 0079](../decisions/0079-dedicated-read-only-version-history-page.md).

## Running xvfb-run as PID 1 inside Docker deadlocks its Xvfb readiness signal

- Date: 2026-11-26

### What happened

`dockerRunArgs` in `bench/tiers/tiers.ts` started client benchmark containers with `docker run --rm … xvfb-run -a bun bench/run.ts --inside …` and no `--init`. Inside Linux containers, PID 1 ignores unhandled signals, so `xvfb-run`'s `SIGUSR1` readiness handshake from `Xvfb` never completed and the `D-modest` container sat idle at 0 % CPU without ever launching `bun`.

### How it was caught

By inspecting `docker stats` and `docker exec … ps -ef` on a `D-modest` container that had written no results after ninety minutes.

### Rule

Always pass `--init` to `docker run` for benchmark containers so a lightweight init process owns PID 1, forwards signals cleanly to `xvfb-run`, and reaps child browser processes.

### Enforced by

`bench/test/tiers.test.ts` (asserting `docker run --rm --init` on both client and server container invocations).

## Strip FORCE_COLOR in subprocess CLI tests run under bun test --parallel

- Date: 2026-11-26

### What happened

Switching `test:unit` to `bun test --parallel` caused six stderr assertions in `tools/test/demo-cli.test.ts` to mismatch because parallel test workers propagated `FORCE_COLOR=1`, causing `tools/demo/cli.ts` to wrap plain refusal lines in ANSI red escape sequences.

### How it was caught

By running `bun test --parallel ./packages ./apps ./tools ./bench` across all 590 test files before wiring it into `package.json`.

### Rule

When a test spawns a CLI subprocess and asserts exact `stdout` or `stderr` text, strip `FORCE_COLOR` from the inherited environment and set `NO_COLOR: "1"` so output stays identical under serial and `--parallel` test workers.

### Enforced by

`tools/test/demo-cli.test.ts` (explicitly stripping `FORCE_COLOR` and setting `NO_COLOR: "1"` in `demoEnv`).

## Hover-revealed row menus must swap with trailing metadata instead of reserving a resting spacer

- Date: 2026-11-26

### What happened

`Row` in `packages/ui/src/components/row/row.tsx` unconditionally rendered a `size-6` (24 px) trailing spacer beside its `gap-2` (8 px) even when the row's menu (`RowMenu`) hid itself with `opacity: 0` at rest on hover-capable pointers. In narrow sidebars such as the Scenes list, that created a 32 px dead gutter down the right edge, misaligned scene lengths from `44 scenes` and `Back to …`, and truncated scene headings 32 px early.

### How it was caught

By visual review of the Scenes list sidebar comparing resting scene page lengths against the toolbar count and the Ghost Follow strip above them.

### Rule

When a `Row` pairs trailing metadata with a hover-revealed menu (`RowMenu`), pass `menuReveal="hover"` so `@media (hover: hover)` omits `[data-menu-spacer]` at rest and cross-fades `[data-trailing]` out while revealing `[data-menu-handle]` on hover, focus-within or open menu—keeping the spacer only for touch pointers (`@media (hover: none)`) and always-visible menus (`menuReveal="always"`). Keep stacked side-panel toolbars, strips and rows on matching horizontal padding (`px-3`) so both column rails align.

### Enforced by

`packages/ui/src/components/row/row.tsx`, `packages/ui/src/theme.css`, `packages/ui/test/row.dom.test.tsx`, and `apps/web/test/ghost-follow.dom.test.tsx`.

## Binary searches over DOM bounding boxes must exclude hidden blocks

- Date: 2026-11-26

### What happened

`blockAcross` in `packages/editor/src/script-editor/page-controls.ts` binary-searched `:scope > p.el` by `getBoundingClientRect().bottom > top`. Once omitted scene bodies were hidden with `p.el.el-hidden { display: none }`, hidden paragraphs reported zero-height rects (`bottom === 0`) inside an otherwise monotonically increasing vertical list, which could divert binary search past the visible target block.

### How it was caught

While auditing `blockAcross` for Ghost Follow's `viewedBlock` lookup in `packages/editor/src/script-editor/page-controls.ts`.

### Rule

Whenever code binary-searches block elements by viewport rect, filter out hidden blocks (`:scope > p.el:not(.el-hidden)`) so the sequence of bounding boxes remains strictly monotonic.

### Enforced by

`packages/editor/src/script-editor/page-controls.ts` (`:scope > p.el:not(.el-hidden)`) and `packages/editor/test/bridge-plugin.dom.test.ts`.

## Mirror layout patches in editor decorations and skip empty groups in the outline

- Date: 2026-11-26

### What happened

`productionLayout` patched omitted scene headings to `{ text: "OMITTED" }` and every block inside an omitted scene to `{ type: "group", text: "" }` so pagination gave the heading one line and its body zero lines. Editor pagination decorations never applied those patches to the DOM, so omitted scene bodies stayed at full height and shifted every later page downward across sheet breaks and page headers. At the same time, `outlineOf` treated every `type: "group"` block as a `"section"` even when its text was empty, turning each hidden block into a blank 28 px row under the omitted scene in the Scenes panel.

### How it was caught

By visual and DOM inspection of an omitted scene (`Scene 25`) in `The Long Night`, where `Scene 26` overlapped Page 18's `Blue Rev.` header and five blank rows sat between `25 OMITTED` and `26` in the Scenes list.

### Rule

Whenever `LayoutPatches` hides a block (`{ type: "group", text: "" }`) or replaces its text (`patch.text`), pagination decorations must mirror that in the DOM (`el-hidden` with `display: none`; `data-omitted` with replacement text and hidden original runs) so rendered height matches the pagination engine. `outlineOf` ignores empty `group` blocks, and `bridgePlugin` refreshes the outline when `index.layoutKey` changes.

### Enforced by

`packages/editor/test/revisions-plugin.test.ts`, `packages/editor/test/page-styles.test.ts`, `packages/editor/test/bridge-facts.test.ts`, and `packages/editor/test/bridge-plugin.dom.test.ts`.

## Wire every new relay or asset helper into its live composition root and authenticate binary asset requests

- Date: 2026-11-26

### What happened

Two separate helpers passed isolated unit tests while remaining disconnected or unauthenticated in the live app. First, `createPrompterControlHttpProxy` in `packages/local-node` was exported and unit-tested directly, yet never wired into `createPrompterService`, and `docIdOf` did not parse parameterised `/api/prompter/:docId/…` paths, so synced rundowns fell through to local state instead of proxying to the cloud authority. Second, the browser graphic image uploader and `<img>` loader called `/api/projects/:projectId/assets/:assetId` without the signed-in Bearer header (and without scoping by the document's project ID on fetch), so live authenticated uploads and downloads were refused with `401`.

### How it was caught

By senior code review tracing end-to-end request paths from `apps/web` and `packages/local-node` composition roots into `packages/server-core` route handlers.

### Rule

Never declare a relay, proxy or HTTP helper finished on isolated unit tests alone: wire it into its live composition root (`createLocalNode`, `createServer`, `apps/web` services) and assert live end-to-end routing and Bearer-authenticated fetch/upload behaviour with the real server stack.

### Enforced by

`packages/local-node/test/prompter-control-relay.test.ts` (asserting live `createLocalNode` HTTP proxying across static and parameterised prompter control paths for synced vs local-only rundowns) and `apps/web/test/graphics-ui.dom.test.tsx` (asserting Bearer-authenticated project-scoped asset upload and fetch).

## Exclude baseline-absent added rows from row-level History restore controls

- Date: 2026-11-26

### What happened

The rundown History diff view rendered a `Restore` button on every non-`same` row, including rows whose diff kind was `"added"` (present now, absent in the chosen baseline version). Clicking `Restore` on such a row offered to restore something that never existed in that version, and the server's row restore rejected the missing row ID.

### How it was caught

By code review checking `canRestoreRow` in `apps/web/src/screens/document/history-rundown-diff.tsx` against `applyRundownRestore` in `packages/crdt/src/rundown/rundown-restore.ts`.

### Rule

Gate row-level History restore controls strictly on rows that exist in the baseline version (`rowDiff.kind !== "same" && rowDiff.kind !== "added"`), keeping whole-rundown restore for rolling back newly added rows.

### Enforced by

`apps/web/test/rundown-history.dom.test.tsx`, which asserts that `changed`, `moved` and `removed` rows expose a row `Restore` button for editors while `added` and `same` rows do not.

## Pin public documentation and release installer claims with automated tests

- Date: 2026-11-26

### What happened

Public site pages and the README drifted out of sync with shipped code: download links constructed non-existent `.AppImage`, `.exe` and unversioned macOS `.dmg` filenames that differed from the desktop build outputs, landing-page and comparison copy claimed legacy `.fdr` files could be imported directly, prohibited words slipped into visible text, and the README listed Game Script line-data exports as CSV instead of XML.

### How it was caught

By a full audit of `site/` and public documentation against the release workflow, desktop build scripts and format exporters.

### Rule

Whenever public documentation or site scripts state supported file formats, release artefact filenames or wording constraints, add a deterministic test that checks those claims against the source of truth so future changes cannot drift silently.

### Enforced by

`tools/test/site.test.ts` (asserting zero prohibited words, zero false `.fdr` import claims and no dead `.AppImage`, `Manent-windows.exe` or `Manent-mac.dmg` links) and `tools/check-records.ts` (verifying README fixed sections, package statuses and public document links).

## Preserve concurrent block restores as overlaps instead of silently replacing

- Date: 2026-11-26

### What happened

In `mergeByBlock`, when a block had no common ancestor (`base === null`) because it had been removed earlier and both sides concurrently restored different wordings under the same block ID, `outcomeOf` returned `replace` and silently overwrote the remote side's block instead of preserving both wordings as an overlap for review.

### How it was caught

By the history fuzz simulation in `@manent/testkit`, which hit a data-preservation invariant violation when concurrent offline edits and version restores converged on the same block ID.

### Rule

In three-way block merging, whenever `base === null` and both `mine` and `theirs` are present with differing content, return an `overlap` outcome so neither writer's wording is silently discarded.

### Enforced by

`packages/revisions/test/merge-doc.test.ts` and `packages/testkit/test/history-fuzz.test.ts`, which verify that differing `base === null` blocks produce an `overlap` and pass the history fuzz invariants across concurrent restore sequences.

## Upgrade stored create metadata when reopening a never-synced document with create options

- Date: 2026-11-26

### What happened

Opening a never-synced document before its creation parameters were available persisted `meta.create = null` in `StoreJournal`. When the caller later reopened the same document passing a `create` payload, the journal kept the stale `create: null` metadata, preventing the client from creating the document on the server once connectivity was available.

### How it was caught

By investigating offline document creation and reopening flows in `packages/sync-client/src/session/journal.ts`.

### Rule

When opening a journal whose stored metadata still has `neverSynced === true` and `create === null`, upgrade and persist the newly supplied `create` metadata before starting sync so deferred creation succeeds once online.

### Enforced by

`packages/sync-client/test/client.test.ts`, which reopens a never-synced document with a `create` payload after an initial `create: null` open and verifies that `meta.create` is persisted and synced.

## Guard asynchronous HTTP refreshes with a monotonic version counter against live socket events

- Date: 2026-11-26

### What happened

`refreshDriver` fetched the current Room window driver over HTTP and wrote the response straight into the driver store. When a live WebSocket `CONTROL` (`driver_changed`) event or a local Take/Release transition landed while the HTTP request was still in flight, the slower HTTP response resolved afterward and overwrote the newer live driver state.

### How it was caught

By concurrency review of the Room window driver store in `apps/web/src/room/driver.ts` under overlapping HTTP refresh and socket control frames.

### Rule

Whenever client state combines initial or periodic HTTP fetches with live WebSocket control events or local mutations, maintain a monotonic version counter per entry, capture it before starting the fetch, and discard the HTTP response if the version advanced while the request was in flight.

### Enforced by

`apps/web/test/driver.dom.test.ts`, which races a delayed `refreshDriver` HTTP response against a live `driver_changed` control event and local take/release transitions, verifying that stale responses never overwrite newer state.

## Validate CRDT trash fields and cross-workspace lookups against server-held state

- Date: 2026-11-26

### What happened

Client pushes to workspace and private index CRDT maps could set, alter or re-insert server-owned `trashedAt` and `trashedByUserId` fields or delete trashed entries directly, and Trash and public API lookups risked trusting unverified index references across workspaces or tombstoned indexes.

### How it was caught

By security review of `packages/server-core/src/library/` and `packages/server-core/src/public-api/scope.ts` tracing untrusted CRDT index pushes and workspace-scoped lookups.

### Rule

Inspect every client CRDT push to workspace and private index maps to reject forged, altered or newly inserted server-only trash fields and deletions of trashed entries. Resolve workspace ownership and public API scope exclusively against live, non-tombstoned server-held directory state (`control.sqlite`), never scanning workspaces for `user:` homes or trusting client-claimed workspace IDs.

### Enforced by

`packages/server-core/test/trash-security.test.ts` and `packages/server-core/test/public-api-security.test.ts`, which verify that forged or re-inserted trash fields, client removals of trashed entries, tombstoned indexes and cross-workspace lookups are refused.

## Keep prompter feed hubs per service instance and re-check permissions inside the document queue

- Date: 2026-11-25

### What happened

The first draft of the prompter feed keyed active feed hubs in a module-level `WeakMap` by `Clock`, so two server instances sharing one test clock could receive each other's live snapshots. In addition, the send route checked `send_to_prompter` access before entering the document serialisation chain (`inChain`), leaving a window where revoking access while a send was queued could still let the queued send run, and did not verify access on each linked story.

### How it was caught

By security review auditing cross-instance isolation and time-of-check/time-of-use paths across `packages/server-core/src/prompter/`.

### Rule

Never store live subscription or hub state in a module-level registry keyed by a shared dependency such as `Clock`; wire subscription handlers per service instance through `SyncSettings`. Always re-check access on both the target document and any linked document inside `inChain(docId, ...)` immediately before applying or replaying a write.

### Enforced by

`packages/server-core/test/prompter-security.test.ts`, which verifies two servers sharing one `Clock` stay isolated with zero cross-server snapshots and that revoking `send_to_prompter` while a send is queued in `inChain` refuses the queued send with `403`.

## Guard wall-clock air-window timers against backwards clock jumps

- Date: 2026-11-25

### What happened

The prompter's post-window flush timer was scheduled as a relative delay to `win.endsAt` and checked only `!airWindows.isInside(rundownId, now)` when it fired. When a clock moved backwards (as when seeded history steps step to an earlier day or a host clock steps back), the timer fired days before `win.startsAt`, saw `isInside === false`, and automatically flushed pending edits to the prompter before the air window had even begun.

### How it was caught

By live demo seeding of broadcast rundowns, where stories staged as changed inside the air window unexpectedly flipped back to `On prompter` after later steps moved the seed clock to earlier days.

### Rule

Whenever a scheduled callback acts on leaving a wall-clock window (`endsAt`), verify `now >= win.endsAt` (and explicitly skip when `now < win.startsAt`) rather than inferring window expiry solely from `!isInside(now)`.

### Enforced by

`packages/server-core/test/prompter-security.test.ts`, which steps the clock backwards before `win.startsAt` and verifies changed rows remain unsent while normal post-window expiry still flushes.

## Client undo on authority-enriched CRDT maps must never re-emit server-only keys

- Date: 2026-11-25

### What happened

Server-computed rundown fields (`durationMs` and `prompter`) live alongside client-edited keys on each row map, and the server refuses any client push that writes them. Using `Y.UndoManager` directly to undo a row deletion cloned the entire deleted row map—including those server-only keys—so undoing a deleted row produced a client push the server refused.

### How it was caught

By cross-package review tracing `packages/crdt/src/rundown/rundown-undo.ts` against the server push validator in `packages/server-core/src/rundown/validate.ts`.

### Rule

When a CRDT map mixes client-owned and server-only keys, client undo and redo must re-insert only an explicit allow-list of client-owned keys and let the server's commit hook recompute authority fields afterward.

### Enforced by

`packages/crdt/src/rundown/rundown-undo.ts` (allow-listed client keys on undo/redo) and `packages/server-core/test/rundown-guards.test.ts` (verifying the server refuses client writes to server-only keys and invalid rundown root fields).

## New SQLite indexes belong in a new numbered migration, never an earlier one

- Date: 2026-11-25

### What happened

Eight new `CREATE INDEX IF NOT EXISTS` statements were added inside historical migrations 4, 5 and 6 while leaving `STORAGE_SCHEMA_VERSION` at 9. Because `migrate()` exits immediately when `user_version` already equals `steps.length`, every existing SQLite database upgraded from version 9 skipped all eight indexes silently.

### How it was caught

By senior code review checking migration placement against `packages/storage/src/sqlite/files.ts` and `packages/storage/src/sqlite/migrations.ts`.

### Rule

Never edit an earlier migration step after it has merged. Append a new numbered migration entry across all three migration lists (`control`, `documents`, `checkpoints`) and bump `STORAGE_SCHEMA_VERSION` so existing databases receive the change on open.

### Enforced by

`packages/storage/test/schema-golden.test.ts`, which pins the schema at version 10 and tests upgrading an existing version 9 database to version 10 with all eight new indexes created.

## Unhashed service worker assets must never use CacheFirst in an unversioned cache

- Date: 2026-11-25

### What happened

Removing `/ink-compile.worker.js` from the revisioned precache manifest and matching all `.js` files with a `CacheFirst` route in a static `manent-runtime-assets-v1` cache would have pinned the first-visited Ink worker permanently across deploys and accumulated stale hashed chunks without cleanup.

### How it was caught

By senior code review tracing unhashed worker URLs and cache lifecycles across `apps/web/build.ts`, `apps/web/src/sw/precache.ts` and `apps/web/src/sw/worker.ts`.

### Rule

Restrict `CacheFirst` runtime caching to content-hashed asset URLs (`-[a-z0-9]{8}\.`), serve unhashed workers `NetworkFirst`, version runtime caches with the build ID (`__BUILD_ID`), and prune older runtime caches during the service worker `activate` event.

### Enforced by

`apps/web/test/sw-manifest.test.ts` and `apps/web/test/build.test.ts`, which verify hashed `CacheFirst` matching, `NetworkFirst` routing for the unhashed Ink worker, exclusion of the service worker and API routes, and deletion of older versioned runtime caches on activation.

## Never reuse Yjs client IDs across sessions or downgrade primary SQLite durability defaults

- Date: 2026-11-25

### What happened

An attempt to reuse the last persisted Yjs `clientId` on document reopen could collide with server-reserved IDs (`reserveClientId`) and still-live follower tabs, risking silent CRDT item-ID collisions. Separately, flipping `openDatabase()`'s default durability from `"full"` to `"normal"` silently removed `synchronous = FULL` and macOS `fullfsync` from primary `control.sqlite` and project document logs.

### How it was caught

By senior code review auditing CRDT client-ID lifetimes across `packages/sync-client` and SQLite pragma defaults across `packages/storage`.

### Rule

Always mint a fresh Yjs `clientId` per session; keep `openDatabase()` defaulting to `"full"` durability and opt into `"normal"` or `"off"` explicitly only for reconstructible derived caches (`.checkpoints.sqlite`, `search.sqlite`) or disposable staging directories.

### Enforced by

`packages/sync-client/test/client.test.ts` (asserting one fresh client ID per session, never reused) and `packages/storage/test/queries.test.ts` (querying live `PRAGMA synchronous`, `fullfsync`, `cache_size` and `temp_store` values for primary, checkpoint and staging databases).

## ProseMirror DecorationSet.find is inclusive at both ends

- Date: 2026-11-25

### What happened

`redrawChanges` in `packages/editor/src/changes/decorations.ts` called `mapped.find(start, end, ...)` and filtered `.filter((d) => d.from >= start)` to protect the node decoration of the preceding block (`first - 1`), but did not filter `d.to <= end`. When the block immediately following a replaced range shared a boundary at `end`, `find` returned its `Decoration.node` and stripped it while leaving its inner inline decoration behind.

### How it was caught

By the fast-check property test in `packages/editor/test/changes-plugin.test.ts` during full verification (`bun run verify`).

### Rule

When removing decorations inside a half-open block range `[start, end)` from `DecorationSet.find(start, end)`, filter both `d.from >= start` and `d.to <= end` so zero-width widgets at either boundary are removed while neighbouring `Decoration.node` ranges touching `start` or `end` stay intact.

### Enforced by

`packages/editor/test/changes-plugin.test.ts`, which compares incremental change decorations against a fresh full comparison across random edit and move sequences.

## Multi-column gutter markers overflowed a single-column desk gutter behind the side panel

- Date: 2026-11-25

### What happened

`--desk-gutter` remained `32px` while annotation markers sat unconditionally in column 1 (`+36px` from the sheet edge) and grew to ~50 px for mixed Comment/Note badges, with collaborator initials in column 2 (`+64px`). At `1280px` with the right side panel open, both badges collided with each other and clipped past the page desk's right edge behind the panel.

### How it was caught

By visual inspection and live browser bounding-box checks with the right side panel open.

### Rule

Keep `--desk-gutter` wide enough (`>= 96px`) to hold all visible gutter columns with breathing room, and anchor annotation badges at column 0 (`+8px` beside the sheet) whenever page-mode diff initials are absent so wide mixed badges never collide with collaborator avatars or clip off-screen.

### Enforced by

`tools/test/theme.test.ts` (asserting `--desk-gutter >= 96px`) and `packages/editor/test/annotations-plugin.dom.test.ts` (verifying column 0 in normal editing and column 1 when page-mode changes are active).

## Theme CSS styled legacy mark attributes instead of what the schema emitted

- Date: 2026-11-25

### What happened

`@manent/schema` emitted `<span data-color="...">`, `<mark data-highlight="...">`, and `<span class="caps">` for text colour, highlight, and all-caps marks, while `packages/ui/src/theme.css` only styled `[data-ink="..."]` and `[data-hl="..."]` and defined no `.caps` rule at all. Selecting any text colour or all-caps did nothing visually, and every highlight colour fell back to the browser's default bright yellow `<mark>` fill with black text.

### How it was caught

By selecting text in the live editor and applying text colours, highlights, and secondary formatting through the selection bubble menu.

### Rule

Every DOM attribute or class emitted by `MARK_SPECS` in `@manent/schema` must have a matching, tested rule in `packages/ui/src/theme.css` (and `PAGE_CSS` where layout depends on it), and `<mark>` elements must reset browser default `color` (`color: inherit`) so dark paper and combined text colours stay legible.

### Enforced by

`tools/test/theme.test.ts` and `packages/editor/test/page-styles.test.ts`, which assert rules for all five `[data-color]` values, all five `[data-highlight]` values, `mark[data-highlight]`, `.caps`, and `strong`, plus ≥ 4.5:1 AA contrast across every colour/highlight combination.

## Putting secondary badges inside a truncated heading clipped them and hid menu updates

- Date: 2026-11-25

### What happened

In the Scenes and Chapters list, writer assignment, scene progress, and open-comment counts were appended inline inside a single truncated heading span, and scene progress was only read when a writer was also assigned. On any normal-length chapter or scene title, CSS truncation clipped the badges completely off the edge, making Writer and Progress menu choices look like no-ops.

### How it was caught

By user testing of the Chapters row menu (`Writer` and `Progress`) and tracing `assignmentSceneMarks` through `SceneTitle` and `Row`.

### Rule

Place secondary status, assignment, and count tags in a dedicated metadata line or card footer outside `.truncate` and `line-clamp-*` title wrappers, and render independent states (such as scene progress without an assigned writer) from the union of their underlying maps.

### Enforced by

`apps/web/test/scene-row-menu.dom.test.tsx`, which asserts that progress renders without a writer and that assignment and open-comment tags sit outside the truncated heading in both List and Cards views.

## Portalled context menus inside a virtualised list lost arrow keys to the list behind them

- Date: 2026-11-25

### What happened

React synthetic `keydown` events bubble through the component tree even across DOM portals. Opening a right-click `ContextMenu` mounted inside `VirtualRows` caused the first ArrowDown press in the menu to reach `VirtualRows.onKeyDown`, where the target had no `[role="listitem"]` ancestor, so the list computed index 0 and yanked focus out of the menu back to the first row.

### How it was caught

By auditing keyboard navigation of the Scenes row context menu against `VirtualRows.keyTarget`.

### Rule

A container keyboard handler that manages focus among its children ignores events whose DOM target is not contained within `event.currentTarget` (and ignores non-item descendants when a child overlay owns keys).

### Enforced by

`apps/web/test/scene-row-menu.dom.test.tsx`, which dispatches arrow keys from a portalled menu inside `VirtualRows` and verifies that list focus never moves.

## Overlay scrollbars report zero layout width and were covered by edge-anchored labels

- Date: 2026-11-25

### What happened

The scrolling page indicator (`Page 9 of 291`) computed the scroller's right edge from `clientWidth` and added a 4 px gap. On macOS with overlay scrollbars, `offsetWidth === clientWidth` while the OS paints a 15 px scrollbar thumb inside the right edge during scrolling, so the indicator sat directly on top of the scrollbar thumb and poked past the top edge of long books.

### How it was caught

By visual inspection while scrolling a 291-page book in dark mode.

### Rule

Any floating indicator anchored beside a scroller's inline-end edge reserves overlay scrollbar width (16 px) whenever `offsetWidth - clientLeft - clientWidth === 0`, clamps its vertical coordinate inside the scroller's bounds, and uses overlay tokens (`bg-overlay`, `border-line`, `text-fg`) rather than inverted foreground/background fills.

### Enforced by

`apps/web/test/thumb-label.dom.test.ts`, which verifies overlay scrollbar clearance, classic scrollbar clearance, covering panel clearance, vertical clamping, and overlay tokens.

## Shared origin storage leaked per-tab Tour chrome into companion windows

- Date: 2026-11-25

### What happened

Persisting the active Tour scenario and step in `localStorage` caused multi-window Tour scenarios (`window.open("...?person=...&panels=closed")`) to hydrate the opener's active Tour step inside the companion window and draw a floating Tour bar and ring over the wrong tab. Even moving to `sessionStorage` required suppressing cloned tab storage on `?panels=closed` windows because `window.open` copies the opener's `sessionStorage`.

### How it was caught

By multi-lens code review of the Tour redesign before merge.

### Rule

Per-tab interface session state belongs in `tabStorage` (`sessionStorage`), never origin-wide `localStorage`, and companion windows opened with `?panels=closed` suppress and clear cloned Tour step storage before hydration.

### Enforced by

`apps/web/test/tour-redesign.dom.test.tsx`, which verifies reload restoration via `tabStorage` and asserts that a suppressed `?panels=closed` window clears cloned storage and draws no floating bar.

## A demo reset reloaded a pre-reset document path and dropped the next person on no access

- Date: 2026-11-25

### What happened

Both `useResetting` and `followSeed` called `location.reload()` after a demo reset or server reseed. When a tab had been sitting on a pre-reset script URL (`/s/<id>`), clearing Manent's session redirected to `/choose?next=%2Fs%2F<id>`, so whoever signed in next landed straight on `"You no longer have access"` for a wiped or private script.

### How it was caught

By clicking Reset in the demo bar while on a script and choosing another person after reload.

### Rule

Reloading the app after a demo reset or seed change navigates cleanly to `/` (`reloadAtHome`) whenever the tab is not already on the bare root path, so stale document or project URLs never survive across a reseed.

### Enforced by

`apps/web/test/resetting-screen.dom.test.tsx`, which verifies `reloadAtHome` replaces non-root paths with `/` and reloads only when already on `/`.

## A screen took focus from the open command palette

- Date: 2026-11-21

### What happened

On a slow machine the Library or a script could finish drawing after the person had already opened the command palette. The screen's heading then took focus in the middle of the query, so the rest of what was typed, and the Enter, went to the heading instead. A fast machine never showed it.

### How it was caught

An end-to-end test that picks a theme from the palette failed in Firefox on the Linux and Windows CI runners. It failed locally too once the machine was under full load (6 of 20 runs), and a probe that logged focus and keystrokes showed the heading taking focus mid-query.

### Rule

A screen moves focus on arrival only when nothing above it holds focus: while the palette is open it waits, and takes focus when the palette closes. A test that fails only on CI is run under load before it is called a timing problem, because a slow machine is where a person meets the race.

### Enforced by

`apps/web/test/library.dom.test.tsx`, which draws the Library while the palette is open and expects focus to stay in the palette's field.

## A test typed into a page that could not take keys yet

- Date: 2026-11-21

### What happened

A script's page stays hidden until its fonts have loaded, and a hidden page takes no focus. The end-to-end helper that opens a script resolved as soon as the editor was registered, so on a slow machine it placed the caret while the page was still hidden: focus stayed on the title heading and every key the test typed went to the heading's menu. Tests of Enter, Tab and the element picker failed in Firefox on CI. A person could not meet it, since nobody types into a page they cannot see, but it cost a round of CI repairs.

### How it was caught

By the CI failures, reproduced under load (11 of 180 runs failed before the fix, none of 360 after).

### Rule

A test helper waits for what a person waits for, the page shown and able to take keys, and never for an internal signal that comes earlier, such as a component being registered.

### Enforced by

`e2e/editor/support.ts`, whose open waits until the page is shown, and a test in `e2e/editor/typing.e2e.ts` that holds the font files unanswered and types once the page is drawn in the fallback face.

## Tests that fit in five seconds here ran out of time on slower runners

- Date: 2026-11-21

### What happened

Four tests passed on the machine where they were written and ran past Bun's default limit of five seconds per test on a slower CI runner: two property checks of the editor's pagination and change tracking, a scroll check on a 2,000-page script that took 5.4 seconds, and a check of the demo's phrase banks that re-read every other bank for each one, so its cost grew with the square of the banks' size.

### How it was caught

By the CI runners, each time on a different test.

### Rule

A test whose work is large states its own time limit, sized for a slow machine. Before raising a limit, check that the cost grows as the work does: a check that re-reads everything for every item is fixed, not given more time.

### Enforced by

Nothing yet beyond CI on three systems, `.github/workflows/ci.yml`; no check reads a test's limit against its work.

## A path written with backslashes on Windows broke a build and two tests

- Date: 2026-11-20

### What happened

Three times, code compared or listed paths that held forward slashes on macOS and Linux and backslashes on Windows. The size test lost its exemption for test files, because it split each path on a forward slash. The web build stopped on Windows, because its list of files to precache compared each output path with the build folder joined by a slash, and every file fell outside it. A test of the desktop node's store listed its files with backslashes and no longer matched its expectation.

### How it was caught

By the Windows job of the CI workflow, each time after the change had merged.

### Rule

A path that is compared, listed, stored or turned into a URL is first written with forward slashes; only a call to the file system takes the platform's own form.

### Enforced by

`apps/web/test/sw-manifest.test.ts`, which builds the precache list from backslash paths, and the Windows job in `.github/workflows/ci.yml`.

## Branches that each passed the gate failed it together

- Date: 2026-11-20

### What happened

Phrase banks for the demo's projects were written on separate branches at once, and each branch's check held its bank to its own voice. Merged, eleven lines turned out to stand in two banks, which the check of every bank against the others refuses. The same day a branch that kept the web app's entry chunk under its 150 KB budget, merged onto a `main` that was also under it, came out at 150.50 KB, and `main` was reset to its last passing commit.

### How it was caught

By running `bun run verify` on the merge result before it stayed on `main`.

### Rule

A check over the whole tree, such as uniqueness across files or the size of a bundle, is judged on the merge result, never on a branch alone. Every merge to `main` is followed by the gate, and a merge that fails it is fixed or undone at once.

### Enforced by

`packages/demo/test/banks-all.test.ts` and `apps/web/test/build.test.ts`, run by `bun run verify` after every merge.

## A font-loaded check said yes for a font nobody had declared

- Date: 2026-11-17

### What happened

A guard was meant to stop browser measurements of line wrapping unless the script font had loaded, because a fallback font has other widths and would make every result wrong. It used the browser's font-check call, `document.fonts.check()`. In Chromium, Firefox and WebKit that call answers true for a family with no declaration at all, so a missing stylesheet or a misspelt family name would have passed. A near-miss: the guard never reached `main`.

### How it was caught

By running the guard in all three engines on a page that declared no such font, before any measurement relied on it.

### Rule

To know a font is ready, load each face and inspect what comes back: every face asked for must return a loaded face of that family. A check is run once on an input where it must fail before it is trusted.

### Enforced by

Nothing yet. The browser harness for pagination will carry the guard.

## A cut-off CRDT update can be half applied

- Date: 2026-11-17

### What happened

Applying a truncated update to a bare Yjs document changed the document in 11 of the 79 cut positions tried, instead of refusing the bytes. A client that received a cut-off message could have been left holding part of someone's edit. A near-miss: it never reached `main`.

### How it was caught

By a test written before the code, which cut a real update at every position and applied each prefix.

### Rule

An update is decoded in full before it is applied, and applying it is all or nothing: `applyUpdate` in `@manent/crdt` refuses bytes that do not decode and leaves the document as it was.

### Enforced by

`packages/crdt/test/updates.test.ts` — "any prefix of a real update applies or changes nothing".

## Inserted text took on its neighbour's formatting

- Date: 2026-11-17

### What happened

The CRDT gives inserted text the formatting around it. Text inserted inside a bold or suggested run, by a writer or by a write made on someone's behalf, would silently have joined that run. A near-miss: it never reached `main`.

### How it was caught

A test that pins the library's own behaviour was written before the CRDT writer, and it showed the inheritance.

### Rule

A writer names every attribute in effect at the offset where it inserts, and clears those it does not want, so inserted text carries exactly the marks it was given.

### Enforced by

`packages/crdt/test/writer.test.ts` — "text inserted with no marks inside a suggested run is plain".

## One suggestion written in two forms became two marks

- Date: 2026-11-17

### What happened

Marks that may overlap are stored under a key derived from the mark's attributes. Computed from the attributes as a writer handed them over, a defaulted attribute left out or keys in another order gave a second key for the same suggestion. A merge of two valid documents could then hold two equal marks on one stretch of text, which validation refuses and the loader cannot read. A near-miss: it never reached `main`.

### How it was caught

In code review of the validator, before the CRDT package was written.

### Rule

A key, hash or identity is computed from the canonical form of what it identifies: every declared attribute present, defaults filled in, in the declared order.

### Enforced by

`packages/crdt/test/mapping.test.ts` — "the storage key of a suggestion does not depend on how the mark was written down".

## An attribute stored as an object is rewritten on every keystroke

- Date: 2026-11-17

### What happened

A suggested change to a block was first planned as one attribute holding an object. When the CRDT's ProseMirror binding rewrites a block, it checks each attribute with an identity comparison. An object fails that check every time, so each keystroke in the block would store it afresh under the typist's name and overwrite the author it recorded, which the server has to verify. A near-miss: it never reached `main`.

### How it was caught

By reading the binding's source before the schema was written.

### Rule

Block attributes are scalars; a suggested change is four of them. The cost: each scalar is its own last-writer-wins value, so if two people suggest a change to one block simultaneously, the four values can end up from different people.

### Enforced by

`packages/schema/test/validate.test.ts` — "each kind of damage is named, with its severity" (an object as an attribute's value is refused).

## A test corpus without sentence punctuation never broke a page inside a block

- Date: 2026-11-17

### What happened

The page engine splits speech and action across pages only at the end of a sentence. The generated test corpus had no sentence punctuation, so in 2,414 simulated pages no break fell inside a block, and the path that splits a block across two pages would never have been timed. A near-miss: no measurement had used the corpus yet.

### How it was caught

By simulating pagination over the corpus before the measurements were run.

### Rule

Count the cases a corpus is meant to exercise before trusting it. A count of zero stops the run.

### Enforced by

Nothing yet. The corpus generator's test will count the breaks.

## An import-matching pattern ran across two statements

- Date: 2026-11-17

### What happened

The boundary check finds `import … from` with a regular expression. Its pattern could begin at an earlier statement and run on into the next, so whether an import was for types only was decided from the wrong text. That gave one false report, a correct type import flagged, and one miss, a value import let through. It reached `main` in the check's first version and was fixed in the next commit.

### How it was caught

In code review.

### Rule

A pattern over source text is bounded to one statement, and its test holds both the false report and the miss, written as adjacent statements.

### Enforced by

`tools/test/check-boundaries.test.ts` — "some imports are for types only".

## The fix for a missed match made a false match

- Date: 2026-11-17

### What happened

The boundary check missed `window?.alert` in a pure package, because it expected a dot, a bracket or a parenthesis after a forbidden global. Letting `?` follow as well caught that, and also made the check report an optional parameter or member that merely carries a global's name, such as `document?: Doc`. Known and still open; code in pure packages avoids such names meanwhile.

### How it was caught

In code review of the fix.

### Rule

A pattern fix is tested against what it must newly catch and against what it must still let through.

### Enforced by

`tools/test/check-boundaries.test.ts` — "pure packages touch neither the DOM nor Bun" (the caught case; the false match is not tested yet).

## A typing slip in a budget file made the gate pass

- Date: 2026-11-17

### What happened

The benchmark harness cast its budget file to a type instead of validating it. A misspelt field made the lookup of a budget come back empty, and the verdict for an empty budget was "pass". A row without its hard limit could never fail, and a row that matched no scenario was ignored. A near-miss: it was fixed before the harness reached `main`.

### How it was caught

In code review.

### Rule

Data that drives a gate is validated, its version and fields included, and an entry that matches nothing is a finding, never a pass.

### Enforced by

`bench/test/harness.test.ts` — "a malformed budget file stops the run and names the file and the row".

## Two documents' chunks could be spliced on one socket

- Date: 2026-11-17

### What happened

Large messages travel in chunks tagged with a message ID. Each frame encoder numbered its chunked messages itself, so two encoders sending large messages on one connection could use the same ID, and the receiver would join chunks of two documents into one message. It reached `main` with the first wire format, before any client used it.

### How it was caught

Reproduced in an audit of the wire format before any client existed. The frozen format was reopened once to fix it.

### Rule

Message IDs belong to the connection. Every encoder of a connection draws from one allocator, and a test runs two producers into one consumer.

### Enforced by

`packages/sync-protocol/test/chunking.test.ts` — "two encoders on one connection never share a message ID".

## Containment CSS sent the caret to the end of the document

- Date: 2026-11-17

### What happened

With `content-visibility: auto` on sections of blocks, three engines misbehaved in three ways. In Chromium, an arrow key pressed while the caret's neighbouring sections were not rendered moved the caret hundreds of thousands of characters, to the last section of the document. WebKit moved a selection that code had set inside a section never rendered. In Firefox, explicit `contain` on a section stopped the arrow keys crossing a section boundary. A near-miss: no product code uses sections yet.

### How it was caught

In a throwaway prototype run in the three engines (their test builds, on one operating system), comparing every check with a flat document.

### Rule

The four safeguards of decision 0015, and no explicit `contain` on a section.

### Enforced by

Nothing yet. The editor's browser tests will hold these cases.

## Typing lag came from the interface and whole-document walks, not the editor core

- Date: 2026-11-17

### What happened

Typing lag is easily blamed on the editor core. In this project's prototype, ProseMirror's own share of a keystroke was small: about 1.3 ms of 18 ms in a flat 1,000-page document, the rest being the browser's own editing, style and layout. A near-miss: nothing had yet been optimised in the wrong place.

### How it was caught

By measuring where a keystroke's time goes before optimising anything.

### Rule

Decision 0031: the interface does not render on editor transactions, and a plugin that walks the whole document on a transaction is a defect.

### Enforced by

Nothing yet. The benchmark's typing budget will.

## Containment on every block was slower than none

- Date: 2026-11-17

### What happened

`content-visibility: auto` on each of 25,000 blocks cost more per keystroke than no containment: about 30 ms against 18 ms in a flat 1,000-page document, and scrolling fell to frames of about 49 ms. On wrappers of about 25 blocks it cut the keystroke from about 18 ms to 1.4 ms, about twelve-fold, and a later sweep found about 100 blocks per wrapper faster still at 2,000 pages. Prototype, headless Chromium, one machine. A near-miss: no product code did this.

### How it was caught

By measuring each variant in a throwaway prototype before choosing one.

### Rule

Contain groups of about 100 blocks, never single blocks.

### Enforced by

Nothing yet.

## A decoration at the document root is paid for on every keystroke

- Date: 2026-11-17

### What happened

ProseMirror maps the decorations of a set on every transaction. A stand-in for pagination that put a break widget for every page in the root set cost ProseMirror about 1.8 ms per keystroke at 120 pages and 58 ms at 1,000, with the CPU throttled four times. One node decoration per section, setting its height, cost about 8 ms per keystroke at 2,000 sections. Prototypes, one machine. A near-miss: no product code did this.

### How it was caught

In throwaway prototypes that measured each placement before pagination was designed.

### Rule

Decorations live inside sections, in per-section sets, never in one set at the root. A section's height is set by its node view.

### Enforced by

Nothing yet.

## A pattern literal can blind a text scanner

- Date: 2026-11-17

### What happened

The boundary check masks comments and strings before it looks for imports, and it does not understand regular-expression literals. A literal holding a quote, a backtick or the two characters that open a block comment can make it read the rest of the file as a string or a comment and blank it, so the imports below are never checked. A limit of how the check reads source, found before it hid a violation.

### How it was caught

In code review of the check.

### Rule

Build such a pattern with `new RegExp("…")`, never as a literal.

### Enforced by

Nothing yet. The limit is stated at the top of `tools/source-scan.ts`.

## A script named after a built-in command replaces it

- Date: 2026-11-17

### What happened

Bun runs a package script in place of its own command when the two share a name. Scripts called `check` or `fmt` would have made `bun check` and `bun fmt` run those scripts instead of Bun's own type checker and formatter. A near-miss: the scripts never had those names.

### How it was caught

Noticed while the scripts were named.

### Rule

A script never takes the name of a command of the tool that runs it. The gate is `verify`, and its steps are `typecheck` and `format`.

### Enforced by

Nothing yet.

## A duration written as a string was refused

- Date: 2026-11-17

### What happened

The minimum release age written as `"3d"` was refused by an earlier release of the package manager. Had it been written that way here, an install with that release would have stopped. A near-miss: the setting was written as a number from the start.

### How it was caught

By writing the setting in integer seconds before the first install; `tools/test/workspace.test.ts` pins it.

### Rule

Durations in configuration are integer seconds: `minimumReleaseAge = 259200` in `bunfig.toml`.

### Enforced by

`tools/test/workspace.test.ts` — "minimumReleaseAge is three days in integer seconds".

## A version chosen on paper was too new to install

- Date: 2026-11-17

### What happened

Three versions named while the work was planned were less than three days old when it started, and the installer refused them under the project's own release-age rule. An older patch release of each was used instead. A near-miss: the refusal came before anything depended on the newer versions.

### How it was caught

By trying the install under the rule before the work started.

### Rule

A version is pinned only after an install under the rule succeeds, and the version that install chose is the one written down.

### Enforced by

Nothing yet.

## A check that names what is private is itself the leak

- Date: 2026-11-17

### What happened

The first idea for keeping private folders out of the repository was a check that listed them by name. That list, in a tracked file, would have published the very names it was meant to hide; the same holds for an ignore file or a lint configuration that names them. A near-miss: no such list was written.

### How it was caught

While the check was being designed.

### Rule

An allow-list for paths (decision 0002). Private words are read from the maintainer's machine, never from a tracked file.

### Enforced by

`tools/test/check-tracked.test.ts` — "only the public tree may be tracked".

## A timing taken on a busy machine is not a measurement

- Date: 2026-11-17

### What happened

While other work ran, the machine's load stood at the limit agreed for timed runs, and a timing harness adds load of its own: a browser under CPU throttling, or a container on two cores, can push the load over the limit by itself. A row timed under such load looks like a real result. A near-miss: no timed run had been made yet.

### How it was caught

By reading the machine's load before the first timed run, and in review of how the runs would be timed.

### Rule

A timed run records the machine's load, a run above the limit is void, and a check that could not run is reported as not run, never as passed.

### Enforced by

Nothing yet. The benchmark harness does not record load yet.

## A check that read Markdown as plain text misread tables and code samples

- Date: 2026-11-17

### What happened

While the check of the public records was being written, a table header that it matched as plain text stopped matching once the formatter padded the table's cells, and a link shown inside a code span, as an example, was reported as a link to a missing file. A near-miss: both were found before the check was committed.

### How it was caught

By running the check on documents that had been through the formatter, before committing it.

### Rule

Compare table cells, not lines, and ignore structure inside code spans and fenced blocks.

### Enforced by

`tools/test/check-records.test.ts` — "link syntax inside code is not a link".
