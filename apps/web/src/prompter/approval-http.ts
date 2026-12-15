// The request that turns a rundown's approval rule on or off; the server alone writes it.
import type { PrompterApprovalRequest } from "@manent/sync-protocol";

export type ApprovalChangeOutcome =
  | { readonly ok: true }
  | {
      readonly ok: false;
      readonly code: "in_air_window" | "forbidden" | "other";
    };

const errorOf = (body: unknown): unknown =>
  typeof body === "object" && body !== null && "error" in body
    ? body.error
    : null;

/** Asks the server to require approval in a rundown, or to stop requiring it. */
export async function postPrompterApproval(
  request: PrompterApprovalRequest,
  token: string | null,
  fetchFn: typeof fetch = fetch,
): Promise<ApprovalChangeOutcome> {
  const answer = await fetchFn("/api/prompter/approval", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token === null ? {} : { Authorization: `Bearer ${token}` }),
    },
    body: JSON.stringify(request),
  }).catch(() => null);
  if (answer === null) return { ok: false, code: "other" };
  if (answer.ok) return { ok: true };
  const code = errorOf(await answer.json().catch(() => null));
  return {
    ok: false,
    code: code === "in_air_window" || code === "forbidden" ? code : "other",
  };
}
