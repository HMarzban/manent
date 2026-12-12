// Optional native observations from a fresh desktop reader launch. No keyboard input or changes to the app.
import { readFileSync } from "node:fs";
import { join, sep } from "node:path";
import { LOCALE_IDS, LOCALE_META } from "@manent/i18n";
import type { NodeFile } from "@manent/local-node";
import type { Install } from "./installed-app.ts";

interface ExpectedControl {
  role: "RadioButton" | "Button";
  name: string;
  fullName?: string;
}

interface Match {
  role: ExpectedControl["role"];
  name: string;
  selected: boolean | null;
  focusable: boolean;
}

type Unavailable =
  | "deadline"
  | "process_mismatch"
  | "window_unavailable"
  | "provider_unavailable"
  | "invalid_reply"
  | "no_matches";

export type NativeReaderObservation =
  | { available: false; reason: Unavailable; matches: [] }
  | { available: true; reason: "observed" | "partial"; matches: Match[] };

const unavailable = (reason: Unavailable): NativeReaderObservation => ({
  available: false,
  reason,
  matches: [],
});

// A provider may include the desktop subtitle in the button's accessible name.
async function expectedControls(): Promise<ExpectedControl[]> {
  const { loadUiLocale, resolveWordDomain } = await import("@manent/ui");
  const controls: ExpectedControl[] = [];
  for (const locale of LOCALE_IDS) {
    const words = resolveWordDomain(await loadUiLocale(locale), "choose");
    controls.push(
      { role: "RadioButton", name: LOCALE_META[locale].autonym },
      {
        role: "Button",
        name: words.cleanWorkspaceTitle,
        fullName:
          words.cleanWorkspaceTitle + " " + words.cleanWorkspaceBodyDesktop,
      },
    );
  }
  return controls;
}

type FreshNode = Pick<NodeFile, "pid" | "startedAt">;

async function windowsControls(
  install: Install,
  node: FreshNode,
  controls: ExpectedControl[],
): Promise<{ code: number | null; stdout: string }> {
  const script = readFileSync(
    join(import.meta.dir, "reader-windows.ps1"),
    "utf8",
  );
  const child = Bun.spawn(
    ["powershell", "-NoProfile", "-NonInteractive", "-Command", script],
    {
      env: {
        ...process.env,
        MANENT_READER_ROOT: install.root + sep,
        MANENT_READER_PID: String(node.pid),
        MANENT_READER_STARTED: String(node.startedAt),
        MANENT_READER_CONTROLS: JSON.stringify(controls),
      },
      stdin: "ignore",
      stdout: "pipe",
      stderr: "ignore",
    },
  );
  // UI Automation providers can stop answering inside a synchronous call.
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      Promise.all([child.exited, new Response(child.stdout).text()]).then(
        ([code, stdout]) => ({ code, stdout }),
      ),
      new Promise<{ code: null; stdout: string }>((resolve) => {
        timer = setTimeout(() => {
          resolve({ code: null, stdout: "" });
          try {
            child.kill("SIGKILL");
          } catch {
            // Already exited.
          }
        }, 5_000);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

/** Recheck the allow-list and construct fresh records. Never forward provider output or exception text. */
export async function observeNativeReader(
  install: Install,
  node: FreshNode,
  read = windowsControls,
): Promise<NativeReaderObservation> {
  try {
    const controls = await expectedControls();
    const { code, stdout } = await read(install, node, controls);
    if (code === null) return unavailable("deadline");
    if (code === 2) return unavailable("process_mismatch");
    if (code === 3) return unavailable("window_unavailable");
    if (code !== 0) return unavailable("provider_unavailable");
    let rows: unknown;
    try {
      rows = JSON.parse(stdout);
    } catch {
      return unavailable("invalid_reply");
    }
    if (!Array.isArray(rows)) return unavailable("invalid_reply");
    const matches: Match[] = [];
    for (const row of rows) {
      const known = controls.find(
        ({ role, name }) => role === row?.role && name === row?.name,
      );
      if (known === undefined || typeof row.focusable !== "boolean") continue;
      if (
        row.selected !== null &&
        (known.role !== "RadioButton" || typeof row.selected !== "boolean")
      )
        continue;
      matches.push({
        role: known.role,
        name: known.name,
        selected: row.selected,
        focusable: row.focusable,
      });
    }
    if (matches.length === 0) return unavailable("no_matches");
    const radios = matches.filter((row) => row.role === "RadioButton");
    const buttons = matches.filter((row) => row.role === "Button");
    const complete =
      radios.length === LOCALE_IDS.length &&
      new Set(radios.map((row) => row.name)).size === LOCALE_IDS.length &&
      radios.every((row) => row.selected !== null) &&
      radios.filter((row) => row.selected).length === 1 &&
      radios.some((row) => row.selected && row.focusable) &&
      buttons.length === 1 &&
      buttons[0]!.focusable;
    return {
      available: true,
      reason: complete ? "observed" : "partial",
      matches,
    };
  } catch {
    return unavailable("provider_unavailable");
  }
}
