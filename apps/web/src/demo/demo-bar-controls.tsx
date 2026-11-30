// Unified Live Demo Tour Rail inside the shell; keeps PreShellControls intact before sign-in.
import { useContext } from "react";
import type { ReactNode, RefObject } from "react";
import type { TabPerson } from "../session.ts";
import { FactsContext } from "../state/bridge-contexts.ts";
import { PreShellControls } from "./server-status-control.tsx";
import { ShowcaseRail } from "./showcase/showcase-rail.tsx";
import type { DemoControl } from "./use-demo.ts";

export function DemoBarControls(props: {
  person: TabPerson | null;
  onPersonClick: () => void;
  control: DemoControl | null;
  resetting: boolean;
  barRef?: RefObject<HTMLElement | null>;
}): ReactNode {
  const inShell = useContext(FactsContext) !== null;
  const { control, person, onPersonClick, resetting, barRef } = props;
  if (inShell && person !== null) {
    return (
      <ShowcaseRail
        person={person}
        onPersonClick={onPersonClick}
        control={control}
        barRef={barRef}
      />
    );
  }
  return (
    <PreShellControls
      person={person}
      onPersonClick={onPersonClick}
      control={control}
      resetting={resetting}
      barRef={barRef}
    />
  );
}
