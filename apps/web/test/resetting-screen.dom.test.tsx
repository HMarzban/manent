import { withDom } from "@manent/testkit/dom";
import { createValue } from "@manent/ui";
import type { StatusFacts } from "@manent/ui";
import { afterEach, expect, spyOn, test } from "bun:test";
import { act } from "react";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";
import type { Root } from "react-dom/client";
import type { ControlState } from "../src/api.ts";
import {
  ResettingScreen,
  reloadAtHome,
  resetProgressPercent,
  useResetting,
} from "../src/demo/resetting-screen.tsx";
import { EnvironmentProvider } from "../src/services/context.tsx";
import { tabLocalSave } from "../src/services/sync/close-guard.ts";
import { createShellDom } from "../src/shell/regions.tsx";
import {
  createClock,
  testEnvironment,
  testServices,
} from "./services.fixtures.ts";

withDom();

let mounted: Root | null = null;
afterEach(() => {
  act(() => mounted?.unmount());
  mounted = null;
  document.body.replaceChildren();
});

function ResetProbe(props: {
  state: ControlState | null;
  seedId: string | null;
  onReload: () => void;
}): ReactNode {
  const { resetting, reseeded } = useResetting(
    props.state,
    props.seedId,
    props.onReload,
  );
  return (
    <div data-resetting={String(resetting)} data-reseeded={String(reseeded)}>
      {resetting ? <ResettingScreen reseeded={reseeded} /> : null}
    </div>
  );
}

test("reload at home replaces non-home paths with / and reloads cleanly when already on /", () => {
  const calls: string[] = [];
  const fake = (pathname: string, search = "", hash = "") => ({
    pathname,
    search,
    hash,
    reload: () => calls.push("reload"),
    replace: (url: string) => calls.push(`replace:${url}`),
  });

  reloadAtHome(fake("/s/old-doc-id"));
  reloadAtHome(fake("/", "?person=sam"));
  reloadAtHome(fake("/", "", "#scene-1"));
  reloadAtHome(fake("/"));

  expect(calls).toEqual(["replace:/", "replace:/", "replace:/", "reload"]);
});

test("reset progress rises smoothly towards 92% while resetting and reaches 100% once reseeded", () => {
  expect([
    resetProgressPercent(0, false),
    resetProgressPercent(6_000, false),
    resetProgressPercent(24_000, false),
    resetProgressPercent(120_000, false),
    resetProgressPercent(2_000, true),
  ]).toEqual([8, 41, 81, 92, 100]);
});

test("the resetting screen focuses its heading, advances its progress bar and navigates home once a new seed arrives", async () => {
  const clock = createClock();
  const environment = testEnvironment({
    now: clock.now,
    schedule: clock.schedule,
    dom: createShellDom(document),
  });
  const reloads: number[] = [];
  const container = document.createElement("div");
  document.body.append(container);
  mounted = createRoot(container);

  const draw = (state: ControlState | null, seedId: string | null) =>
    act(async () =>
      mounted?.render(
        <EnvironmentProvider environment={environment}>
          <ResetProbe
            state={state}
            seedId={seedId}
            onReload={() => reloads.push(reloads.length)}
          />
        </EnvironmentProvider>,
      ),
    );

  await draw("resetting", "seed-1");
  const heading = container.querySelector("h1");
  expect(heading?.textContent).toBe("Resetting the demo…");
  expect(document.activeElement).toBe(heading);

  const bar = container.querySelector<HTMLElement>("[role='progressbar']");
  expect(bar?.getAttribute("aria-label")).toBe("Resetting the demo…");
  expect(bar?.getAttribute("aria-valuenow")).toBe("8");

  act(() => clock.advance(6_000));
  expect(bar?.getAttribute("aria-valuenow")).toBe("41");
  expect(reloads).toEqual([]);

  // Same seed while running does not reload early
  await draw("running", "seed-1");
  expect(reloads).toEqual([]);

  // New seed snaps progress to 100% and triggers reloadAtHome
  await draw("running", "seed-2");
  expect(bar?.getAttribute("aria-valuenow")).toBe("100");
  expect(reloads).toEqual([0]);
});

test("a failed or unreachable reset ends the resetting screen without reloading", async () => {
  const clock = createClock();
  const environment = testEnvironment({
    now: clock.now,
    schedule: clock.schedule,
    dom: createShellDom(document),
  });
  const reloads: number[] = [];
  const container = document.createElement("div");
  document.body.append(container);
  mounted = createRoot(container);

  const draw = (state: ControlState | null, seedId: string | null) =>
    act(async () =>
      mounted?.render(
        <EnvironmentProvider environment={environment}>
          <ResetProbe
            state={state}
            seedId={seedId}
            onReload={() => reloads.push(reloads.length)}
          />
        </EnvironmentProvider>,
      ),
    );

  await draw("resetting", "seed-1");
  expect(container.querySelector("[data-resetting='true']")).not.toBe(null);

  await draw("failed", "seed-1");
  expect(container.querySelector("[data-resetting='false']")).not.toBe(null);
  expect(reloads).toEqual([]);
});

