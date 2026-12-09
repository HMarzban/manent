// Workspace settings People group: lists workspace members and lets owners change any member's role with Undo.
import { DOC_ROLES } from "@manent/sync-protocol";
import type { DocRole, WorkspacePerson } from "@manent/sync-protocol";
import {
  Avatar,
  Button,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  useI18n,
  useSubscribable,
  useWords,
} from "@manent/ui";
import { TriangleExclamationPointIcon } from "lucide-react";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";
import { localeForDemoWorkspace } from "../../demo/demo-bridge.ts";
import { initialsOf } from "../../initials.ts";
import { useEnvironment, useServices } from "../../services/context.tsx";
import { useWorkspaces } from "../../services/use-workspaces.ts";
import { readPerson } from "../../session.ts";
import {
  SettingsCard,
  SettingsNotice,
} from "../../settings-shell/settings-card.tsx";
import type { WorkspaceSettingsGroupProps } from "./groups.ts";
import { createWorkspaceApi, workspacePeopleHolder } from "./workspace-api.ts";

const firstName = (name: string): string => name.split(" ")[0] ?? name;

function InlineRefusal(props: {
  sentence: string;
  onRetry?: () => void;
}): ReactNode {
  const workspaceWords = useWords("workspace");
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center gap-2 text-ui text-fg"
    >
      <span className="flex items-center gap-1">
        <TriangleExclamationPointIcon
          aria-hidden="true"
          className="size-icon shrink-0 text-attention"
        />
        {props.sentence}
      </span>
      {props.onRetry === undefined ? null : (
        <Button
          variant="outline"
          size="sm"
          className="cursor-pointer"
          onClick={props.onRetry}
        >
          {workspaceWords.tryAgain}
        </Button>
      )}
    </div>
  );
}

