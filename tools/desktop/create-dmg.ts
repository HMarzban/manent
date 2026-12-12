// Stage a writable disk image before Finder lays out its contents.
import { dirname, join } from "node:path";

export async function createWritableDmg(
  {
    stage,
    volumeName,
    sizeKb,
  }: { stage: string; volumeName: string; sizeKb: number },
  run: (cmd: string[]) => Promise<string>,
  pause: (ms: number) => Promise<void> = (ms) => Bun.sleep(ms),
): Promise<string> {
  // Each attempt has its own path so a partial image cannot replace a later one.
  for (let attempt = 1; ; attempt++) {
    const image = join(dirname(stage), `rw-${attempt}.dmg`);
    try {
      await run([
        "hdiutil",
        "create",
        "-fs",
        "HFS+",
        "-fsargs",
        "-c c=64,a=16,e=16",
        "-size",
        `${sizeKb}k`,
        "-volname",
        volumeName,
        "-srcfolder",
        stage,
        "-format",
        "UDRW",
        image,
      ]);
      return image;
    } catch (cause) {
      if (
        attempt >= 4 ||
        !(cause instanceof Error) ||
        !cause.message.endsWith("hdiutil: create failed - Resource busy")
      )
        throw cause;
      await pause(1000 * 2 ** (attempt - 1));
    }
  }
}
