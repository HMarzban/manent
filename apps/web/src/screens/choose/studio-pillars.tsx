// Relocated right-column archival studio capability ledger, spec strip and Tour tip on Choose who you are.
import { useWords } from "@manent/ui";
import {
  CompassIcon,
  FileTextIcon,
  LayersIcon,
  WifiOffIcon,
} from "lucide-react";
import { Fragment } from "react";
import type { ReactNode } from "react";
import { useEnvironment } from "../../services/context.tsx";

const PILLAR_ICONS = [FileTextIcon, WifiOffIcon, LayersIcon] as const;

/** Archival capability ledger, recessed spec micro-bar and quiet Tour tip rendered below the live folio. */
export function StudioPillars(): ReactNode {
  const onDesktop = useEnvironment().where.shell === "desktop";
  const words = useWords("choose");
  const pillars = onDesktop ? words.pillarsDesktop : words.pillars;
  const tourTip = onDesktop ? words.tourTipDesktop : words.tourTip;
  return (
    <div className="mt-2.5 flex flex-col gap-2 animate-in fade-in-0 duration-(--dur-fast) ease-out">
      <div className="mn-choose-pillars-panel">
        <ul aria-label={words.pillarsLabel} className="divide-y divide-line">
          {pillars.map((pillar, index) => {
            const Icon = PILLAR_ICONS[index] ?? FileTextIcon;
            return (
              <li
                key={pillar.title}
                className="mn-choose-pillar flex items-start gap-2.5 px-3 py-2"
              >
                <span
                  aria-hidden="true"
                  className="mn-choose-pillar-icon mt-0.5"
                >
                  <Icon className="size-icon shrink-0" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="text-meta font-semibold text-fg">
                    {pillar.title}
                  </span>
                  <span className="text-meta text-fg-muted">{pillar.body}</span>
                </span>
              </li>
            );
          })}
        </ul>
        <div className="mn-choose-spec-strip flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
          {words.studioSpecs.map((spec, index) => (
            <Fragment key={spec}>
              {index > 0 ? (
                <span aria-hidden="true" className="text-fg-muted">
                  ·
                </span>
              ) : null}
              <span className="whitespace-nowrap">{spec}</span>
            </Fragment>
          ))}
        </div>
      </div>
      <p className="flex items-start gap-2 px-0.5 text-meta text-fg-muted">
        <CompassIcon
          aria-hidden="true"
          className="mt-0.5 size-icon shrink-0 text-fg-accent"
        />
        <span>{tourTip}</span>
      </p>
    </div>
  );
}