function WorkspaceRoleSelect(props: {
  value: DocRole;
  labelledBy: string;
  disabled: boolean;
  disabledReason?: string;
  onChange(role: DocRole): void;
}): ReactNode {
  const { value, labelledBy, disabled, disabledReason, onChange } = props;
  const sharingWords = useWords("sharing");
  const roleItems = useMemo(
    () =>
      DOC_ROLES.map((role) => ({
        value: role,
        label: sharingWords.roles[role],
      })),
    [sharingWords.roles],
  );
  return (
    <Select
      items={roleItems}
      value={value}
      disabled={disabled}
      onValueChange={(chosen) => {
        const next = DOC_ROLES.find((role) => role === chosen);
        if (next !== undefined && next !== value) onChange(next);
      }}
    >
      <SelectTrigger
        aria-labelledby={labelledBy}
        title={disabled ? disabledReason : undefined}
        className={disabled ? "w-36 cursor-not-allowed" : "w-36 cursor-pointer"}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {roleItems.map((item) => (
          <SelectItem
            key={item.value}
            value={item.value}
            className="cursor-pointer"
          >
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function WorkspacePersonRow(props: {
  person: WorkspacePerson;
  canChange: boolean;
  online: boolean;
  pending: boolean;
  refusal: string | null;
  onChangeRole(person: WorkspacePerson, role: DocRole): void;
}): ReactNode {
  const { person, canChange, online, pending, refusal, onChangeRole } = props;
  const sharingWords = useWords("sharing");
  const workspaceWords = useWords("workspace");
  const nameId = useId();
  const meta =
    refusal === null ? undefined : <InlineRefusal sentence={refusal} />;
  const trailing = canChange ? (
    <WorkspaceRoleSelect
      value={person.role}
      labelledBy={nameId}
      disabled={!online || pending}
      disabledReason={!online ? workspaceWords.needsConnection : undefined}
      onChange={(next) => onChangeRole(person, next)}
    />
  ) : (
    <span className="text-meta text-fg-muted">
      {sharingWords.roles[person.role]}
    </span>
  );
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5">
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <Avatar
          name={person.name}
          initials={initialsOf(person.name)}
          colour={null}
          size="sm"
          decorative
        />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span id={nameId} className="truncate text-ui font-medium text-fg">
            {person.name}
          </span>
          {meta === undefined ? null : meta}
        </div>
      </div>
      <div className="shrink-0">{trailing}</div>
    </div>
  );
}

export function PeopleGroup(props: WorkspaceSettingsGroupProps): ReactNode {
  const { workspaceId, canChange, online, api: sharedApi } = props;
  const sharingWords = useWords("sharing");
  const workspaceWords = useWords("workspace");
  const headingId = useId();
  const services = useServices();
  const environment = useEnvironment();
  const { locale: activeLocale } = useI18n();
  const workspaces = useWorkspaces(services.api, services.userId, true, {
    locale: localeForDemoWorkspace(workspaceId) ?? activeLocale,
  }).data;
  const workspaceName =
    workspaces?.find((ws) => ws.id === workspaceId)?.name ?? workspaceId;

  const holder = useMemo(
    () => workspacePeopleHolder(services.userId, workspaceId),
    [services.userId, workspaceId],
  );
  const cached = useSubscribable(holder.state);
  const [pendingUserId, setPendingUserId] = useState<string | null>(null);
  const [refusals, setRefusals] = useState<ReadonlyMap<string, string>>(
    () => new Map(),
  );
  const activeWorkspaceRef = useRef<string | null>(workspaceId);

  useEffect(() => {
    activeWorkspaceRef.current = workspaceId;
    setPendingUserId(null);
    setRefusals(new Map());
    return () => {
      activeWorkspaceRef.current = null;
    };
  }, [workspaceId]);

  const fallbackApi = useMemo(
    () =>
      sharedApi === undefined
        ? createWorkspaceApi({
            fetch: globalThis.fetch,
            token: () => {
              const person = readPerson(environment.tabStorage);
              return person?.userId === services.userId ? person.token : null;
            },
          })
        : null,
    [environment.tabStorage, services.userId, sharedApi],
  );
  const api = sharedApi ?? fallbackApi!;

  const reload = useCallback(async (): Promise<void> => {
    const targetWorkspaceId = workspaceId;
    const answer = await api.people(targetWorkspaceId);
    if (activeWorkspaceRef.current !== targetWorkspaceId) return;
    if (answer.ok) {
      holder.set({ people: answer.value.people, loadError: false });
    } else {
      holder.set({ people: holder.state.get().people, loadError: true });
    }
  }, [api, holder, workspaceId]);

  const setRefusal = useCallback((userId: string, sentence: string | null) => {
    setRefusals((prev) => {
      const next = new Map(prev);
      if (sentence === null) next.delete(userId);
      else next.set(userId, sentence);
      return next;
    });
  }, []);

  const changeRole = useCallback(
    (person: WorkspacePerson, nextRole: DocRole) => {
      if (!canChange || !online) return;
      const targetWorkspaceId = workspaceId;
      const previousRole = person.role;
      setPendingUserId(person.userId);
      void api
        .changeRole(targetWorkspaceId, person.userId, nextRole)
        .then(async (answer) => {
          if (activeWorkspaceRef.current !== targetWorkspaceId) return;
          setPendingUserId(null);
          if (!answer.ok) {
            const personFirst = firstName(person.name);
            setRefusal(
              person.userId,
              answer.code === "invalid"
                ? workspaceWords.needsAnOwner(personFirst, workspaceName)
                : workspaceWords.couldNotChangeRole(personFirst),
            );
            return;
          }
          setRefusal(person.userId, null);
          const current = holder.state.get().people;
          if (current !== null) {
            holder.set({
              people: current.map((entry) =>
                entry.userId === person.userId
                  ? { ...entry, role: nextRole }
                  : entry,
              ),
              loadError: false,
            });
          }
          const messageId = "workspace.role_changed";
          services.reverses.set(messageId, () => {
            void api
              .changeRole(workspaceId, person.userId, previousRole)
              .then((reverted) => {
                if (reverted.ok) void reload();
              });
          });
          services.messages.push({
            id: messageId,
            text: workspaceWords.roleChanged(
              firstName(person.name),
              workspaceName,
              sharingWords.roles[nextRole],
            ),
            actions: [{ label: sharingWords.undo, commandId: "settings.undo" }],
            lifetime: "reverse",
            ownWork: false,
          });
          await reload();
        });
    },
    [
      api,
      canChange,
      holder,
      online,
      reload,
      services.messages,
      services.reverses,
      setRefusal,
      sharingWords,
      workspaceId,
      workspaceName,
      workspaceWords,
    ],
  );

  const { people, loadError } = cached;

  return (
    <section
      data-tour="workspace:people"
      aria-labelledby={headingId}
      className="flex flex-col gap-4"
    >
      <div className="flex flex-col gap-1">
        <h2 id={headingId} className="text-title">
          {workspaceWords.groups.people}
        </h2>
        <p className="text-ui text-fg-muted">
          {workspaceWords.peopleScope(workspaceName)}
        </p>
      </div>
      {online ? null : (
        <SettingsNotice tone="offline">
          {workspaceWords.needsConnection}
        </SettingsNotice>
      )}
      {online && loadError ? (
        <InlineRefusal
          sentence={
            people === null
              ? workspaceWords.couldNotLoad(workspaceWords.groups.people)
              : workspaceWords.couldNotLoadCached(workspaceWords.groups.people)
          }
          onRetry={() => void reload()}
        />
      ) : null}
      {people === null ? null : people.length === 0 ? (
        <p className="text-ui text-fg-muted">{workspaceWords.nothingSetUp}</p>
      ) : (
        <SettingsCard divided>
          {people.map((person) => (
            <WorkspacePersonRow
              key={person.userId}
              person={person}
              canChange={canChange}
              online={online}
              pending={pendingUserId === person.userId}
              refusal={refusals.get(person.userId) ?? null}
              onChangeRole={changeRole}
            />
          ))}
        </SettingsCard>
      )}
    </section>
  );
}
