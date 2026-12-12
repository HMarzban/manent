import { panelsActions } from "../../state/panels.store.ts";
import type { DetailsScope } from "./details-sections.ts";

/** Opens Details with `scope` at the top of the tab once it is drawn; focus stays where it is. */
export function openDetailsAt(
  scope: DetailsScope,
  frame: (fn: () => void) => () => void,
): void {
  panelsActions.open("side", "details");
  frame(() =>
    document
      .querySelector(`[data-scope="${scope}"]`)
      ?.scrollIntoView({ block: "start" }),
  );
}
