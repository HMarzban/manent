// The workspace a command that makes a script puts it in.
import type { PersonServices } from "../services/ports.ts";
import type { HandlerDeps } from "./index.ts";

/** The workspace the Library shows: the one in its search, else the person's first, else the person's own desk. */
export async function shownWorkspace(deps: HandlerDeps): Promise<string> {
  const { w } = deps.router.here().search;
  if (typeof w === "string") return w;
  const me = await deps.api.me();
  return (me.ok ? me.me.workspaces[0]?.id : undefined) ?? deps.services.userId;
}

// Only this mount of this person's Library can answer an early press.
// A null target refuses the action. An undefined one still awaits a list or role.
interface Selection {
  shown: string | null;
  target: string | null | undefined;
  waiting: Set<() => void>;
}
const mounted = new WeakMap<PersonServices, Selection>();

function settle(selection: Selection): void {
  for (const ready of selection.waiting) ready();
  selection.waiting.clear();
}

export function forgetSelection(services: PersonServices): void {
  const old = mounted.get(services);
  mounted.delete(services);
  if (old) settle(old);
}

export function publishSelection(
  services: PersonServices,
  shown: string | null,
  target: Selection["target"],
): void {
  let selection = mounted.get(services);
  // Losing a settled permission retires its actions even if the same studio later becomes writable again.
  if (
    !selection ||
    (selection.shown !== null && selection.shown !== shown) ||
    (selection.target !== undefined && selection.target !== target)
  ) {
    forgetSelection(services);
    selection = { shown, target, waiting: new Set() };
    mounted.set(services, selection);
  }
  selection.shown = shown;
  selection.target = target;
  if (target !== undefined) settle(selection);
}

/** Files delivered over an editor belong to its document's shelf. An unknown shelf is never a default studio. */
export function fileDestination(deps: HandlerDeps) {
  const target = scriptDestination(deps);
  const docId = /^\/s\/([^/?#]+)/.exec(deps.router.here().href)?.[1];
  if (!docId) return target;
  const location = () => deps.services.library.documentLocation(docId);
  const initial = location();
  return {
    ...target,
    personal: initial?.workspaceId === null,
    current: () =>
      target.current() && initial?.workspaceId === location()?.workspaceId,
    workspace: async () => initial?.workspaceId ?? null,
  };
}

/** Capture the destination at the press. Removing the panels query keeps that destination. */
export function scriptDestination(deps: HandlerDeps) {
  const { services, router, usePerson } = deps;
  const from = router.here();
  const person = usePerson.getState().person;
  // Back can change the address before the Library commits. Join that first selection;
  // the account's first listed studio may not be the one this Library will display.
  const atLibrary = from.href.split(/[?#]/)[0] === "/";
  if (
    atLibrary &&
    !mounted.has(services) &&
    deps.personServices.get() === services
  )
    publishSelection(services, null, undefined);
  const selection = mounted.get(services);
  const visible = deps.personServices.get();
  const samePerson = () => {
    const now = usePerson.getState().person;
    return (
      (visible === null || visible === services) &&
      deps.personServices.get() === visible &&
      now?.userId === person?.userId &&
      now?.token === person?.token &&
      (person === null || person.userId === services.userId)
    );
  };
  const current = () => {
    const here = router.here();
    const requested = from.search.w;
    return (
      samePerson() &&
      mounted.get(services) === selection &&
      (!atLibrary ||
        !selection?.shown ||
        typeof requested !== "string" ||
        !requested.trim() ||
        requested === selection.shown) &&
      (here.routeId === from.routeId || (atLibrary && here.routeId === "/")) &&
      here.href.split(/[?#]/)[0] === from.href.split(/[?#]/)[0] &&
      (here.search.w ?? null) === (from.search.w ?? null) &&
      (here.search.view === "private") === (from.search.view === "private")
    );
  };
  return {
    personal: atLibrary && from.search.view === "private",
    samePerson,
    current,
    async workspace(): Promise<string | null> {
      if (!current()) return null;
      if (!selection) return shownWorkspace(deps);
      if (selection.target === undefined)
        await new Promise<void>((ready) => selection.waiting.add(ready));
      return current() ? (selection.target ?? null) : null;
    },
  };
}
