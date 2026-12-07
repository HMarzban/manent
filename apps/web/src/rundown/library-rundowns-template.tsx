// Show and News Library New rundown control: stays a single button until templates exist, auto-uses project default, and adds a trailing menu when templates exist.
import type {
  RundownTemplateSkeleton,
  WorkspaceTemplateEntry,
} from "@manent/crdt";
import type { DocHandle } from "@manent/sync-client";
import { indexDocId } from "@manent/sync-protocol";
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  useWords,
} from "@manent/ui";
import { ChevronDownIcon, PlusIcon } from "lucide-react";
import { useEffect, useId, useState } from "react";
import type { ReactNode } from "react";
import { useServices } from "../services/context.tsx";
import { liveMap } from "../services/sync/private-index.ts";
import {
  listWorkspaceTemplates,
  readProjectRundownDefault,
} from "../templates/template-service.ts";
import type { StoredProjectTemplate } from "../templates/template-service.ts";

export { createProjectRundownWithTemplate } from "./create-rundown.ts";

export interface ProjectRundownTemplates {
  readonly defaultRundown: StoredProjectTemplate<RundownTemplateSkeleton> | null;
  readonly workspaceRundowns: readonly WorkspaceTemplateEntry[];
}

const EMPTY_TEMPLATES: ProjectRundownTemplates = Object.freeze({
  defaultRundown: null,
  workspaceRundowns: Object.freeze([]),
});

/** Subscribes to the project's default rundown template and the workspace's shared rundown templates. */
export function useProjectRundownTemplates(
  workspaceId: string | null,
  projectId: string,
): ProjectRundownTemplates {
  const { projectIndex, openHandle } = useServices();
  const templateWords = useWords("showTemplate");
  const [defaultRundown, setDefaultRundown] =
    useState<StoredProjectTemplate<RundownTemplateSkeleton> | null>(null);
  const [workspaceRundowns, setWorkspaceRundowns] = useState<
    readonly WorkspaceTemplateEntry[]
  >([]);

  useEffect(() => {
    let shown = true;
    let stop = (): void => {};
    const index = projectIndex(projectId);
    void index
      .handle()
      .then(async (handle) => {
        if (!shown) return;
        const map = await index.map("template");
        const refresh = (): void => {
          if (shown)
            setDefaultRundown(
              readProjectRundownDefault(
                handle.doc(),
                templateWords.defaultRundown,
              ),
            );
        };
        refresh();
        stop = map.subscribe(refresh);
      })
      .catch(() => {});
    return () => {
      shown = false;
      stop();
      void index.close();
    };
  }, [projectIndex, projectId, templateWords.defaultRundown]);

  useEffect(() => {
    if (workspaceId === null) {
      setWorkspaceRundowns(EMPTY_TEMPLATES.workspaceRundowns);
      return;
    }
    let shown = true;
    let stop = (): void => {};
    let handle: DocHandle | null = null;
    void openHandle(indexDocId("workspace", workspaceId))
      .then((opened) => {
        if (!shown) return void opened.close();
        handle = opened;
        const map = liveMap(opened, "templates");
        const refresh = (): void => {
          if (shown)
            setWorkspaceRundowns(
              listWorkspaceTemplates(opened.doc(), "rundown"),
            );
        };
        refresh();
        stop = map.subscribe(refresh);
      })
      .catch(() => {});
    return () => {
      shown = false;
      stop();
      if (handle !== null) void handle.close();
    };
  }, [openHandle, workspaceId]);

  return { defaultRundown, workspaceRundowns };
}

/**
 * Single `New rundown` button when no templates exist; split button with trailing chevron menu
 * (`Blank rundown` + shared workspace templates) once a project default or workspace template exists.
 */
export function NewRundownSplitControl(props: {
  readonly disabled: boolean;
  readonly reason: string | null;
  readonly templates: ProjectRundownTemplates;
  readonly onCreate: (skeleton: RundownTemplateSkeleton | null) => void;
}): ReactNode {
  const { disabled, reason, templates, onCreate } = props;
  const readoutWords = useWords("readout");
  const rundownWords = useWords("rundown");
  const templateWords = useWords("showTemplate");
  const reasonId = useId();
  const hasTemplates =
    templates.defaultRundown !== null || templates.workspaceRundowns.length > 0;
  const unavailable =
    reason === null
      ? null
      : readoutWords.unavailable(rundownWords.newRundown, reason);

  const primaryButton = (
    <Button
      variant="outline"
      size="sm"
      data-tour="rundown.new"
      aria-disabled={disabled ? true : undefined}
      aria-describedby={unavailable === null ? undefined : reasonId}
      className={
        disabled
          ? "cursor-not-allowed opacity-50"
          : hasTemplates
            ? "cursor-pointer rounded-e-none border-e-0"
            : "cursor-pointer"
      }
      onClick={() => {
        if (!disabled) onCreate(templates.defaultRundown?.skeleton ?? null);
      }}
    >
      <PlusIcon aria-hidden="true" data-icon="inline-start" />
      {rundownWords.newRundown}
    </Button>
  );

  const wrappedPrimary =
    unavailable === null ? (
      primaryButton
    ) : (
      <>
        <Tooltip>
          <TooltipTrigger render={primaryButton} />
          <TooltipContent>{unavailable}</TooltipContent>
        </Tooltip>
        <span id={reasonId} className="sr-only">
          {unavailable}
        </span>
      </>
    );

  if (!hasTemplates) return wrappedPrimary;

  return (
    <div className="inline-flex items-center">
      {wrappedPrimary}
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              data-tour="rundown:new_menu"
              aria-label={templateWords.moreNewRundownChoices}
              disabled={disabled}
              className={
                disabled
                  ? "cursor-not-allowed rounded-s-none opacity-50"
                  : "cursor-pointer rounded-s-none"
              }
            />
          }
        >
          <ChevronDownIcon aria-hidden="true" className="size-icon" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuGroup>
            <DropdownMenuItem
              className="cursor-pointer"
              onClick={() => onCreate(null)}
            >
              {templateWords.blankRundown}
            </DropdownMenuItem>
          </DropdownMenuGroup>
          {templates.workspaceRundowns.length > 0 ? (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                {templates.workspaceRundowns.map((entry) =>
                  entry.skeleton.kind === "rundown" ? (
                    <DropdownMenuItem
                      key={entry.id}
                      className="cursor-pointer"
                      onClick={() =>
                        onCreate(entry.skeleton as RundownTemplateSkeleton)
                      }
                    >
                      {entry.name}
                    </DropdownMenuItem>
                  ) : null,
                )}
              </DropdownMenuGroup>
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
