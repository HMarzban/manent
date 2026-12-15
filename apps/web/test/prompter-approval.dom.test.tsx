import { withDom } from "@manent/testkit/dom";
import type { RundownJSON, RundownRowJSON } from "@manent/schema";
import type { RundownForExport } from "@manent/formats";
import type { PrompterHandle, PrompterStatus } from "@manent/sync-client";
import {
  CommandsProvider,
  SettingsProvider,
  TooltipProvider,
} from "@manent/ui";
import { afterEach, expect, test } from "bun:test";
import { act } from "react";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";
import type { Root } from "react-dom/client";
import { postPrompterApproval } from "../src/prompter/approval-http.ts";
import {
  PrompterCell,
  ReadOnlyPrompterStatus,
} from "../src/prompter/prompter-cell.tsx";
import { usePrompterRuntime } from "../src/prompter/prompter-session.ts";
import { DetailsApproval } from "../src/rundown/details-approval.tsx";
import { DetailsTimingCard } from "../src/rundown/details-timing-card.tsx";
import { buildRundownClock } from "../src/rundown/rundown-access.ts";
import { RundownFooterBar } from "../src/rundown/rundown-footer-bar.tsx";
import { setRundownView } from "../src/rundown/rundown-view-store.ts";
import type { RundownViewState } from "../src/rundown/rundown-view-store.ts";
import {
  settledApprovedBlocks,
  unapprovedCount,
  withApprovedText,
} from "../src/rundown/send/approved-text.ts";
import { buildRundownForExport } from "../src/rundown/send/rundown-export-model.ts";
import {
  EnvironmentProvider,
  ServicesProvider,
} from "../src/services/context.tsx";
import { writePerson } from "../src/session.ts";
import { bindGuard } from "../src/state/guard.ts";
import {
  MemoryStorage,
  createClock,
  testEnvironment,
  testServices,
} from "./services.fixtures.ts";

withDom();

const RUNDOWN_ID = "00000000-0000-4000-8000-000000000401";
const APPROVED_AT = new Date(2026, 10, 18, 18, 5, 0).getTime();
const originalFetch = globalThis.fetch;
let mounted: Root | null = null;

afterEach(() => {
  act(() => mounted?.unmount());
  mounted = null;
  globalThis.fetch = originalFetch;
  setRundownView(RUNDOWN_ID, null);
  document.body.replaceChildren();
});

function storyRow(
  n: number,
  title: string,
  state: "on" | "changed" | null,
): RundownRowJSON {
  return {
    id: `00000000-0000-4000-8000-00000000050${n}`,
    order: `a${n}`,
    kind: "script",
    docId: `00000000-0000-4000-8000-00000000060${n}`,
    blockId: null,
    unnumbered: false,
    durationMs: 30_000,
    cells: {
      story: { value: title, userId: "ana", setAt: 1, previous: null },
    },
    prompter:
      state === null
        ? null
        : {
            state,
            sentAt: APPROVED_AT,
            versionId: "v-1",
            sentByUserId: "noor",
          },
  };
}

const ROWS = [
  storyRow(1, "Harbour fire", "on"),
  storyRow(2, "Bus lanes", "changed"),
  storyRow(3, "Night market", null),
];

function rundownOf(approvalRequired: boolean): RundownJSON {
  return {
    rundown: {
      airDate: "2026-11-18",
      airAt: null,
      windowLeadMs: 3_600_000,
      targetMs: null,
    },
    columns: ["number", "story", "prompter"],
    rows: ROWS,
    ...(approvalRequired ? { approvalRequired: true as const } : {}),
  };
}

function viewOf(approvalRequired: boolean): RundownViewState {
  return {
    ready: true,
    rundown: rundownOf(approvalRequired),
    clock: null,
    onDevice: new Set(),
    access: "edit",
    people: [{ userId: "noor", name: "Noor" }],
    projectTitle: null,
    activeCell: null,
    selectedRowIds: new Set(),
    editingCell: false,
  };
}

const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

/** A server that lets the person hold `capabilities` and answers the approval and send requests with `answer`. */
function serve(
  capabilities: readonly string[],
  answer: () => Response = () => json({}, 404),
): { readonly url: string; readonly body: unknown }[] {
  const posts: { readonly url: string; readonly body: unknown }[] = [];
  globalThis.fetch = (async (url: string, init?: RequestInit) => {
    if (url === "/api/docs/describe") return json({ capabilities });
    if (url === "/api/prompter/approval" || url === "/api/prompter/send") {
      posts.push({ url, body: JSON.parse(String(init?.body)) });
      return answer();
    }
    return json({ operator: null, scroll: null, serverTime: APPROVED_AT });
  }) as unknown as typeof fetch;
  return posts;
}