function resetAnswers(
  environment = testEnvironment({ dom: createShellDom(document) }),
) {
  let reloads = 0;
  const container = document.createElement("div");
  document.body.append(container);
  mounted = createRoot(container);
  const now = () => {
    const probe = container.querySelector<HTMLElement>("[data-resetting]")!;
    return {
      resetting: probe.dataset.resetting === "true",
      reseeded: probe.dataset.reseeded === "true",
      reloads,
    };
  };
  const draw = async (state: ControlState | null, seedId: string | null) => {
    await act(async () =>
      mounted?.render(
        <EnvironmentProvider environment={environment}>
          <ResetProbe
            state={state}
            seedId={seedId}
            onReload={() => reloads++}
          />
        </EnvironmentProvider>,
      ),
    );
    return now();
  };
  return Object.assign(draw, { now });
}

test("a new seed hides the old desk even when the control misses the reset", async () => {
  const draw = resetAnswers();
  await draw("running", "seed-1");
  expect(await draw("running", "seed-2")).toEqual({
    resetting: true,
    reseeded: true,
    reloads: 1,
  });
});

test("a late reset status cannot take the new seed as the one to replace", async () => {
  const draw = resetAnswers();
  await draw("running", "seed-1");
  await draw("running", "seed-2");
  await draw("resetting", "seed-2");
  expect(await draw("running", "seed-2")).toEqual({
    resetting: true,
    reseeded: true,
    reloads: 1,
  });
});

test("the first reset status and the new seed can arrive together", async () => {
  const draw = resetAnswers();
  await draw("running", "seed-1");
  expect(await draw("resetting", "seed-2")).toEqual({
    resetting: true,
    reseeded: true,
    reloads: 1,
  });
});

test("an unavailable control or missing seed cannot confirm a reset", async () => {
  const draw = resetAnswers();
  const idle = { resetting: false, reseeded: false, reloads: 0 };
  expect(await draw(null, null)).toEqual(idle);
  expect(await draw("running", "seed-1")).toEqual(idle);
  expect(await draw("running", null)).toEqual(idle);
  await draw("resetting", "seed-1");
  expect(await draw("unreachable", "seed-1")).toEqual(idle);
  expect(await draw("running", "seed-1")).toEqual(idle);
  await draw("resetting", "seed-1");
  expect(await draw("running", "   ")).toEqual({
    resetting: true,
    reseeded: false,
    reloads: 0,
  });
});

const OPEN = { resetting: false, reseeded: false, reloads: 0 };
const RELOADING = { resetting: true, reseeded: true, reloads: 1 };

function writer(
  environment: ReturnType<typeof testEnvironment>,
  userId: string,
) {
  const services = testServices({ environment, userId });
  const device = createValue<StatusFacts["device"]>("saving");
  services.closing.localSave = device;
  return { services, device };
}

test("reset and worker updates share a single tab save listener", () => {
  const people = testEnvironment().personServices;
  const subscribe = spyOn(people, "subscribe");
  try {
    const saves = tabLocalSave(people);
    expect(tabLocalSave(people)).toBe(saves);
    expect(subscribe).toHaveBeenCalledTimes(1);
  } finally {
    subscribe.mockRestore();
  }
});

test("the editor stays available to recover a local write until it is saved", async () => {
  const environment = testEnvironment({ dom: createShellDom(document) });
  const { services, device } = writer(environment, "you");
  try {
    environment.personServices.set(services);
    const draw = resetAnswers(environment);
    await draw("running", "seed-1");
    expect(await draw("resetting", "seed-1")).toEqual(OPEN);
    expect(await draw("running", "seed-2")).toEqual(OPEN);
    act(() => device.set("failing"));
    expect(draw.now()).toEqual(OPEN);
    act(() => device.set("saving"));
    expect(draw.now()).toEqual(OPEN);
    act(() => device.set("ok"));
    expect(draw.now()).toEqual(RELOADING);
    expect(await draw("running", "seed-2")).toEqual(RELOADING);
  } finally {
    environment.personServices.set(null);
    services.dispose();
  }
});

test("a missed reset waits for both the previous writer and the new one", async () => {
  const environment = testEnvironment({ dom: createShellDom(document) });
  const people = environment.personServices;
  const tab = tabLocalSave(people);
  const old = writer(environment, "you");
  const current = writer(environment, "sam");
  try {
    people.set(old.services);
    people.set(null);
    expect(tab.get()).toBe("saving");
    const draw = resetAnswers(environment);
    await draw("running", "seed-1");
    expect(await draw("running", "seed-2")).toEqual(OPEN);
    act(() => old.device.set("failing"));
    act(() => people.set(current.services));
    expect(tab.get()).toBe("failing");
    expect(draw.now()).toEqual(OPEN);
    act(() => old.device.set("ok"));
    expect(tab.get()).toBe("saving");
    expect(draw.now()).toEqual(OPEN);
    act(() => current.device.set("ok"));
    expect(draw.now()).toEqual(RELOADING);
  } finally {
    people.set(null);
    old.services.dispose();
    current.services.dispose();
  }
});

test("a deferred reload still needs a confirmed seed when the write finishes", async () => {
  const environment = testEnvironment({ dom: createShellDom(document) });
  const { services, device } = writer(environment, "you");
  try {
    environment.personServices.set(services);
    const draw = resetAnswers(environment);
    await draw("running", "seed-1");
    expect(await draw("running", "seed-2")).toEqual(OPEN);
    expect(await draw(null, null)).toEqual(OPEN);
    act(() => device.set("ok"));
    expect(draw.now()).toEqual(OPEN);
    expect(await draw("running", " ")).toEqual(OPEN);
    expect(await draw("unreachable", "seed-2")).toEqual(OPEN);
    expect(await draw("running", "seed-2")).toEqual(RELOADING);
  } finally {
    environment.personServices.set(null);
    services.dispose();
  }
});
