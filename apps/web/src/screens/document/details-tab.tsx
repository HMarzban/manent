// The side panel's Details tab: its scopes Selection, Scene, Script and Rundown, each drawn while it has a section.
import { useSubscribable, useWords } from "@manent/ui";
import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useSyncExternalStore,
} from "react";
import type { ReactNode } from "react";
import { useServices } from "../../services/context.tsx";
import type { PanelTab } from "../../shell/panel-tab.ts";
import { DETAILS_SECTIONS } from "./details-sections.ts";
import type { DetailsScope } from "./details-sections.ts";
import { PanelListSkeleton } from "./panel-surface.tsx";

// its controls would push the document screen's chunk over its size budget
const loadScriptSettings = () => import("./script-settings.tsx");
const ScriptSettings = lazy(async () => ({
  default: (await loadScriptSettings()).ScriptSettings,
}));

const SCOPES: readonly DetailsScope[] = Object.freeze([
  "selection",
  "scene",
  "script",
  "rundown",
]);

/** The Script scope is always drawn on a non-rundown; a rundown draws its Rundown scope alone. */
function DetailsPanel(props: { docId: string }): ReactNode {
  const { docId } = props;
  const services = useServices();
  const documentWords = useWords("document");
  const docKindSource = useMemo(
    () => services.library.docKindOf(docId),
    [services.library, docId],
  );
  const isRundown = useSubscribable(docKindSource) === "rundown";
  const scriptStore = useMemo(
    () => services.openScriptStore(docId),
    [services, docId],
  );
  const subscribeFormat = useCallback(
    (notify: () => void) => scriptStore.subscribe("script.format", notify),
    [scriptStore],
  );
  const isBook =
    useSyncExternalStore(subscribeFormat, () =>
      scriptStore.get("script.format"),
    ) === "manuscript";
  return SCOPES.map((scope) => {
    if (isRundown ? scope !== "rundown" : scope === "rundown") return null;
    const sections = DETAILS_SECTIONS.filter(
      (section) => section.scope === scope,
    );
    if (scope !== "script" && sections.length === 0) return null;
    const scopeHeading =
      scope === "selection"
        ? documentWords.selectionScope
        : scope === "scene"
          ? isBook
            ? documentWords.chapterScope
            : documentWords.sceneScope
          : scope === "script"
            ? isBook
              ? documentWords.bookScope
              : documentWords.scriptScope
            : documentWords.rundownScope;
    return (
      <section
        key={scope}
        data-scope={scope}
        className="mn-details-scope flex flex-col pb-2"
      >
        <h2 className="mn-group-label">{scopeHeading}</h2>
        <div data-scope-body="" className="flex flex-col gap-2 px-3">
          {scope === "script" ? (
            <Suspense fallback={<PanelListSkeleton />}>
              <ScriptSettings docId={docId} />
            </Suspense>
          ) : null}
          {sections.map(({ id, Section }) => (
            <Section key={id} docId={docId} />
          ))}
        </div>
      </section>
    );
  });
}

function DetailsTab(props: { docId: string | null }): ReactNode {
  return props.docId === null ? null : <DetailsPanel docId={props.docId} />;
}

export const detailsTab: PanelTab<"details"> = {
  id: "details",
  useTab(docId) {
    const documentWords = useWords("document");
    const present = docId !== null;
    // fetched while a document is open, so it is ready before the tab is opened
    useEffect(() => {
      if (present) void loadScriptSettings();
    }, [present]);
    return { present, label: documentWords.detailsTab };
  },
  Tab: DetailsTab,
};
