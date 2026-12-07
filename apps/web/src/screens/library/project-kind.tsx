// A kind of project as the Library shows it: its word and its icon.
import { useWords } from "@manent/ui";
import type { UiWordTables } from "@manent/ui";
import {
  BookOpenIcon,
  ClapperboardIcon,
  DramaIcon,
  Gamepad2Icon,
  HeadphonesIcon,
  MicVocalIcon,
  NewspaperIcon,
  TvIcon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import type { ProjectKind } from "../../services/ports.ts";

const KIND_ICONS: Readonly<Record<ProjectKind, LucideIcon>> = Object.freeze({
  film: ClapperboardIcon,
  series: TvIcon,
  show: MicVocalIcon,
  news: NewspaperIcon,
  podcast: HeadphonesIcon,
  book: BookOpenIcon,
  game: Gamepad2Icon,
  stage_play: DramaIcon,
});

const isProjectKind = (kind: string): kind is ProjectKind => kind in KIND_ICONS;

export interface ProjectCardEntry {
  readonly kind: ProjectKind;
  readonly label: string;
  readonly description: string;
}

/** Reactive localized New project cards with narrowed `ProjectKind` discriminants. */
export function useProjectCards(): readonly ProjectCardEntry[] {
  return useWords("newProjectCards").filter((card): card is ProjectCardEntry =>
    isProjectKind(card.kind),
  );
}

/** The kind's word, as its New project card names it. */
export function kindLabel(
  kind: ProjectKind,
  cards: UiWordTables["newProjectCards"],
): string {
  return cards.find((card) => card.kind === kind)?.label ?? "";
}

/** The kind's icon, beside the kind's word or a title, so it is hidden from assistive technology. */
export function KindIcon(props: {
  kind: ProjectKind;
  className?: string;
}): ReactNode {
  const Icon = KIND_ICONS[props.kind];
  return <Icon aria-hidden="true" className={props.className} />;
}
