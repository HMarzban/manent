// The workspace switcher: the current workspace's name, and a menu of every workspace grouped by active language.
import { LOCALE_META } from "@manent/i18n";
import type { WorkspaceRef } from "@manent/sync-protocol";
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  useI18n,
  useSubscribable,
  useWords,
} from "@manent/ui";
import { useNavigate } from "@tanstack/react-router";
import {
  Building2Icon,
  CheckIcon,
  ChevronDownIcon,
  LaptopIcon,
  LogInIcon,
  SettingsIcon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import {
  demoWorkspaceIdForLocale,
  demoWorkspaceMetaForLocale,
  localeForDemoWorkspace,
} from "../../demo/demo-bridge.ts";
import { useEnvironment, useServices } from "../../services/context.tsx";

/** "6 projects · The Long Night", how far a workspace being seeded has got, or that its seed stopped. */
function useWorkspaceLine(workspace: WorkspaceRef): string {
  const { library } = useServices();
  const demoWords = useWords("demo");
  const libraryWords = useWords("library");
  const projects = useSubscribable(library.projects(workspace.id));
  const continueList = useSubscribable(library.continueList(workspace.id));
  const { seeding } = workspace;
  if (seeding?.failed) return demoWords.seedingFailed;
  if (seeding !== null)
    return libraryWords.seeding(seeding.done, seeding.total);
  return libraryWords.workspaceLine(
    projects.length,
    continueList[0]?.title ?? null,
  );
}

function WorkspaceItem(props: {
  name: string;
  line: string;
  badge?: string;
  current: boolean;
  icon: LucideIcon;
  onChoose(): void;
}): ReactNode {
  const { name, line, badge, current, icon: Icon, onChoose } = props;
  return (
    <DropdownMenuItem
      aria-current={current ? "true" : undefined}
      className="items-start"
      onClick={onChoose}
    >
      <Icon aria-hidden="true" className="mt-0.5 size-icon shrink-0" />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex min-w-0 items-center gap-1.5">
          <span className="truncate font-medium">{name}</span>
          {badge !== undefined ? (
            <span className="shrink-0 rounded-full border border-line bg-well px-1.5 py-px text-micro text-fg-muted">
              {badge}
            </span>
          ) : null}
        </span>
        <span className="truncate text-meta text-fg-muted">{line}</span>
      </span>
      {current ? (
        <CheckIcon
          aria-hidden="true"
          className="mt-0.5 size-icon shrink-0 text-fg-accent"
        />
      ) : null}
    </DropdownMenuItem>
  );
}

function SeededWorkspace(props: {
  workspace: WorkspaceRef;
  badge?: string;
  current: boolean;
  onChoose(): void;
}): ReactNode {
  const { workspace, badge, current, onChoose } = props;
  return (
    <WorkspaceItem
      name={workspace.name}
      line={useWorkspaceLine(workspace)}
      badge={badge}
      current={current}
      icon={Building2Icon}
      onChoose={onChoose}
    />
  );
}

function localeBadgeFor(workspaceId: string): string {
  const wsLocale = localeForDemoWorkspace(workspaceId);
  return wsLocale !== null
    ? LOCALE_META[wsLocale].autonym
    : LOCALE_META.en.autonym;
}

/**
 * `workspaces` null is a person with no session, whose one workspace is Your desk, on this device only, with
 * Sign in to sync after it. Nothing is drawn when `current` is not one of `workspaces`.
 */
export function WorkspaceSwitcher(props: {
  current: string;
  workspaces: readonly WorkspaceRef[] | null;
}): ReactNode {
  const { current, workspaces } = props;
  const { commands } = useServices();
  const { where } = useEnvironment();
  const { locale } = useI18n();
  const libraryWords = useWords("library");
  const workspaceWords = useWords("workspace");
  const navigate = useNavigate();
  const currentLocale = localeForDemoWorkspace(current);
  const name =
    workspaces === null
      ? libraryWords.yourDesk
      : (workspaces.find((workspace) => workspace.id === current)?.name ??
        (currentLocale !== null
          ? demoWorkspaceMetaForLocale(currentLocale)?.name
          : undefined));
  if (name === undefined) return null;
  const choose = (id: string) => () =>
    void navigate({ href: `/?w=${encodeURIComponent(id)}` });

  const activeLocaleWs = demoWorkspaceIdForLocale(locale);
  const isPrimary = (ws: WorkspaceRef): boolean =>
    activeLocaleWs !== null
      ? ws.id === activeLocaleWs
      : localeForDemoWorkspace(ws.id) === null;
  const primary = workspaces?.filter(isPrimary) ?? [];
  const other = workspaces?.filter((ws) => !isPrimary(ws)) ?? [];
  const grouped = primary.length > 0 && other.length > 0;

  return (
    <DropdownMenu>
      {/* a narrow title bar shortens the name before it loses a control */}
      <DropdownMenuTrigger
        data-tour="workspace_switcher"
        render={<Button variant="ghost" className="min-w-0 shrink" />}
      >
        <span className="truncate font-semibold">{name}</span>
        <ChevronDownIcon aria-hidden="true" className="text-fg-muted" />
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        {workspaces === null ? (
          <>
            <WorkspaceItem
              name={libraryWords.yourDesk}
              line={libraryWords.neverSynced(where.shell === "desktop")}
              current
              icon={LaptopIcon}
              onChoose={choose(current)}
            />
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => commands.run("app.signInToSync", "menu")}
            >
              <LogInIcon aria-hidden="true" className="size-icon shrink-0" />
              <span>{libraryWords.signIn}</span>
            </DropdownMenuItem>
          </>
        ) : (
          <>
            {(grouped ? primary : workspaces).map((workspace) => (
              <SeededWorkspace
                key={workspace.id}
                workspace={workspace}
                current={workspace.id === current}
                onChoose={choose(workspace.id)}
              />
            ))}
            {grouped ? (
              <>
                <DropdownMenuSeparator />
                <div
                  data-other-workspaces=""
                  className="px-2 py-1 text-micro font-medium text-fg-muted"
                >
                  {libraryWords.otherWorkspaces}
                </div>
                {other.map((workspace) => (
                  <SeededWorkspace
                    key={workspace.id}
                    workspace={workspace}
                    badge={localeBadgeFor(workspace.id)}
                    current={workspace.id === current}
                    onChoose={choose(workspace.id)}
                  />
                ))}
              </>
            ) : null}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              data-tour="workspace:settings"
              onClick={() =>
                void navigate({
                  href: `/w/${encodeURIComponent(current)}/settings/people`,
                })
              }
            >
              <SettingsIcon aria-hidden="true" className="size-icon shrink-0" />
              <span>{workspaceWords.title}</span>
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
