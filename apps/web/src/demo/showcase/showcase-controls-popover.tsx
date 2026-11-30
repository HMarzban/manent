// Three-band blast-radius Controls popover content for the unified Demo Showcase Rail.
import type { ShowcaseSpeed } from "@manent/demo";
import type { StudioPaletteId } from "@manent/settings";
import {
  Button,
  DEMO_WORDS,
  PopoverContent,
  SHOWCASE_WORDS,
  Segmented,
  Switch,
} from "@manent/ui";
import { useRouter } from "@tanstack/react-router";
import { MoonIcon, SunIcon } from "lucide-react";
import { useCallback, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import { runAppearanceTransition } from "../../screens/preferences/view-transition.ts";
import { useServices } from "../../services/context.tsx";
import type { ConnectionControl } from "../connection-transport.ts";
import { ConnectionChoice } from "../connection.tsx";
import { ResetControl } from "../reset-control.tsx";
import { ServerStatusControl } from "../server-status-control.tsx";
import type { DemoControl } from "../use-demo.ts";
import { WritersControl } from "../writers-control.tsx";
import { CompanionLaunchSection } from "./showcase-person-popover.tsx";
import type { CompanionActions } from "./showcase-person-popover.tsx";
import type { ShowcaseController } from "./use-showcase.ts";

const CTRL = SHOWCASE_WORDS.controls;
const SPEEDS: readonly ShowcaseSpeed[] = [0.75, 1, 1.5];
const SPEED_OPTIONS = Object.freeze([
  { value: "0.75", label: CTRL.speedSlow },
  { value: "1", label: CTRL.speedNormal },
  { value: "1.5", label: CTRL.speedFast },
]);
const QUICK_PALETTES: readonly { id: StudioPaletteId; label: string }[] =
  Object.freeze([
    { id: "studio", label: CTRL.paletteStudio },
    { id: "clothbound", label: CTRL.paletteClothbound },
    { id: "nightfreq", label: CTRL.paletteNightfreq },
  ]);
const TONE_CLS = {
  default: ["text-fg-muted", "text-fg-muted"],
  ok: ["text-fg-muted", "text-ok"],
  attention: ["text-attention", "text-attention"],
} as const;

function useSetting<K extends "appearance.theme" | "appearance.palette">(
  key: K,
) {
  const { settings } = useServices();
  const sub = useCallback(
    (fn: () => void) => settings.subscribe(key, fn),
    [settings, key],
  );
  const get = () => settings.get(key);
  return useSyncExternalStore(sub, get, get);
}

function ScopeCard(props: {
  title: string;
  hint: string;
  tone?: keyof typeof TONE_CLS;
  scope?: "attention" | "danger";
  children: ReactNode;
}): ReactNode {
  const [tCls, hCls] = TONE_CLS[props.tone ?? "default"];
  return (
    <div className="mn-demo-scope-card" data-scope={props.scope}>
      <div className="flex items-center justify-between gap-2">
        <span
          className={`text-micro font-semibold tracking-wide uppercase ${tCls}`}
        >
          {props.title}
        </span>
        <span className={`text-micro ${hCls}`}>{props.hint}</span>
      </div>
      {props.children}
    </div>
  );
}

interface ShowcaseControlsPopoverProps {
  readonly showcase: ShowcaseController;
  readonly companion: CompanionActions;
  readonly sideTab: string | null;
  readonly docId: string | null;
  readonly signedIn: boolean;
  readonly unreachable: string | null;
  readonly serverStopped: boolean;
  readonly control: DemoControl | null;
  readonly connection: ConnectionControl | null;
  readonly onClose: () => void;
  readonly onEnterCleanWorkspace: () => void;
}

export function ShowcaseControlsPopover(
  props: ShowcaseControlsPopoverProps,
): ReactNode {
  const { showcase, companion, docId, serverStopped, control } = props;
  const { settings } = useServices();
  const router = useRouter();
  const theme = useSetting("appearance.theme");
  const palette = useSetting("appearance.palette");
  const isDark =
    theme === "dark" ||
    (theme === "system" &&
      typeof document !== "undefined" &&
      document.documentElement.getAttribute("data-theme") === "dark");
  const activePalette =
    QUICK_PALETTES.find((p) => p.id === palette)?.label ?? CTRL.paletteStudio;

  const updateAppearance = (
    originEl: HTMLElement | null,
    change:
      | { kind: "iris"; next: "light" | "dark" }
      | { kind: "crossfade"; id: StudioPaletteId; label: string },
  ) => {
    showcase.noteUserOverride("appearance");
    const mutate =
      change.kind === "iris"
        ? () => settings.set("appearance.theme", change.next)
        : () => settings.set("appearance.palette", change.id);
    runAppearanceTransition({ originEl, kind: change.kind, mutate });
    const pal = change.kind === "iris" ? activePalette : change.label;
    const dark = change.kind === "iris" ? change.next === "dark" : isDark;
    showcase.pushFeedback(
      SHOWCASE_WORDS.feedback.theme(
        pal,
        dark ? CTRL.themeDark : CTRL.themeLight,
      ),
    );
  };

  return (
    <PopoverContent
      data-surface="demo"
      align="end"
      alignOffset={props.sideTab !== null ? 232 : 0}
      className="max-h-[82dvh] w-[min(25rem,calc(100vw-1.5rem))] overflow-y-auto p-3.5 data-closed:hidden"
    >
      <div className="mn-demo-scope-stack text-ui">
        <p className="text-meta text-fg-muted">{DEMO_WORDS.proofLabSubtitle}</p>

        <ScopeCard
          title={DEMO_WORDS.scopeWindow}
          hint={DEMO_WORDS.scopeWindowHint}
          tone="ok"
        >
          {props.connection !== null ? (
            <ConnectionChoice
              control={props.connection}
              tour={false}
              fullWidth
            />
          ) : null}

          <div className="flex flex-col gap-1.5 border-t border-line pt-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-micro font-medium text-fg-muted">
                {CTRL.themeHeading}
              </span>
              <div className="flex items-center gap-1">
                {(["light", "dark"] as const).map((next) => {
                  const dark = next === "dark";
                  const active = dark ? isDark : !isDark;
                  const Icon = dark ? MoonIcon : SunIcon;
                  return (
                    <Button
                      key={next}
                      variant={active ? "outline" : "ghost"}
                      size="sm"
                      aria-pressed={active}
                      className="h-6 gap-1 px-2 text-micro"
                      onClick={(e) =>
                        updateAppearance(e.currentTarget, {
                          kind: "iris",
                          next,
                        })
                      }
                    >
                      <Icon aria-hidden="true" className="size-3" />
                      <span>{dark ? CTRL.themeDark : CTRL.themeLight}</span>
                    </Button>
                  );
                })}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1">
              {QUICK_PALETTES.map((p) => (
                <Button
                  key={p.id}
                  variant={palette === p.id ? "outline" : "ghost"}
                  size="sm"
                  aria-pressed={palette === p.id}
                  className="h-6 px-2 text-micro"
                  onClick={(e) =>
                    updateAppearance(e.currentTarget, {
                      kind: "crossfade",
                      id: p.id,
                      label: p.label,
                    })
                  }
                >
                  {p.label}
                </Button>
              ))}
              <Button
                variant="ghost"
                size="sm"
                className="ms-auto h-6 px-2 text-micro text-fg-muted hover:text-fg"
                onClick={() => {
                  props.onClose();
                  void router.navigate({ href: "/preferences/appearance" });
                }}
              >
                {CTRL.allPalettes}
              </Button>
            </div>
            <p className="text-micro text-fg-muted">{CTRL.themeHint}</p>
          </div>

          <div className="flex flex-col gap-1.5 border-t border-line pt-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-micro font-medium text-fg-muted">
                {CTRL.playback}
              </span>
              <Segmented
                label={CTRL.playback}
                size="sm"
                value={String(showcase.state.speed)}
                options={SPEED_OPTIONS}
                onChange={(val) => {
                  const next = SPEEDS.find((s) => String(s) === val);
                  if (next !== undefined) showcase.setSpeed(next);
                }}
              />
            </div>
            <label className="flex cursor-pointer items-center justify-between gap-2 text-meta text-fg">
              <span>{CTRL.autoAdvance}</span>
              <Switch
                checked={showcase.state.autoAdvance}
                aria-label={CTRL.autoAdvance}
                onCheckedChange={showcase.setAutoAdvance}
              />
            </label>
          </div>

          <CompanionLaunchSection companion={companion} />
        </ScopeCard>

        <ScopeCard
          title={DEMO_WORDS.scopeScript}
          hint={DEMO_WORDS.scopeScriptHint}
        >
          {docId === null ? (
            <div className="flex items-center justify-between gap-2 rounded-control border border-line bg-overlay px-2.5 py-2">
              <p className="text-meta leading-snug text-fg-muted">
                {CTRL.writersNonScript}
              </p>
              <Button
                variant="outline"
                size="sm"
                className="shrink-0"
                onClick={() => {
                  props.onClose();
                  showcase.goTo(2);
                }}
              >
                {CTRL.jumpToWritersRoom}
              </Button>
            </div>
          ) : (
            <WritersControl
              docId={docId}
              signedIn={props.signedIn}
              unreachable={props.unreachable}
            />
          )}
        </ScopeCard>

        <ScopeCard
          title={DEMO_WORDS.scopeAll}
          hint={DEMO_WORDS.scopeAllHint}
          tone="attention"
          scope={serverStopped ? "danger" : "attention"}
        >
          {control !== null ? (
            <div className="grid grid-cols-2 items-end gap-2">
              <ServerStatusControl
                {...control}
                resetting={false}
                inline={false}
                onAction={props.onClose}
              />
              <ResetControl {...control} />
            </div>
          ) : null}
          <p className="text-micro leading-snug text-fg-muted">
            {DEMO_WORDS.allWindowsNote}
          </p>
        </ScopeCard>

        <div className="flex flex-col gap-1 border-t border-line pt-2">
          <Button
            variant="ghost"
            size="sm"
            aria-label={SHOWCASE_WORDS.startCleanWorkspaceLabel}
            className="w-full justify-start text-fg-muted hover:text-fg"
            onClick={props.onEnterCleanWorkspace}
          >
            {SHOWCASE_WORDS.startCleanWorkspace}
          </Button>
        </div>
      </div>
    </PopoverContent>
  );
}
