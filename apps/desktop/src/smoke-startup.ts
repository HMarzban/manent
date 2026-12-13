// Private to one measured launch of the installed smoke. No marker in normal app data.
import { writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";

type Phase =
  "checking" | "checked" | "opening" | "opened" | "received" | "shown";

/** Collect in memory and report only after the normal first frame has been recorded. */
export function smokeStartup(
  env: Readonly<Record<string, string | undefined>>,
) {
  const id = env.MANENT_SMOKE_STARTUP;
  const dir = env.MANENT_DATA_DIR;
  if (
    !id ||
    !/^[0-9a-f]{32}$/.test(id) ||
    !dir ||
    !basename(dir).startsWith("manent-smoke-") ||
    dirname(dir) !== resolve(tmpdir())
  )
    return null;
  const marks: Record<string, number> = { entry: Date.now() };
  return {
    recordPhase(phase: Phase) {
      marks[phase] ??= Date.now();
    },
    finish() {
      try {
        writeFileSync(
          join(dir, `.startup-${id}-${process.pid}.json`),
          JSON.stringify(marks),
          {
            flag: "wx",
            mode: 0o600,
          },
        );
      } catch {
        // The installed smoke still uses the original frame and budgets.
      }
    },
  };
}
