// ProseMirror-free Demo Tour editor port and registry: safe for apps/web/src/demo/ to import without pulling the editor chunk.

export interface DemoPoint {
  readonly x: number;
  readonly y: number;
}

export interface DemoRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface DemoBlockMatch {
  readonly blockType?: string;
  readonly includes: string;
  /** Optional 1-based scene number (matches `num` attr or scene heading order). */
  readonly sceneNumber?: number;
  /** Optional preceding character cue name (case-insensitive trimmed match). */
  readonly afterCharacter?: string;
  /** When true, prefers a block currently intersecting the editor scroller viewport. */
  readonly visible?: boolean;
}

type FencedBlock =
  | {
      readonly kind: "inserted";
      readonly blockId: string;
      expectedText: string;
    }
  | {
      readonly kind: "replaced";
      readonly blockId: string;
      readonly originalText: string;
      expectedText: string;
    };

export interface DemoEditFence {
  readonly docId: string;
  readonly blocks: Map<string, FencedBlock>;
}

export interface EditorDemoPort {
  readonly docId: string;
  findBlock(match: DemoBlockMatch): {
    readonly blockId: string;
    readonly rect: DemoRect;
  } | null;
  placeCaret(
    blockId: string,
    edge: "start" | "end" | "afterMatch",
    matchText?: string,
  ): DemoPoint | null;
  selectText(blockId: string, substring: string): DemoPoint | null;
  insertBlockAfter(
    afterBlockId: string,
    element: string,
    fence: DemoEditFence,
  ): string | null;
  insertText(blockId: string, text: string, fence: DemoEditFence): boolean;
  deleteBack(blockId: string, chars: number, fence: DemoEditFence): boolean;
  replaceRange(
    blockId: string,
    from: string,
    to: string,
    fence: DemoEditFence,
  ): boolean;
  acceptAutocomplete(
    blockId: string,
    remainingText: string,
    fence: DemoEditFence,
  ): boolean;
  scrollToPage(pageNumber: number): Promise<boolean>;
  beginEditFence(): DemoEditFence;
  /** Runs directly on CrdtDoc with untracked origin BEFORE unmount/navigate; never touches human edits. */
  revertEditFence(fence: DemoEditFence): void;
}

const ports = new Map<string, EditorDemoPort>();
const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of listeners) listener();
}

export function editorDemoPort(docId: string): EditorDemoPort | null {
  return ports.get(docId) ?? null;
}

/** Registers a live editor's demo port; the returned disposer unregisters only this exact instance. */
export function registerEditorDemoPort(port: EditorDemoPort): () => void {
  ports.set(port.docId, port);
  notify();
  return () => {
    if (ports.get(port.docId) !== port) return;
    ports.delete(port.docId);
    notify();
  };
}

/** Fires when a demo port registers or leaves: usable with `useSyncExternalStore` or async waiters. */
export function subscribeEditorDemoPorts(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
