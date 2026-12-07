// Thin RTL-aware wrappers around hash-locked stock primitives (never edit files in components/stock/).
import { XIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { useWords } from "../../i18n-react/index.ts";
import { Button } from "../stock/button.tsx";
import {
  ContextMenuContent as StockContextMenuContent,
  ContextMenuSubContent as StockContextMenuSubContent,
} from "../stock/context-menu.tsx";
import {
  DialogClose,
  DialogContent as StockDialogContent,
} from "../stock/dialog.tsx";
import { DropdownMenuSubContent as StockDropdownMenuSubContent } from "../stock/dropdown-menu.tsx";

export function DropdownMenuSubContent({
  side = "inline-end",
  ...props
}: ComponentProps<typeof StockDropdownMenuSubContent>): ReactNode {
  return <StockDropdownMenuSubContent side={side} {...props} />;
}

export function ContextMenuContent({
  side = "inline-end",
  ...props
}: ComponentProps<typeof StockContextMenuContent>): ReactNode {
  return <StockContextMenuContent side={side} {...props} />;
}

export function ContextMenuSubContent({
  side = "inline-end",
  ...props
}: ComponentProps<typeof StockContextMenuSubContent>): ReactNode {
  return <StockContextMenuSubContent side={side} {...props} />;
}

export function DialogContent({
  children,
  showCloseButton = true,
  ...props
}: ComponentProps<typeof StockDialogContent>): ReactNode {
  const { dismiss } = useWords("document");
  return (
    <StockDialogContent showCloseButton={false} {...props}>
      {children}
      {showCloseButton && (
        <DialogClose
          data-slot="dialog-close"
          render={
            <Button
              variant="ghost"
              className="absolute top-2 end-2"
              size="icon-sm"
            />
          }
        >
          <XIcon aria-hidden="true" />
          <span className="sr-only">{dismiss}</span>
        </DialogClose>
      )}
    </StockDialogContent>
  );
}
