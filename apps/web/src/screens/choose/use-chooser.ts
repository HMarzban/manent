// Chooser sign-in mutations: persona entry, clean workspace entry and Live Tour launch.
import type { SignInChoice } from "@manent/sync-protocol";
import { useI18n } from "@manent/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import type { RefObject } from "react";
import type { Api } from "../../api.ts";
import { writeDemoAppearance } from "../../boot/demo-appearance.ts";
import { enterCleanWorkspace, restoreDemoMode } from "../../demo/demo-mode.ts";
import { invalidateApiCache } from "../../services/api-cache.ts";
import { useEnvironment } from "../../services/context.tsx";
import type { CloseGuard } from "../../services/sync/close-guard.ts";
import { choosePerson } from "../../session.ts";
import type { TabPerson } from "../../session.ts";
import { showcaseActions } from "../../state/showcase.store.ts";

const RETRY_CHOICES_MS = 2000;

/** Goes on unless a document this device cannot save is open and the person keeps it. */
async function mayLeave(guard: CloseGuard | null): Promise<boolean> {
  return guard === null || (await guard.ask()) === "leave";
}

/**
 * The people to choose from, and choosing one: on success the tab has that person and goes on to `resolvedNext`.
 * In the desktop app every person, You included, signs in at the node, keeping the person's work off the cloud.
 */
export function useChooser(options: {
  readonly api: Api;
  readonly person: TabPerson | null;
  readonly setPerson: (person: TabPerson) => void;
  readonly resolvedNext: string;
  readonly guard: RefObject<CloseGuard | null>;
}) {
  const { api, person, setPerson, resolvedNext, guard } = options;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { where, desktop, tabStorage } = useEnvironment();
  const { locale } = useI18n();
  const [unreachable, setUnreachable] = useState(false);
  const signInLocale = locale !== "en" ? locale : undefined;

  const choices = useQuery({
    queryKey: ["choices"],
    queryFn: api.choices,
    refetchInterval: (query) =>
      query.state.status === "error" ? RETRY_CHOICES_MS : false,
  });

  const reportFailure = async (result: {
    readonly ok: boolean;
    readonly reason?: "unknown_user" | "unreachable";
  }): Promise<boolean> => {
    setUnreachable(!result.ok && result.reason === "unreachable");
    if (!result.ok && result.reason === "unknown_user") await choices.refetch();
    return result.ok;
  };

  const finishSignIn = async (
    nextPerson: TabPerson,
    demoRegistered: boolean,
  ): Promise<boolean> => {
    if (!(await mayLeave(guard.current))) return false;
    if (demoRegistered) {
      restoreDemoMode(desktop);
      writeDemoAppearance(tabStorage, { language: locale });
    }
    invalidateApiCache({ api, token: person?.token });
    invalidateApiCache({ api, token: nextPerson.token });
    void queryClient.invalidateQueries({
      queryKey: ["me", nextPerson.userId],
    });
    setPerson(nextPerson);
    return true;
  };

  const choose = useMutation({
    mutationFn: (choice: SignInChoice) =>
      where.shell === "desktop" || choice.registered
        ? api.signIn(choice.userId, signInLocale)
        : choosePerson(choice, api),
    onSuccess: async (result, choice) => {
      if (!(await reportFailure(result)) || !result.ok) return;
      if (await finishSignIn(result.person, choice.registered))
        await navigate({ href: resolvedNext });
    },
  });

  const clean = useMutation({
    mutationFn: (choice: SignInChoice) =>
      enterCleanWorkspace({
        choice,
        api,
        desktop: where.shell === "desktop" ? desktop : null,
        mayLeave: () => mayLeave(guard.current),
        setPerson,
        navigateHome: () => navigate({ href: "/", replace: true }),
      }),
    onSuccess: reportFailure,
  });

  const startTour = useMutation({
    mutationFn: (choice: SignInChoice) =>
      api.signIn(choice.userId, signInLocale),
    onSuccess: async (result) => {
      if (!(await reportFailure(result)) || !result.ok) return;
      if (!(await finishSignIn(result.person, true))) return;
      await navigate({ href: "/", replace: true });
      showcaseActions.requestLaunch(0);
    },
  });

  return { choices, choose, clean, startTour, unreachable };
}
