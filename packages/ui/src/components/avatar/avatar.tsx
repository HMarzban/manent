// A person as a circle of their initials over a deterministic geometric motif, in their colour inside a script
// and warm archival tones everywhere else; and the people on a document as a cohesive stack.
// The one motion that repeats is an avatar's while its person types.
import { cn } from "cn";
import { PlusIcon } from "lucide-react";
import type { ReactNode } from "react";
import { useWords } from "../../i18n-react/context.tsx";
import { AvatarArt } from "./avatar-art.tsx";

export type AvatarSize = "sm" | "md" | "lg";

const CIRCLE =
  "mn-avatar relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full leading-none select-none";
const SIZES: Readonly<Record<AvatarSize, string>> = Object.freeze({
  sm: "size-avatar-sm text-micro",
  md: "size-avatar text-micro",
  lg: "size-avatar-lg text-title",
});
const MORE_SIZES: Readonly<Record<AvatarSize, string>> = Object.freeze({
  sm: "h-avatar-sm min-w-avatar-sm px-1 text-micro",
  md: "h-avatar min-w-avatar px-2 text-micro",
  lg: "h-avatar-lg min-w-avatar-lg px-2 text-meta",
});
const PLUS_SIZES: Readonly<Record<AvatarSize, string>> = Object.freeze({
  sm: "size-3",
  md: "size-icon",
  lg: "size-icon-lg",
});
/** `apart`: at most three avatars in a cohesive title-bar stack; `overlapping`: at most two, compact for tight rows. */
type StackLayout = "apart" | "overlapping";
const LAYOUTS: Readonly<
  Record<StackLayout, { shown: number; className: string }>
> = Object.freeze({
  apart: { shown: 3, className: "mn-avatar-stack" },
  overlapping: { shown: 2, className: "mn-avatar-overlap" },
});
// up and down while the person types; under reduced motion the theme stills it, and the initials are underlined
const MOVING =
  "animate-bounce motion-reduce:underline motion-reduce:underline-offset-2";

interface AvatarProps {
  name: string;
  /** null draws a plus in their place: the person not yet chosen ("You"). */
  initials: string | null;
  /** The person's index in the script, 1 to 10; null outside a script or for a person without one. */
  colour: number | null;
  size: AvatarSize;
  /** Inside a control already named by the person, the avatar is hidden from assistive technology. */
  decorative?: boolean;
  /** The person is typing: shown, never said, so that nothing is announced at each key. */
  moving?: boolean;
}

/** Named by `name` as an image, unless `decorative`. */
export function Avatar({
  name,
  initials,
  colour,
  size,
  decorative = false,
  moving = false,
}: AvatarProps): ReactNode {
  return (
    <span
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : name}
      aria-hidden={decorative ? "true" : undefined}
      data-who={colour ?? undefined}
      data-new={initials === null ? "" : undefined}
      className={cn(CIRCLE, SIZES[size], moving && MOVING)}
    >
      {initials === null ? (
        <PlusIcon aria-hidden="true" className={PLUS_SIZES[size]} />
      ) : (
        <>
          <AvatarArt seed={name} />
          <span className="mn-avatar-initials relative z-10">{initials}</span>
        </>
      )}
    </span>
  );
}

interface StackPerson {
  userId: string;
  name: string;
  initials: string;
  /** The person's index in the script, 1 to 10; null for a person without one. */
  colour: number | null;
}

/** The avatars `layout` shows, then a pill counting the rest; nothing for no one. */
export function AvatarStack({
  people,
  size,
  moving,
  layout = "apart",
}: {
  people: readonly StackPerson[];
  size: AvatarSize;
  /** The userIds of the people typing. */
  moving?: ReadonlySet<string>;
  layout?: StackLayout;
}): ReactNode {
  const docWords = useWords("document");
  if (people.length === 0) return null;
  const { shown, className } = LAYOUTS[layout];
  const more = people.length - shown;
  return (
    <span className={cn("inline-flex items-center", className)}>
      {people.slice(0, shown).map((person) => (
        <Avatar
          key={person.userId}
          name={person.name}
          initials={person.initials}
          colour={person.colour}
          size={size}
          moving={moving?.has(person.userId) ?? false}
        />
      ))}
      {more <= 0 ? null : (
        <span
          role="img"
          aria-label={docWords.moreAvatarsName(more)}
          data-more
          className={cn(CIRCLE, MORE_SIZES[size])}
        >
          {docWords.moreAvatars(more)}
        </span>
      )}
    </span>
  );
}

/** How many people have the script open to read only, drawn as the count that ends a stack; nothing for no one. */
export function ViewerCount({ viewers }: { viewers: number }): ReactNode {
  const docWords = useWords("document");
  if (viewers === 0) return null;
  return (
    <span
      role="img"
      aria-label={docWords.moreViewersName(viewers)}
      data-more
      className={cn(CIRCLE, "h-avatar px-2 text-micro whitespace-nowrap")}
    >
      {docWords.moreViewers(viewers)}
    </span>
  );
}
