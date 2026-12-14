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

/** Capture the destination at the press. Removing the panels query keeps that destination. */
export function scriptDestination(deps: HandlerDeps) {
  const { services, router, usePerson } = deps;
  const selection = mounted.get(services);
  const from = router.here();
  const person = usePerson.getState().person;
  const current = () => {
    const here = router.here();
    const now = usePerson.getState().person;
    return (
      mounted.get(services) === selection &&
      now?.userId === person?.userId &&
      now?.token === person?.token &&
      (person === null || person.userId === services.userId) &&
      here.routeId === from.routeId &&
      here.href.split(/[?#]/)[0] === from.href.split(/[?#]/)[0] &&
      (here.search.w ?? null) === (from.search.w ?? null) &&
      (here.search.view === "private") === (from.search.view === "private")
    );
  };
  return {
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
