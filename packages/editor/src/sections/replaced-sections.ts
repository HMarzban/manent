// The binding replaces the entire document even for one edit. Its unchanged
// section nodes retain their identity. Map their markers past the middle
// sections that changed, leaving the transaction and selection untouched.
import type { Node } from "prosemirror-model";
import { Mapping, StepMap } from "prosemirror-transform";

export function replacedSections(before: Node, after: Node) {
  const count = Math.min(before.childCount, after.childCount);
  let first = 0;
  let from = 0;
  while (first < count && before.child(first) === after.child(first)) {
    from += after.child(first).nodeSize;
    first++;
  }
  let tail = 0;
  for (let i = 1; i <= count - first; i++) {
    const section = after.child(after.childCount - i);
    if (section !== before.child(before.childCount - i)) break;
    tail += section.nodeSize;
  }
  const oldEnd = before.content.size - tail;
  const to = after.content.size - tail;
  const mapping = new Mapping([new StepMap([from, oldEnd - from, to - from])]);
  return { from, to, mapping };
}
