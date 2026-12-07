// State note under `script.direction` when a script uses RTL on Layout Engines v1–v3 in Paged view, offering a 1-click switch to Reflow view.
import { Button, useSetting, useWords } from "@manent/ui";
import { useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import { useServices } from "../../services/context.tsx";
import { layoutViewActions } from "../../state/layout-view.store.ts";
import type { ScriptSettingRowProps } from "./script-setting-rows.ts";

/** Advisory note and CTA under `script.direction` for RTL scripts open in Paged view below Layout Engine 4. */
export function DirectionStateRow(props: ScriptSettingRowProps): ReactNode {
  const { settingKey } = props;
  const services = useServices();
  const words = useWords("layoutSettings");
  const direction = useSetting("script.direction");
  const engineVersion = useSetting("script.engineVersion");
  const layoutView = useSyncExternalStore(
    layoutViewActions.subscribe,
    layoutViewActions.get,
    layoutViewActions.get,
  );
  if (
    settingKey !== "script.direction" ||
    direction !== "rtl" ||
    engineVersion >= 4 ||
    layoutView === "reflow"
  ) {
    return null;
  }
  return (
    <div className="flex flex-col items-start gap-2 pt-1">
      <p role="status" className="text-meta text-fg-muted">
        {words.directionReflowNote}
      </p>
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          services.commands.run("view.reflow", "control");
        }}
      >
        {words.switchToReflowView}
      </Button>
    </div>
  );
}