const settle = (): Promise<void> =>
  act(async () => {
    for (let i = 0; i < 12; i += 1) await Promise.resolve();
  });

async function show(
  content: ReactNode,
  online = true,
): Promise<{
  readonly host: HTMLElement;
  readonly clock: ReturnType<typeof createClock>;
  readonly services: ReturnType<typeof testServices>;
  rerender(next: ReactNode): void;
}> {
  const tabStorage = new MemoryStorage();
  writePerson(tabStorage, { userId: "ana", name: "Ana", token: "tok" });
  const clock = createClock(APPROVED_AT);
  const environment = testEnvironment({
    tabStorage,
    online: () => online,
    now: clock.now,
    schedule: clock.schedule,
  });
  bindGuard(environment.guard);
  const services = testServices({ userId: "ana", environment });
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  mounted = root;
  const rerender = (next: ReactNode): void =>
    act(() =>
      root.render(
        <EnvironmentProvider environment={environment}>
          <ServicesProvider services={services}>
            <SettingsProvider store={services.settings}>
              <CommandsProvider
                service={services.commands}
                resolved={services.resolved}
                platform="mac"
              >
                <TooltipProvider>{next}</TooltipProvider>
              </CommandsProvider>
            </SettingsProvider>
          </ServicesProvider>
        </EnvironmentProvider>,
      ),
    );
  rerender(content);
  await settle();
  return { host, clock, services, rerender };
}

/** The Prompter column, over a runtime that follows `view` as the rundown screen does. */
function Cells(props: { readonly view: RundownViewState }): ReactNode {
  usePrompterRuntime(RUNDOWN_ID, { view: props.view, beside: null });
  return ROWS.map((row) => (
    <div key={row.id} data-row={row.id}>
      <PrompterCell rundownId={RUNDOWN_ID} rowId={row.id} />
    </div>
  ));
}

const rowTexts = (host: HTMLElement): string[] =>
  [...host.querySelectorAll("[data-row]")].map((row) => row.textContent ?? "");

test("each row says whether it is approved, by whom and when, and offers Approve", async () => {
  serve(["send_to_prompter"]);
  const view = viewOf(true);
  setRundownView(RUNDOWN_ID, view);
  const { host } = await show(<Cells view={view} />);

  expect(rowTexts(host)).toEqual([
    "ApprovedApproved by Noor at 18:05:00",
    "Changed since approvalThe prompter still shows the approved text. Approved by Noor at 18:05:00Approve",
    "Not approvedApprove",
  ]);
  expect(
    [...host.querySelectorAll("button")].map((button) =>
      button.getAttribute("aria-label"),
    ),
  ).toEqual([
    "Approve Bus lanes for the prompter",
    "Approve Night market for the prompter",
  ]);
});

test("a rundown that needs no approval keeps the words for sending", async () => {
  serve(["send_to_prompter"]);
  const view = viewOf(false);
  setRundownView(RUNDOWN_ID, view);
  const { host } = await show(<Cells view={view} />);

  expect(rowTexts(host)).toEqual([
    "On prompter",
    "Changed — not on prompterSend",
    "Changed — not on prompterSend",
  ]);
});

test("someone who may not send sees the approval states and no Approve", async () => {
  serve(["edit_rundowns"]);
  const view = viewOf(true);
  setRundownView(RUNDOWN_ID, view);
  const { host } = await show(<Cells view={view} />);

  expect(host.querySelectorAll("button")).toHaveLength(0);
  expect(rowTexts(host)[2]).toBe("Not approved");
});

test("a reader sees the same approval states", async () => {
  serve([]);
  setRundownView(RUNDOWN_ID, viewOf(true));
  const { host } = await show(
    ROWS.map((row) => (
      <div key={row.id} data-row={row.id}>
        <ReadOnlyPrompterStatus rundownId={RUNDOWN_ID} row={row} online />
      </div>
    )),
  );

  expect(rowTexts(host)).toEqual([
    "ApprovedApproved by Noor at 18:05:00",
    "Changed since approvalThe prompter still shows the approved text. Approved by Noor at 18:05:00",
    "Not approved",
  ]);
});

