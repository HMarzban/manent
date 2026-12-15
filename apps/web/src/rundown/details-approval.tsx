// Details → Rundown approval switch: while on, a story reaches the prompter only when a person approves it.
import { Label, Switch, useWords } from "@manent/ui";
import { useEffect, useId, useState } from "react";
import type { ReactNode } from "react";
import { postPrompterApproval } from "../prompter/approval-http.ts";
import { usePrompterRuntime } from "../prompter/prompter-session.ts";
import { useEnvironment, useServices } from "../services/context.tsx";
import { readPerson } from "../session.ts";

const SYNC_WAIT_MS = 5_000;

export function DetailsApproval(props: {
  readonly docId: string;
  readonly required: boolean;
  readonly canEdit: boolean;
}): ReactNode {
  const { docId, required, canEdit } = props;
  const services = useServices();
  const { tabStorage, schedule } = useEnvironment();
  const { online, canSend } = usePrompterRuntime(docId);
  const words = useWords("prompterApproval");
  const switchId = useId();
  const hintId = useId();
  /** What the person asked for, until the synced rundown says the same or `SYNC_WAIT_MS` passes. */
  const [asked, setAsked] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);

  useEffect(() => setAsked(null), [required]);
  useEffect(
    () =>
      asked === null || saving
        ? undefined
        : schedule(() => setAsked(null), SYNC_WAIT_MS),
    [asked, saving, schedule],
  );

  const allowed = canEdit && canSend;
  if (!required && !allowed && (online || !canEdit)) return null;
  const shown = asked ?? required;
  const unavailable = !online
    ? words.ruleNeedsConnection
    : allowed
      ? null
      : words.ruleNeedsAccess;

  const change = async (next: boolean): Promise<void> => {
    setAsked(next);
    setSaving(true);
    setRefusal(null);
    const person = readPerson(tabStorage);
    const outcome = await postPrompterApproval(
      { docId, required: next },
      person?.userId === services.userId ? person.token : null,
    );
    setSaving(false);
    if (outcome.ok) return;
    setAsked(null);
    setRefusal(
      outcome.code === "in_air_window"
        ? words.ruleOnAir
        : outcome.code === "forbidden"
          ? words.ruleNeedsAccess
          : words.ruleUnchanged,
    );
  };

  return (
    <div className="flex flex-col gap-2 border-t border-line pt-3">
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={switchId} className="text-ui font-medium text-fg">
          {words.ruleLabel}
        </Label>
        <Switch
          id={switchId}
          aria-describedby={hintId}
          checked={shown}
          disabled={unavailable !== null || saving}
          onCheckedChange={(checked) => void change(checked)}
        />
      </div>
      <p id={hintId} className="text-meta text-fg-muted">
        {shown ? words.ruleHint : `${words.ruleHint} ${words.ruleTakesOff}`}
      </p>
      {unavailable !== null ? (
        <p className="text-meta text-fg">{unavailable}</p>
      ) : null}
      {refusal !== null ? (
        <p role="alert" className="text-meta text-fg">
          {refusal}
        </p>
      ) : null}
    </div>
  );
}
