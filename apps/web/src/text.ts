// Every sentence the web app shows, in one place; reactive hooks compose with `@manent/ui` word tables.

import { BRAND_WORDS, CHOOSE_WORDS, DEMO_WORDS, useWords } from "@manent/ui";
import type { UiWordTables } from "@manent/ui";
import type { ControlState } from "./api.ts";
import { isCleanWorkspace } from "./demo/demo-mode.ts";

export const TEXT = {
  appName: "Manent demo",
  chooseTitle: "Choose who you are",
  chooseHint:
    "Pick anyone. You can switch at any time, and each browser tab can be a different person.",
  chooseUnreachable: "Can't reach Manent. Start the server, then choose again.",
  chosen: "Chosen",
  back: "‹ Library",
  person: "Person",
  libraryTitle: "Library",
  stopServer: "Stop the server",
  startServer: "Start the server",
  serverRunning: "Server running",
  serverStopped: "Server stopped. Start it before reloading this tab.",
  serverStarting: "Starting the server…",
  serverFailed: "Couldn't start the server. See the terminal.",
  demoUnreachable: "The demo is not running. Run make demo again.",
  screenProblem: "Couldn't load this screen. Your work is unaffected.",
  reload: "Reload",
  notFoundTitle: "This page isn't here",
  notFoundBody: "Check the address, or go back to the Library.",
  backToLibrary: "Back to Library",
} as const satisfies Readonly<Record<string, string>>;

export type WebTextTable = Readonly<Record<keyof typeof TEXT, string>>;

/** Composes web shell copy with localized `@manent/ui` domains where available, falling back to canonical `TEXT`. */
export function webTextFrom(words: {
  readonly brand: UiWordTables["brand"];
  readonly choose?: UiWordTables["choose"];
  readonly demo: UiWordTables["demo"];
  readonly library: UiWordTables["library"];
}): WebTextTable {
  const choose = words.choose ?? CHOOSE_WORDS;
  return {
    ...TEXT,
    appName: `${words.brand.name} ${words.demo.demo.toLowerCase()}`,
    chooseTitle: choose.chooseTitle,
    chooseHint: choose.chooseHintWeb,
    chooseUnreachable: choose.chooseUnreachable,
    chosen: choose.chosen,
    back: `‹ ${words.library.title}`,
    libraryTitle: words.library.title,
    stopServer: words.demo.stopServer,
    startServer: words.demo.startServer,
    serverRunning: words.demo.serverLive,
    serverStopped: words.demo.serverStopped,
    serverStarting: words.demo.serverStarting,
    serverFailed: words.demo.serverFailed,
    demoUnreachable: words.demo.demoUnreachable,
  };
}

/** Reactive hook returning web shell copy composed from active locale UI word tables. */
export function useWebText(): WebTextTable {
  const brand = useWords("brand");
  const choose = useWords("choose");
  const demo = useWords("demo");
  const library = useWords("library");
  return webTextFrom({ brand, choose, demo, library });
}

export function serverStatusText(
  state: ControlState,
  words?: {
    readonly demo?: Partial<
      Pick<
        UiWordTables["demo"],
        | "resetting"
        | "serverLive"
        | "serverStopped"
        | "serverStarting"
        | "serverFailed"
        | "demoUnreachable"
      >
    >;
  },
): string {
  const map: Record<ControlState, string> = {
    running: words?.demo?.serverLive ?? TEXT.serverRunning,
    stopped: words?.demo?.serverStopped ?? TEXT.serverStopped,
    starting: words?.demo?.serverStarting ?? TEXT.serverStarting,
    failed: words?.demo?.serverFailed ?? TEXT.serverFailed,
    unreachable: words?.demo?.demoUnreachable ?? TEXT.demoUnreachable,
    resetting: words?.demo?.resetting ?? DEMO_WORDS.resetting,
  };
  return map[state];
}

const CHOOSE_HINT_DESKTOP =
  "Pick anyone. You can switch at any time, and your work stays saved on this device.";

/** The chooser's subtitle for the desktop app or the browser. */
export function chooseHintFor(
  desktop: boolean,
  words?: Pick<UiWordTables["choose"], "chooseHintWeb" | "chooseHintDesktop">,
): string {
  if (words !== undefined)
    return desktop ? words.chooseHintDesktop : words.chooseHintWeb;
  return desktop ? CHOOSE_HINT_DESKTOP : TEXT.chooseHint;
}

/** The tab title: the screen, the person when there is one, and the app. */
export function pageTitle(
  screen: string,
  personName: string | null,
  brandName: string = BRAND_WORDS.name,
  demoAppName: string = TEXT.appName,
): string {
  const appName = isCleanWorkspace() ? brandName : demoAppName;
  return [screen, personName, appName]
    .filter((part) => part !== null)
    .join(" — ");
}

/** Reactive helper for localized tab titles inside React screens. */
export function usePageTitleFormatter(): (
  screen: string,
  personName: string | null,
) => string {
  const brand = useWords("brand");
  const text = useWebText();
  return (screen, personName) =>
    pageTitle(screen, personName, brand.name, text.appName);
}