test("Approve sends the row and says it is approved and on the prompter", async () => {
  const row = ROWS[2]!;
  const posts = serve(["send_to_prompter"], () =>
    json({
      rowId: row.id,
      storyId: row.docId,
      versionId: "v-2",
      sentAt: APPROVED_AT,
      senderUserId: "ana",
    }),
  );
  const view = viewOf(true);
  setRundownView(RUNDOWN_ID, view);
  const { host, services } = await show(<Cells view={view} />);
  const pushed: string[] = [];
  const push = services.messages.push.bind(services.messages);
  services.messages.push = (message) => {
    pushed.push(message.text);
    push(message);
  };

  act(() => [...host.querySelectorAll("button")].at(-1)!.click());
  await settle();

  expect(posts.map(({ url }) => url)).toEqual(["/api/prompter/send"]);
  expect(posts[0]!.body).toMatchObject({ docId: RUNDOWN_ID, rowId: row.id });
  expect(pushed).toEqual(["Night market approved, on prompter 18:05:00"]);
});

test("the footer and the timing card count the stories that need approval", async () => {
  serve([]);
  const rundown = rundownOf(true);
  const clock = buildRundownClock(rundown, () => null);
  const { host } = await show(
    <>
      <RundownFooterBar
        readOnly
        hasRows
        approvalRequired
        clock={clock}
        rows={ROWS}
      />
      <DetailsTimingCard
        approvalRequired
        clock={clock}
        fields={rundown.rundown}
        rows={ROWS}
        nowMs={APPROVED_AT}
      />
    </>,
  );
  expect(host.textContent?.match(/2 stories need approval/g)).toEqual([
    "2 stories need approval",
    "2 stories need approval",
  ]);
});

const approvalSwitch = (host: HTMLElement): HTMLElement =>
  host.querySelector<HTMLElement>('[role="switch"]')!;

test("the Details switch asks the server and stays where it was put until the rundown says the same", async () => {
  const posts = serve(["edit_rundowns", "send_to_prompter"], () =>
    json({ required: true }),
  );
  const { host, rerender } = await show(
    <DetailsApproval docId={RUNDOWN_ID} required={false} canEdit />,
  );
  expect(approvalSwitch(host).getAttribute("aria-checked")).toBe("false");
  expect(host.textContent).toContain(
    "Turning this on takes stories that were sent automatically off the prompter until they are approved.",
  );

  act(() => approvalSwitch(host).click());
  await settle();
  expect(posts).toEqual([
    {
      url: "/api/prompter/approval",
      body: { docId: RUNDOWN_ID, required: true },
    },
  ]);
  expect(approvalSwitch(host).getAttribute("aria-checked")).toBe("true");

  rerender(<DetailsApproval docId={RUNDOWN_ID} required canEdit />);
  rerender(<DetailsApproval docId={RUNDOWN_ID} required={false} canEdit />);
  expect(approvalSwitch(host).getAttribute("aria-checked")).toBe("false");
});

test("the Details switch lets go of a change the rundown never shows", async () => {
  serve(["edit_rundowns", "send_to_prompter"], () => json({ required: true }));
  const { host, clock } = await show(
    <DetailsApproval docId={RUNDOWN_ID} required={false} canEdit />,
  );
  act(() => approvalSwitch(host).click());
  await settle();
  act(() => clock.advance(5_000));
  expect(approvalSwitch(host).getAttribute("aria-checked")).toBe("false");
});

test("a change refused while on air goes back and says why", async () => {
  serve(["edit_rundowns", "send_to_prompter"], () =>
    json({ error: "in_air_window" }, 409),
  );
  const { host } = await show(
    <DetailsApproval docId={RUNDOWN_ID} required canEdit />,
  );
  act(() => approvalSwitch(host).click());
  await settle();

  expect(approvalSwitch(host).getAttribute("aria-checked")).toBe("true");
  expect(host.querySelector('[role="alert"]')?.textContent).toBe(
    "Couldn't change this: the air window is open.",
  );
});

test("someone who may not change the rule reads it while it is on, and sees nothing while it is off", async () => {
  serve(["edit_rundowns"]);
  const { host, rerender } = await show(
    <DetailsApproval docId={RUNDOWN_ID} required canEdit />,
  );
  expect(approvalSwitch(host).hasAttribute("data-disabled")).toBe(true);
  expect(host.textContent).toContain(
    "Changing this needs access to edit the rundown and to send to the prompter.",
  );
  rerender(<DetailsApproval docId={RUNDOWN_ID} required={false} canEdit />);
  expect(host.textContent).toBe("");
});

