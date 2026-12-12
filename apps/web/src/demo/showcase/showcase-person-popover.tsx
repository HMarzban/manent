// Compact persona role chip and switcher popover with second-window launch and copy link.
import { DEMO_PEOPLE } from "@manent/demo";
import {
  Avatar,
  Button,
  Popover,
  PopoverContent,
  PopoverTrigger,
  useWords,
} from "@manent/ui";
import type { UiWordTables } from "@manent/ui";
import {
  CheckIcon,
  ChevronDownIcon,
  Columns2Icon,
  CopyIcon,
  ExternalLinkIcon,
} from "lucide-react";
import { useState } from "react";
import type { ReactNode } from "react";
import { initialsOf } from "../../initials.ts";
import type { TabPerson } from "../../session.ts";
import { tourActions, useTourBlockedUrl } from "../../state/tour.store.ts";

export interface CompanionActions {
  readonly name: string;
  readonly copied: boolean;
  readonly onOpen: () => void;
  readonly onCopy: () => void;
}

type RoleKey = keyof UiWordTables["showcase"]["roles"];

function roleForPerson(
  person: TabPerson,
  showcaseWords: UiWordTables["showcase"],
): { name: string; role: string } {
  const known = showcaseWords.roles[person.userId as RoleKey];
  if (known !== undefined) return known;
  return {
    name: person.name.split(" ")[0] ?? person.name,
    role: showcaseWords.roles.you.role,
  };
}

function CopyCompanionLinkButton(props: {
  readonly companion: CompanionActions;
}): ReactNode {
  const { name, copied, onCopy } = props.companion;
  const ctrl = useWords("showcase").controls;
  return (
    <Button
      variant="outline"
      size="sm"
      className="shrink-0 gap-1"
      aria-label={
        copied ? ctrl.copiedLink : ctrl.copySecondWindowLinkLabel(name)
      }
      onClick={onCopy}
    >
      {copied ? (
        <CheckIcon aria-hidden="true" className="size-3 text-ok" />
      ) : (
        <CopyIcon aria-hidden="true" className="size-3" />
      )}
      <span>{copied ? ctrl.copiedLink : ctrl.copyLink}</span>
    </Button>
  );
}

/** Shared second-window launch + copy-link + pop-up recovery block for Controls Band 01. */
export function CompanionLaunchSection(props: {
  readonly companion: CompanionActions;
}): ReactNode {
  const { companion } = props;
  const blockedWindowUrl = useTourBlockedUrl();
  const demoWords = useWords("demo");
  const ctrl = useWords("showcase").controls;
  return (
    <div className="flex flex-col gap-1.5 border-t border-line pt-2">
      <div className="flex items-center gap-1.5">
        <Button
          variant="outline"
          size="sm"
          className="min-w-0 flex-1 justify-between"
          onClick={companion.onOpen}
        >
          <span className="truncate">
            {ctrl.openSecondWindow(companion.name)}
          </span>
          <ExternalLinkIcon aria-hidden="true" className="size-3.5 shrink-0" />
        </Button>
        <CopyCompanionLinkButton companion={companion} />
      </div>
      <p className="text-micro leading-snug text-fg-muted">
        {ctrl.secondWindowSessionHint}
      </p>
      {blockedWindowUrl !== null ? (
        <a
          href={blockedWindowUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => tourActions.setBlockedWindow(null)}
          className="inline-flex items-center gap-1.5 text-meta font-medium text-attention underline underline-offset-2"
        >
          <ExternalLinkIcon aria-hidden="true" className="size-3 shrink-0" />
          <span>{demoWords.openInNewTab}</span>
        </a>
      ) : null}
    </div>
  );
}

interface ShowcasePersonPopoverProps {
  readonly person: TabPerson;
  readonly companion: CompanionActions;
  readonly serverStopped: boolean;
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly onClose: () => void;
  readonly onSwitchInPlace: (userId: string) => void;
  readonly onAllPeople: () => void;
}

