// The region named Projects: the workspace's projects as a table of kind, last edit and place, each drawn by its kind's
// view, or what to do when it holds none.
import { CommandButton, VirtualRows, cn, useWords } from "@manent/ui";
import { FileTextIcon } from "lucide-react";
import type { ReactNode } from "react";
import { NewProjectPopover } from "./new-project-popover.tsx";
import { EmptyHeroCard } from "../../empty-hero-card.tsx";
import type { ProjectItem } from "../../services/ports.ts";
import { EDITED_COLUMN, KIND_COLUMN, ProjectRow } from "./project-row.tsx";
import { PROJECT_VIEWS } from "./project-views.ts";
import type { ProjectViewProps } from "./project-views.ts";
import { PLACE_COLUMN, PLACE_HEAD, PLACE_MENU_OFFSET } from "./row-place.tsx";

export { ProjectRow };

type Segment =
  | { kind: "plain"; projects: ProjectItem[] }
  | {
      kind: "view";
      project: ProjectItem;
      View: NonNullable<(typeof PROJECT_VIEWS)[number]>["View"];
    };

function segmentsOf(projects: readonly ProjectItem[]): Segment[] {
  const plain: ProjectItem[] = [];
  const views: Segment[] = [];
  for (const project of projects) {
    const custom = PROJECT_VIEWS.find((view) => view.kind === project.kind);
    if (custom !== undefined) {
      views.push({ kind: "view", project, View: custom.View });
      continue;
    }
    plain.push(project);
  }
  return plain.length > 0
    ? [{ kind: "plain", projects: plain }, ...views]
    : views;
}

function PlainTable(props: {
  projects: readonly ProjectItem[];
  shell: "web" | "desktop";
  now: number;
  open(docId: string): void;
  sole: boolean;
}): ReactNode {
  const { projects, shell, now, open, sole } = props;
  const libraryWords = useWords("library");
  const renderRow = (index: number): ReactNode => {
    const project = projects[index];
    if (project === undefined) return null;
    return <ProjectRow project={project} shell={shell} now={now} open={open} />;
  };
  return (
    <div
      className={cn(
        "mn-table flex flex-col",
        sole ? "min-h-0 max-h-full" : "shrink-0",
      )}
    >
      <div className="mn-table-head flex shrink-0 items-center gap-2 px-3">
        <h2 className="min-w-0 flex-1 truncate">
          {libraryWords.projectsHeading}
        </h2>
        <span className={KIND_COLUMN}>{libraryWords.kindColumn}</span>
        <span className={EDITED_COLUMN}>{libraryWords.lastEditedColumn}</span>
        <span className={PLACE_HEAD}>{libraryWords.statusColumn}</span>
        <span aria-hidden="true" className="w-6 shrink-0" />
      </div>
      <div
        className={cn(
          sole ? "min-h-0 flex-1 overflow-hidden" : undefined,
          PLACE_COLUMN,
          PLACE_MENU_OFFSET,
        )}
      >
        <VirtualRows
          count={projects.length}
          getItemKey={(index) => projects[index]!.projectId}
          rowHeight="one"
          label={libraryWords.projectsHeading}
          renderRow={renderRow}
        />
      </div>
    </div>
  );
}

/**
 * The Library's empty state: a centred hero card with the ways to start, inside a scrollable region so short
 * viewports never clip it. `problem` is the line saying the list could not be loaded, or null; when given it leads
 * above the card.
 */
export function NoProjects(props: {
  workspaceId: string | null;
  problem: ReactNode;
}): ReactNode {
  const { problem } = props;
  const libraryWords = useWords("library");
  return (
    <section
      aria-label={libraryWords.projectsRegion}
      className="min-h-0 flex-1 overflow-y-auto"
    >
      <div className="flex min-h-full flex-col items-center justify-center gap-4 p-6">
        {problem}
        <EmptyHeroCard
          icon={<FileTextIcon aria-hidden="true" className="size-5" />}
          title={libraryWords.empty}
          actions={
            <>
              <CommandButton id="file.import" variant="outline" />
              <CommandButton id="library.newScript" variant="default" />
              <NewProjectPopover workspaceId={props.workspaceId} />
            </>
          }
        />
      </div>
    </section>
  );
}

/** The workspace's projects; a workspace that holds none draws NoProjects instead. */
export function ProjectList(props: {
  projects: readonly ProjectItem[];
  shell: "web" | "desktop";
  now: number;
  open(docId: string): void;
  /** When true, every project renders as a plain row (used by Private where projects hold single personal scripts). */
  plainOnly?: boolean;
}): ReactNode {
  const { projects, shell, now, open, plainOnly = false } = props;
  const libraryWords = useWords("library");
  const segments: Segment[] = plainOnly
    ? projects.length > 0
      ? [{ kind: "plain", projects: [...projects] }]
      : []
    : segmentsOf(projects);
  const sole = segments.length === 1 && segments[0]?.kind === "plain";
  const viewProps = (project: ProjectItem): ProjectViewProps => ({
    project,
    shell,
    now,
    open,
  });
  return (
    <section
      aria-label={libraryWords.projectsRegion}
      className="@container flex min-h-0 flex-1 flex-col"
    >
      <div
        className={cn(
          "flex min-h-0 flex-1 flex-col",
          sole ? undefined : "gap-6 overflow-auto",
        )}
      >
        {segments.map((segment, i) =>
          segment.kind === "plain" ? (
            <PlainTable
              key={`plain-${i}`}
              projects={segment.projects}
              shell={shell}
              now={now}
              open={open}
              sole={sole}
            />
          ) : (
            <segment.View
              key={segment.project.projectId}
              {...viewProps(segment.project)}
            />
          ),
        )}
      </div>
    </section>
  );
}
