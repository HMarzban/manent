// A scene's row menu item for starting a comment anchored to that scene heading.
import { DropdownMenuItem, useWords } from "@manent/ui";
import { MessageSquarePlusIcon } from "lucide-react";
import type { ReactNode } from "react";
import { commentsActions, useComments } from "../state/comments.store.ts";

export function CommentSceneItem(props: {
  docId: string;
  headingId: string;
}): ReactNode {
  const { docId, headingId } = props;
  const commentsWords = useWords("comments");
  const { canComment } = useComments(docId);
  if (!canComment) return null;
  return (
    <DropdownMenuItem
      className="text-ui"
      onClick={() =>
        commentsActions.openPopover(docId, { kind: "scene_comment", headingId })
      }
    >
      <MessageSquarePlusIcon
        aria-hidden="true"
        className="size-icon text-fg-muted"
      />
      <span>{commentsWords.commentOnSceneCommand}</span>
    </DropdownMenuItem>
  );
}