test("without a connection the switch cannot be used and says what it needs", async () => {
  serve(["edit_rundowns", "send_to_prompter"]);
  const { host } = await show(
    <DetailsApproval docId={RUNDOWN_ID} required canEdit />,
    false,
  );
  expect(approvalSwitch(host).hasAttribute("data-disabled")).toBe(true);
  expect(host.textContent).toContain("Changing this needs a connection.");
});

test("an approval change that gets no usable answer is told apart from a refusal", async () => {
  const request = { docId: RUNDOWN_ID, required: true };
  const answered = (answer: () => Promise<Response>) =>
    postPrompterApproval(request, null, answer as unknown as typeof fetch);
  expect(
    await Promise.all([
      answered(async () => json({ required: true })),
      answered(async () => json({ error: "forbidden" }, 403)),
      answered(async () => new Response("down", { status: 502 })),
      answered(() => Promise.reject(new TypeError("offline"))),
    ]),
  ).toEqual([
    { ok: true },
    { ok: false, code: "forbidden" },
    { ok: false, code: "other" },
    { ok: false, code: "other" },
  ]);
});

const deviceStory = (title: string) => ({
  title,
  blocks: [{ type: "block" as const, content: [] }],
  pages: { pages: [] } as never,
});

function exported(approvalRequired: boolean): RundownForExport {
  const rundown = rundownOf(approvalRequired);
  return buildRundownForExport({
    title: "Evening News",
    rundown,
    clock: buildRundownClock(rundown, () => null),
    rows: rundown.rows,
    allColumns: rundown.columns,
    titleColumn: "story",
    stories: new Map(ROWS.map((row) => [row.docId!, deviceStory(row.id)])),
    missingDocIds: new Set(),
  });
}

test("a printed rundown says which stories are approved", () => {
  expect(exported(true).rows.map((row) => row.cells.prompter)).toEqual([
    "Approved",
    "Changed since approval",
    "Not approved",
  ]);
  expect(exported(false).rows.map((row) => row.cells.prompter)).toEqual([
    "On prompter",
    "Changed — not on prompter",
    "—",
  ]);
});

const spoken = (text: string) => [
  {
    type: "block" as const,
    attrs: { type: "dialogue" },
    content: [{ type: "text" as const, text }],
  },
];

test("prompter text holds the approved words and leaves out what was never approved", () => {
  const approved = new Map([
    [ROWS[0]!.id, spoken("The fire is out.")],
    [ROWS[1]!.id, spoken("Buses run as before.")],
  ]);
  const result = withApprovedText(exported(true), ROWS, approved);
  expect(result.rows.map((row) => row.story?.blocks ?? null)).toEqual([
    spoken("The fire is out."),
    spoken("Buses run as before."),
    null,
  ]);
  expect(unapprovedCount(ROWS)).toBe(1);
});

function feedHandle(first: PrompterStatus["feed"]): {
  readonly handle: PrompterHandle;
  readonly closed: () => number;
  become(feed: PrompterStatus["feed"]): void;
} {
  let status: PrompterStatus = { feed: first, lastReceivedAt: null };
  let closed = 0;
  const listeners = new Set<() => void>();
  return {
    handle: {
      runOrder: { get: () => [], subscribe: () => () => {} },
      stories: {
        get: () => new Map([[ROWS[0]!.id, spoken("The fire is out.")]]),
        subscribe: () => () => {},
      },
      status: {
        get: () => status,
        subscribe: (listener) => {
          const notify = (): void => listener(status);
          listeners.add(notify);
          return () => listeners.delete(notify);
        },
      },
      close: () => {
        closed += 1;
      },
    },
    closed: () => closed,
    become: (feed) => {
      status = { feed, lastReceivedAt: null };
      for (const notify of listeners) notify();
    },
  };
}

test("the approved text waits for the prompter feed, and a refused or silent feed gives none", async () => {
  const live = feedHandle("waiting");
  const reading = settledApprovedBlocks(live.handle, () => () => {});
  live.become("live");
  expect(await reading).toEqual(
    new Map([[ROWS[0]!.id, spoken("The fire is out.")]]),
  );
  live.become("live");
  expect(live.closed()).toBe(1);

  const refused = feedHandle("refused");
  expect(await settledApprovedBlocks(refused.handle, () => () => {})).toBe(
    null,
  );

  const clock = createClock();
  const silent = feedHandle("waiting");
  const waiting = settledApprovedBlocks(silent.handle, clock.schedule);
  clock.advance(8_000);
  expect(await waiting).toBe(null);
  expect([refused.closed(), silent.closed()]).toEqual([1, 1]);
});
