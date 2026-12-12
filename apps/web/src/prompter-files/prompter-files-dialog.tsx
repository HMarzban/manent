// The desktop Prompter files consequence dialog: Encoding (UTF-8 / Windows-1252 / UTF-8 with BOM / Windows-1256) and Write to with Choose….
import { isPrompterEncoding } from "@manent/sync-protocol";
import {
  Button,
  ConsequenceDialog,
  Input,
  Label,
  RadioGroup,
  RadioGroupItem,
  useWords,
} from "@manent/ui";
import { useEffect, useId, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { useDocumentTitle } from "../screens/document/use-document-title.ts";
import { useEnvironment } from "../services/context.tsx";
import { startPrompterFiles } from "./store.ts";
import type { PrompterFilesEncoding } from "./store.ts";

export function PrompterFilesDialog(props: {
  readonly rundownId: string;
  onClose(): void;
}): ReactNode {
  const { rundownId, onClose } = props;
  const words = useWords("prompterFiles");
  const { desktop } = useEnvironment();
  const title = useDocumentTitle(rundownId);
  const [encoding, setEncoding] = useState<PrompterFilesEncoding>("utf-8");
  const [folder, setFolder] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);
  const id = useId();
  const encodingId = `${id}-encoding`;
  const placeId = `${id}-place`;
  const encodingOptions = useMemo<
    readonly {
      readonly value: PrompterFilesEncoding;
      readonly label: string;
      readonly help?: string;
    }[]
  >(
    () => [
      { value: "utf-8", label: words.utf8 },
      {
        value: "windows-1252",
        label: words.windows1252,
        help: words.windows1252Help,
      },
      { value: "utf-8-bom", label: words.utf8Bom, help: words.utf8BomHelp },
      {
        value: "windows-1256",
        label: words.windows1256,
        help: words.windows1256Help,
      },
    ],
    [words],
  );

  useEffect(() => {
    setEncoding("utf-8");
    setFolder("");
    setSubmitting(false);
    setRefusal(null);
  }, [rundownId]);

  useEffect(() => {
    if (desktop === null) return undefined;
    return desktop.onMessage((message) => {
      if (message.t !== "directory_chosen" || message.path === null) return;
      setFolder(message.path);
      setRefusal(null);
    });
  }, [desktop]);

  const emptyPlace = folder.trim() === "";

  const handleChoose = (): void => {
    desktop?.send({ v: 1, t: "choose_directory" });
  };

  const handleSubmit = (): void => {
    if (submitting || emptyPlace) return;
    setSubmitting(true);
    setRefusal(null);
    void startPrompterFiles({ rundownId, folder, encoding, words }).then(
      (result) => {
        setSubmitting(false);
        if (!result.ok) setRefusal(result.refusal);
      },
    );
  };

  return (
    <ConsequenceDialog
      open
      title={words.title(title)}
      body={words.body}
      action={words.action}
      busyLabel={submitting ? words.writingAction : null}
      refusal={refusal}
      disabledReason={emptyPlace ? words.emptyPlaceReason : undefined}
      destructive={false}
      onAction={handleSubmit}
      onCancel={onClose}
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <span id={encodingId} className="text-ui font-medium text-fg">
            {words.encodingLabel}
          </span>
          <RadioGroup
            aria-labelledby={encodingId}
            value={encoding}
            onValueChange={(value) => {
              if (isPrompterEncoding(value)) {
                setEncoding(value);
                setRefusal(null);
              }
            }}
          >
            {encodingOptions.map((opt) => {
              const labelId = `${id}-${opt.value}`;
              const helpId =
                opt.help !== undefined ? `${id}-${opt.value}-help` : undefined;
              const row = (
                <label
                  key={opt.value}
                  className="flex cursor-pointer items-center gap-2 text-ui text-fg"
                >
                  <RadioGroupItem
                    value={opt.value}
                    aria-labelledby={labelId}
                    aria-describedby={helpId}
                  />
                  <span id={labelId}>{opt.label}</span>
                </label>
              );
              return opt.help === undefined ? (
                row
              ) : (
                <div key={opt.value} className="flex flex-col gap-1">
                  {row}
                  <p id={helpId} className="ps-6 text-meta text-fg-muted">
                    {opt.help}
                  </p>
                </div>
              );
            })}
          </RadioGroup>
        </div>

        <div className="flex flex-col gap-1.5" data-tour="prompter_files:place">
          <Label htmlFor={placeId}>{words.placeLabel}</Label>
          <div className="flex items-center gap-2">
            <Input
              id={placeId}
              type="text"
              value={folder}
              disabled={submitting}
              className="min-w-0 flex-1"
              onChange={(event) => {
                setFolder(event.target.value);
                setRefusal(null);
              }}
            />
            <Button
              type="button"
              variant="outline"
              disabled={submitting}
              aria-label={words.chooseLabel}
              onClick={handleChoose}
            >
              {words.choose}
            </Button>
          </div>
        </div>
      </div>
    </ConsequenceDialog>
  );
}
