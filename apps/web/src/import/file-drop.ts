// A file dropped anywhere on the window is imported; a drag of anything else is left to the page.
import type { DragEvent } from "react";
import type { PersonServices } from "../services/ports.ts";
import { captureFileOpen } from "./file-intake.ts";
import { readImportFiles } from "./file-picker.ts";

function onDragOver(event: DragEvent): void {
  if (!event.dataTransfer.types.includes("Files")) return;
  // the browser would otherwise refuse the drop, or open the file in place of the app
  event.preventDefault();
  event.dataTransfer.dropEffect = "copy";
}

/** Only the shell that received the drop may import its files. */
export function useFileDrop(services: PersonServices) {
  return {
    onDragOver,
    async onDrop(event: DragEvent): Promise<void> {
      const { files } = event.dataTransfer;
      if (files.length === 0) return;
      event.preventDefault();
      const open = captureFileOpen(services);
      // Read before returning to the browser, while the drop still holds the files.
      if (open !== null) await open(await readImportFiles(files));
    },
  };
}
