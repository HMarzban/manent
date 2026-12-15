import { expect, test } from "bun:test";
import { EventEmitter } from "node:events";
import type { Page } from "@playwright/test";
import { expectNoRuntimeErrors, trackErrors } from "../support/showcase.ts";

const line = "Failed to load resource: Could not connect to server";
const known = "Failed to load resource: Could not connect to the server";

function fixture() {
  const page = new EventEmitter();
  const errors = trackErrors(page as unknown as Page);
  const send = (text: string, type = "error") =>
    page.emit("console", { type: () => type, text: () => text });
  return { page, errors, send, check: () => expectNoRuntimeErrors(errors) };
}

for (const during of [0, 1, 3]) {
  test(`all three WebKit messages fail with ${during} inside the marked stop`, () => {
    const { errors, send, check } = fixture();
    if (during !== 3) send(line);
    errors.setServerStopped(true);
    for (let i = 0; i < during; i++) send(line);
    errors.setServerStopped(false);
    for (let i = during + 1; i < 3; i++) send(line);
    expect(errors.consoleErrors).toEqual([line, line, line]);
    expect(check).toThrow(
      `Console errors relative to the marked server stop — ${during} inside, ${3 - during} outside`,
    );
    expect(check).toThrow(line);
  });
}

test("the existing wording is accepted only within the marked stop", () => {
  const { errors, send, check } = fixture();
  errors.setServerStopped(true);
  send(known);
  send(line, "info");
  errors.setServerStopped(false);
  expect(errors.consoleErrors).toEqual([]);
  check();
  send(known);
  expect(errors.consoleErrors).toEqual([known]);
  expect(check).toThrow("0 inside, 1 outside");
});

test("a page exception and an HTTP refusal each still fail independently", () => {
  const one = fixture();
  one.page.emit("pageerror", new Error("synthetic exception"));
  expect(one.errors.pageErrors).toEqual(["Error: synthetic exception"]);
  expect(one.check).toThrow("synthetic exception");
  const two = fixture();
  two.page.emit("response", {
    status: () => 503,
    request: () => ({ method: () => "GET", postData: () => null }),
    url: () => "synthetic",
  });
  expect(two.errors.failedResponses).toEqual(["503 GET synthetic"]);
  expect(two.check).toThrow("503 GET synthetic");
});
