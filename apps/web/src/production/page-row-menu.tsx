// A page's row menu in the Pages tab, from its handle, a right-click, the context-menu key or Shift+F10: the page
// operations on the chosen pages, each said as its command says it.
import type { CommandId } from "@manent/commands";
import {
  Button,
  CommandMenuIcon,
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  useCommands,
  useWords,
} from "@manent/ui";
import { EllipsisIcon } from "lucide-react";
import type { ReactNode } from "react";

const PAGE_OPERATIONS: readonly CommandId[] = Object.freeze([
  "production.lockPages",
  "production.lockAPages",
  "production.renumber",
]);

/** An entry drawn as `Item`; one that cannot run says why in its tooltip. */
function Entry(props: {
  id: CommandId;
  Item: typeof DropdownMenuItem | typeof ContextMenuItem;
}): ReactNode {
  const { id, Item } = props;
  const { service } = useCommands();
  const readoutWords = useWords("readout");
  const state = service.state(id);
  if (!state.visible) return null;
  const item = (
    <Item disabled={!state.enabled} onClick={() => service.run(id, "menu")}>
      <CommandMenuIcon id={id} />
      <span>{state.label}</span>
    </Item>
  );
  if (state.whyNot === null) return item;
  return (
    <Tooltip>
      <TooltipTrigger render={item} />
      <TooltipContent>
        {readoutWords.unavailable(state.label, state.whyNot)}
      </TooltipContent>
    </Tooltip>
  );
}

/** `children` draws the row with the menu's handle in it; `onOpen` chooses the row first when it is not chosen. */
export function PageRowMenu(props: {
  /** The row's page label, which names its handle. */
  label: string;
  onOpen(): void;
  children(handle: ReactNode): ReactNode;
}): ReactNode {
  const documentWords = useWords("document");
  const opened = (open: boolean): void => {
    if (open) props.onOpen();
  };
  const handle = (
    // the handle's own click opens the menu, never the row
    <span key="menu" onClick={(event) => event.stopPropagation()}>
      <DropdownMenu onOpenChange={opened}>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={documentWords.rowMenuName(props.label)}
            />
          }
        >
          <EllipsisIcon aria-hidden="true" className="size-icon" />
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          {PAGE_OPERATIONS.map((id) => (
            <Entry key={id} id={id} Item={DropdownMenuItem} />
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </span>
  );
  return (
    <ContextMenu onOpenChange={opened}>
      <ContextMenuTrigger>{props.children(handle)}</ContextMenuTrigger>
      <ContextMenuContent>
        {PAGE_OPERATIONS.map((id) => (
          <Entry key={id} id={id} Item={ContextMenuItem} />
        ))}
      </ContextMenuContent>
    </ContextMenu>
  );
}
