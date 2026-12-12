// A kept title page stays untouched. Only Save adopts fields into the script.
// Include and Leave out are choices for this download, separate from those edits.
import {
  IMPORT_MAP,
  IMPORT_RECORD_KEY,
  ORIGIN_TITLE_PAGE,
  jsonMap,
  titlePage,
} from "@manent/crdt";
import { importedTitlePage, parseImportRecord } from "@manent/formats";
import { TITLE_PAGE_FIELDS } from "@manent/schema";
import type { TitlePageFields } from "@manent/schema";
import { Button, Segmented, Textarea, useWords } from "@manent/ui";
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import { liveEditor } from "../editor-host/live-editor.ts";
import type { SendRow } from "../screens/send/send-frame.tsx";

interface Credits {
  row: SendRow;
  page: TitlePageFields | null | undefined;
  editing: boolean;
}

export function useExportCredits(
  docId: string,
  type: string | undefined,
): Credits | null {
  const words = useWords("send");
  const labels = useWords("editor").titlePage;
  const names = useWords("names");
  const edit = useWords("menu").edit;
  const editor = liveEditor(docId);
  const doc = editor?.doc;
  const [choice, choose] = useState<string | null>(null);
  const [draft, setDraft] = useState<TitlePageFields | null>(null);
  const titleInput = useRef<HTMLTextAreaElement>(null);
  const editButton = useRef<HTMLButtonElement>(null);
  const editing = draft !== null;
  const wasEditing = useRef(false);
  useLayoutEffect(() => {
    if (editing) titleInput.current?.focus();
    else if (wasEditing.current) editButton.current?.focus();
    wasEditing.current = editing;
  }, [editing]);
  const [revision, refresh] = useReducer((n: number) => n + 1, 0);
  const fields = useMemo(() => doc && titlePage(doc), [doc]);
  const imported = useMemo(() => {
    if (!doc) return null;
    const record = parseImportRecord(
      jsonMap(doc, IMPORT_MAP).get(IMPORT_RECORD_KEY),
    );
    if (!record) return null;
    const page = importedTitlePage(record.kept);
    return page && { ...page, from: record.from };
  }, [doc]);
  useEffect(() => {
    choose(null);
    setDraft(null);
    return fields?.subscribe(() => refresh());
  }, [fields]);
  const stored = useMemo(() => {
    void revision;
    return fields?.fields();
  }, [fields, revision]);
  if (
    !stored ||
    !fields ||
    !editor ||
    (type !== "pdf" && type !== "fdx" && type !== "fountain") ||
    editor.pagination()?.profile.format === "manuscript"
  )
    return null;
  const adopted = TITLE_PAGE_FIELDS.some((key) => stored[key] !== "");
  if (!adopted && !imported) return null;
  const page = adopted ? stored : imported!.fields;
  const same = imported?.from === type;
  const fallback = adopted ? "include" : same ? "original" : "omit";
  const mode = choice === "original" && !same ? fallback : (choice ?? fallback);
  const preview =
    mode === "original"
      ? imported?.original
      : TITLE_PAGE_FIELDS.map((key) => page[key])
          .filter(Boolean)
          .join("\n");
  const save = () => {
    if (!draft || !editor.editable) return;
    for (const key of TITLE_PAGE_FIELDS) {
      if (stored[key] !== draft[key])
        fields.set(key, draft[key], ORIGIN_TITLE_PAGE);
    }
    setDraft(null);
    choose("include");
  };
  const content =
    draft !== null ? (
      <div className="flex flex-col gap-2">
        <div className="grid max-h-64 gap-2 overflow-y-auto">
          {TITLE_PAGE_FIELDS.filter(
            (key) =>
              !["summary", "cast", "setting"].includes(key) ||
              draft[key] !== "",
          ).map((key) => (
            <label key={key} className="text-meta text-fg-muted">
              {labels[key]}
              <Textarea
                ref={key === "title" ? titleInput : undefined}
                dir="auto"
                rows={key === "contact" ? 3 : 1}
                aria-label={labels[key]}
                defaultValue={draft[key]}
                onInput={(event) =>
                  setDraft({ ...draft, [key]: event.currentTarget.value })
                }
              />
            </label>
          ))}
        </div>
        <div className="flex gap-2">
          <Button
            size="sm"
            disabled={
              !TITLE_PAGE_FIELDS.some((key) => draft[key].trim() !== "")
            }
            onClick={save}
          >
            {names.save}
          </Button>
          <Button size="sm" variant="outline" onClick={() => setDraft(null)}>
            {names.cancel}
          </Button>
        </div>
      </div>
    ) : (
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Segmented
            label={words.credits}
            value={mode}
            options={[
              { value: "include", label: words.includeCredits },
              { value: "omit", label: words.omitCredits },
              ...(same
                ? [{ value: "original", label: words.originalCredits }]
                : []),
            ]}
            onChange={choose}
          />
          {editor.editable ? (
            <Button
              ref={editButton}
              size="sm"
              variant="outline"
              onClick={() => setDraft(page)}
            >
              {edit}
            </Button>
          ) : null}
        </div>
        <div
          dir="auto"
          className="max-h-40 overflow-y-auto whitespace-pre-wrap rounded-control border border-line px-3 py-2"
        >
          {preview}
        </div>
        <p className="text-meta text-fg-muted">
          {mode === "original"
            ? words.keepOriginal
            : mode === "omit"
              ? type === "pdf"
                ? words.omitPdf
                : words.omitSource
              : words.includePage}
        </p>
      </div>
    );
  return {
    row: { id: "credits", content },
    page: mode === "original" ? undefined : mode === "omit" ? null : page,
    editing,
  };
}