export function ShowcasePersonPopover(
  props: ShowcasePersonPopoverProps,
): ReactNode {
  const { person, companion, serverStopped, open, onOpenChange } = props;
  const demoWords = useWords("demo");
  const showcaseWords = useWords("showcase");
  const [choosing, setChoosing] = useState(false);
  const roleInfo = roleForPerson(person, showcaseWords);
  const trigger = (
    <Button
      variant="ghost"
      size="sm"
      data-tour="demo:person"
      aria-label={demoWords.person(person.name)}
      title={showcaseWords.personChipLabel(person.name)}
      onClick={serverStopped ? props.onAllPeople : undefined}
      className="mn-demo-person-chip shrink-0"
    >
      <span className="mn-demo-person-avatar">
        <Avatar
          name={person.name}
          initials={initialsOf(person.name)}
          colour={null}
          size="sm"
          decorative
        />
      </span>
      <span className="mn-demo-person-name hidden sm:inline">
        {roleInfo.name}
      </span>
      <span aria-hidden="true" className="mn-demo-role-sep hidden sm:inline">
        ·
      </span>
      <span className="mn-demo-role-text hidden sm:inline">
        {roleInfo.role}
      </span>
      {!serverStopped ? (
        <ChevronDownIcon
          aria-hidden="true"
          className="hidden size-3 text-fg-muted sm:inline"
        />
      ) : null}
    </Button>
  );

  if (serverStopped) return trigger;

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (next) setChoosing(false);
        onOpenChange(next);
      }}
    >
      <PopoverTrigger render={trigger} />
      <PopoverContent
        finalFocus={!choosing}
        data-surface="demo"
        align="start"
        className="w-76 max-w-[calc(100vw-1.5rem)] p-3.5 data-closed:hidden"
      >
        <div className="flex flex-col gap-3 text-ui">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-fg">
              {demoWords.switchDesk}
            </span>
            <span className="text-micro text-fg-muted">
              {demoWords.scopeWindowHint}
            </span>
          </div>
          <div className="flex flex-col gap-0.5">
            {DEMO_PEOPLE.map((c) => {
              const cur = c.userId === person.userId;
              const cls = cur ? "bg-selected font-medium" : "hover:bg-subtle";
              return (
                <button
                  key={c.userId}
                  type="button"
                  onClick={() => {
                    props.onClose();
                    props.onSwitchInPlace(c.userId);
                  }}
                  className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-control px-2 py-1.5 text-start text-fg ${cls}`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <Avatar
                      name={c.name}
                      initials={initialsOf(c.name)}
                      colour={null}
                      size="sm"
                      decorative
                    />
                    <span className="min-w-0 truncate">{c.name}</span>
                  </span>
                  {cur ? (
                    <CheckIcon
                      aria-hidden="true"
                      className="size-3.5 shrink-0 text-fg-accent"
                    />
                  ) : null}
                </button>
              );
            })}
          </div>
          <div className="flex flex-col gap-2 border-t border-line pt-2.5">
            <button
              type="button"
              onClick={companion.onOpen}
              className="mn-demo-proof-card items-center"
            >
              <span aria-hidden="true" className="mn-demo-proof-icon">
                <Columns2Icon className="size-3.5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-fg">
                  {showcaseWords.controls.openSecondWindow(companion.name)}
                </span>
                <span className="block text-meta text-fg-muted">
                  {demoWords.openSecondWindowHint}
                </span>
              </span>
              <ExternalLinkIcon
                aria-hidden="true"
                className="size-3.5 shrink-0 text-fg-muted"
              />
            </button>
            <div className="flex items-center justify-between gap-2">
              <p className="text-micro leading-snug text-fg-muted">
                {showcaseWords.controls.secondWindowSessionHint}
              </p>
              <CopyCompanionLinkButton companion={companion} />
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start text-fg-muted"
              onClick={() => {
                // The chooser takes focus at its heading as this popover closes.
                setChoosing(true);
                props.onClose();
                props.onAllPeople();
              }}
            >
              {demoWords.allPeople}
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
