// The test build's editor hooks as an end-to-end test reaches them: every set a tab installs, and the one that finds
// the page's open editor.
import type { Page } from "@playwright/test";

/**
 * Keeps every set of editor hooks the test build installs, in `window.__editorHooks`: a tab may build a person's
 * services more than once, each set installing its own, and only the set whose services drew the page finds its editor.
 */
export async function keepEveryHooks(page: Page): Promise<void> {
  if (process.env.MANENT_FIREFOX_DIAGNOSTICS === "1") {
    page.on("console", (message) => {
      if (message.text().startsWith("Library press "))
        console.log(message.text());
    });
    page.on("response", (response) => {
      const path = new URL(response.url()).pathname;
      if (["/api/me", "/api/docs/describe", "/api/docs"].includes(path))
        console.log("Library response", path, response.status());
    });
    await page.addInitScript(() => {
      const selector = '[data-tour="library.newScript"]';
      let pressed: Element | null = null;
      for (const name of ["pointerdown", "pointerup", "click"]) {
        document.addEventListener(
          name,
          (event) => {
            const button =
              event.target instanceof Element
                ? event.target.closest(selector)
                : null;
            if (name === "pointerdown") pressed = button;
            if (!pressed && !button) return;
            console.log(
              "Library press " +
                JSON.stringify({
                  name,
                  same: pressed === button,
                  connected: pressed?.isConnected,
                  focus: document.hasFocus(),
                  hidden: document.hidden,
                  disabled: button?.getAttribute("aria-disabled"),
                  ms: Math.round(performance.now()),
                }),
            );
            if (name === "pointerup")
              setTimeout(() => {
                const runs: unknown = Reflect.get(
                  Object(Reflect.get(window, "__manent")),
                  "runs",
                );
                console.log(
                  "Library press " +
                    JSON.stringify({
                      commands: Array.isArray(runs)
                        ? runs.filter((id) => id === "library.newScript").length
                        : null,
                      script: location.pathname.startsWith("/s/"),
                      editor: !!document.querySelector("[data-editor-host]"),
                    }),
                );
              }, 500);
          },
          true,
        );
      }
    });
  }
  await page.addInitScript(() => {
    const installed: unknown[] = [];
    Reflect.set(window, "__editorHooks", installed);
    let manent: unknown = undefined;
    Object.defineProperty(window, "__manent", {
      configurable: true,
      get: () => manent,
      set(value: unknown) {
        manent = value;
        if (typeof value !== "object" || value === null) return;
        let editor: unknown = undefined;
        Object.defineProperty(value, "editor", {
          configurable: true,
          enumerable: true,
          get: () => editor,
          set(hooks: unknown) {
            editor = hooks;
            installed.push(hooks);
          },
        });
      },
    });
  });
}

/** Calls the editor hook `name` of the hooks that find the page's open editor. */
export const editorHook = (
  page: Page,
  name: string,
  ...args: unknown[]
): Promise<unknown> =>
  page.evaluate(
    ([hook, given]) => {
      const installed: unknown = Reflect.get(window, "__editorHooks");
      const live = (Array.isArray(installed) ? installed : []).find(
        (hooks: unknown) => {
          try {
            Reflect.apply(Reflect.get(Object(hooks), "place"), hooks, []);
            return true;
          } catch {
            // these hooks belong to services that drew no page
            return false;
          }
        },
      );
      if (live === undefined)
        throw new TypeError("no editor hooks find the open editor");
      return Reflect.apply(Reflect.get(live, hook), live, given);
    },
    [name, args] as const,
  );
