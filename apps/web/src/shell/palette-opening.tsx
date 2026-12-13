// The shortcut may arrive while the command list is still loading. Give the keystrokes
// a real field immediately, keeping that field throughout an input method's composition.
import { useOutsidePress, useWords } from "@manent/ui";
import type { PaletteFilter, PaletteOpening } from "@manent/ui";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ComponentType } from "react";
import { useServices } from "../services/context.tsx";
import { usePaletteAsk, usePaletteOpen } from "../state/palette.store.ts";

interface Props {
  docId: string | null;
  close(restore?: boolean): void;
}

export interface ShellPaletteProps extends Props {
  opening?: PaletteOpening | null;
}

type Loaded = ComponentType<ShellPaletteProps>;

function WaitingField(props: {
  filter: PaletteFilter;
  docId: string | null;
  unavailable: boolean;
  close(restore?: boolean): void;
  ready: boolean;
  handOff(value: PaletteOpening): void;
}) {
  const { ready, handOff, close, unavailable } = props;
  const services = useServices();
  // The same script can remain open while the session is replaced.
  const [opened] = useState({ docId: props.docId, services });
  const input = useRef<HTMLInputElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const submit = useRef(false);
  const cancelSubmit = () => {
    submit.current = false;
  };
  const [composing, setComposing] = useState(false);
  const words = useWords("palette");
  const beside = useWords("beside");
  const label = useWords("readout").commandsHint;
  const unavailableTitle = useWords("send").unavailableTitle;
  useOutsidePress(surface, close);
  useLayoutEffect(() => {
    const field = input.current;
    if (!field) return;
    const begin = () => {
      cancelSubmit();
      setComposing(true);
    };
    const end = () => setComposing(false);
    window.addEventListener("blur", cancelSubmit);
    document.addEventListener("visibilitychange", cancelSubmit);
    field.addEventListener("compositionstart", begin);
    field.addEventListener("compositionend", end);
    return () => {
      window.removeEventListener("blur", cancelSubmit);
      document.removeEventListener("visibilitychange", cancelSubmit);
      field.removeEventListener("compositionstart", begin);
      field.removeEventListener("compositionend", end);
    };
  }, []);
  useLayoutEffect(() => {
    if (opened.docId !== props.docId || opened.services !== services) {
      close(false);
      return;
    }
    const field = input.current;
    if (!ready || composing || !field) return;
    if (field.ownerDocument.activeElement !== field) {
      close(false);
      return;
    }
    handOff({
      query: field.value,
      start: field.selectionStart ?? field.value.length,
      end: field.selectionEnd ?? field.value.length,
      direction: field.selectionDirection ?? "none",
      submit:
        props.filter === "all" &&
        submit.current &&
        field.ownerDocument.visibilityState === "visible",
    });
  }, [
    ready,
    composing,
    handOff,
    opened,
    services,
    props.docId,
    props.filter,
    close,
  ]);
  return (
    <div
      ref={surface}
      className="fixed inset-x-0 mx-auto rounded-surface border border-line bg-overlay shadow-dialog"
      style={{
        zIndex: "var(--z-overlay)",
        top: "10vh",
        width: "min(var(--palette-w), 100% - 2rem)",
      }}
    >
      <input
        ref={input}
        autoFocus
        role="combobox"
        aria-expanded={false}
        aria-busy={!unavailable}
        aria-label={label}
        placeholder={
          props.filter === "places"
            ? words.placeholderPlaces
            : props.filter === "beside"
              ? beside.choose
              : words.placeholder
        }
        className="mn-palette-field h-findbar w-full bg-transparent px-3 text-ui text-fg outline-none placeholder:text-fg-muted"
        onInput={cancelSubmit}
        onPointerDown={cancelSubmit}
        onBlur={cancelSubmit}
        onKeyDown={(event) => {
          if (
            composing ||
            event.nativeEvent.isComposing ||
            event.keyCode === 229
          )
            return;
          if (event.key === "Tab") {
            close(false);
            return;
          }
          submit.current =
            event.key === "Enter" &&
            !event.metaKey &&
            !event.ctrlKey &&
            !event.altKey &&
            !event.shiftKey;
          if (submit.current) event.preventDefault();
        }}
      />
      {unavailable ? (
        <div role="status" className="px-3 py-2 text-ui text-fg-muted">
          {unavailableTitle}
        </div>
      ) : null}
    </div>
  );
}

/** The router's idle preload and the shell share a single request. */
export function paletteLoader(importer: () => Promise<Loaded>) {
  let request: Promise<Loaded | null> | undefined;
  const load = () => (request ??= importer().catch(() => null));
  function Component(props: Props) {
    const [Part, setPart] = useState<Loaded | null | undefined>(undefined);
    const [opening, setOpening] = useState<PaletteOpening | "waiting" | null>(
      null,
    );
    const filter = usePaletteOpen();
    const ask = usePaletteAsk();
    const active = filter !== null && ask === null;
    useEffect(() => {
      let current = true;
      void load().then((part) => {
        if (current) setPart(() => part);
      });
      return () => {
        current = false;
      };
    }, []);
    useLayoutEffect(() => {
      if (!active) setOpening(null);
      else if (!Part) setOpening("waiting");
    }, [active, Part]);
    if (active && (!Part || opening === "waiting"))
      return (
        <WaitingField
          key={filter}
          filter={filter}
          docId={props.docId}
          unavailable={Part === null}
          ready={!!Part}
          handOff={setOpening}
          close={props.close}
        />
      );
    return Part ? (
      <Part
        {...props}
        opening={active && opening !== "waiting" ? opening : null}
      />
    ) : null;
  }
  return {
    Component,
    preload: () => {
      void load();
    },
  };
}
