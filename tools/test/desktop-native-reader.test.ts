import { expect, test } from "bun:test";
import { observeNativeReader } from "../desktop/native-reader.ts";
import { checkReaderVersion } from "../desktop/reader.ts";

test("the installed reader distinguishes an older build from an unrecognised page without exposing its contents", () => {
  expect(checkReaderVersion("0.1.2", "0.1.2", "write")).toBeUndefined();
  expect(() => checkReaderVersion("0.1.2", "0.1.1", "read")).toThrow(
    "expected version 0.1.2 during read, observed 0.1.1",
  );
  for (const actual of [null, "0.1.1 /private/profile", "1.2.3\nsecret"])
    expect(() => checkReaderVersion("0.1.2", actual, "write")).toThrow(
      /^expected version 0\.1\.2 during write, observed no valid version$/,
    );
});

const install = {
  root: "/sample/Manent",
  resources: "/sample/Manent/Resources",
};
const node = { pid: 81, startedAt: 321 };
const radios = ["English", "العربية", "فارسی", "Français", "Español"].map(
  (name) => ({
    role: "RadioButton" as const,
    name,
    selected: name === "English",
    focusable: true,
  }),
);
const start = {
  role: "Button" as const,
  name: "Start in a clean workspace",
  selected: null,
  focusable: true,
};
const observe = (rows: unknown[]) =>
  observeNativeReader(install, node, async () => ({
    code: 0,
    stdout: JSON.stringify(rows),
  }));

test("native reader recognises five named radios, one selection and a focusable start button", async () => {
  const matches = [...radios, start];
  expect(await observe(matches)).toEqual({
    available: true,
    reason: "observed",
    matches,
  });
  const french = radios.map((row) => ({
    ...row,
    selected: row.name === "Français",
  }));
  const bouton = { ...start, name: "Démarrer dans un espace vierge" };
  expect(await observe([...french, bouton])).toEqual({
    available: true,
    reason: "observed",
    matches: [...french, bouton],
  });
});

test("only the exact role and name pairs and inspected booleans can enter the report", async () => {
  expect(
    await observe([
      {
        ...radios[0],
        name: "English",
        path: "/sample/secret",
        pid: 81,
        command: "--token",
      },
      { ...radios[1], role: "Button" },
      { ...radios[2], name: "private text" },
      { ...radios[3], selected: "false" },
      { ...radios[4], focusable: 1 },
      { ...start, name: start.name + " /sample/secret" },
      { ...start, role: "Text" },
      null,
    ]),
  ).toEqual({ available: true, reason: "partial", matches: [radios[0]!] });
});

test("unknown selection, duplicate or missing choices and inaccessible start remain partial", async () => {
  for (const rows of [
    [...radios, start, radios[0]!],
    [...radios.slice(0, 4), start],
    [...radios, { ...start, focusable: false }],
    [...radios.map((row) => ({ ...row, selected: false })), start],
    [...radios.map((row) => ({ ...row, selected: true })), start],
    [...radios.slice(0, 4), { ...radios[4]!, selected: null }, start],
    [{ ...radios[0]!, focusable: false }, ...radios.slice(1), start],
  ])
    expect(await observe(rows)).toEqual({
      available: true,
      reason: "partial",
      matches: rows,
    });
});

test("unexpected provider replies, timeout and no matches cannot count as observations", async () => {
  for (const [code, stdout, reason] of [
    [0, "[]", "no_matches"],
    [0, "/private/user", "invalid_reply"],
    [0, "{}", "invalid_reply"],
    [2, "/private/user", "process_mismatch"],
    [3, "/private/user", "window_unavailable"],
    [4, "/private/user", "provider_unavailable"],
    [null, "/private/user", "deadline"],
  ] as const)
    expect(
      await observeNativeReader(install, node, async () => ({ code, stdout })),
    ).toEqual({
      available: false,
      reason,
      matches: [],
    });
  expect(
    await observeNativeReader(install, node, async () => {
      throw new Error("private details");
    }),
  ).toEqual({ available: false, reason: "provider_unavailable", matches: [] });
});
