// The prompter routes: sending a rundown row, restoring the previous send, the approval rule, and remote scroll control.
import { isDocId, isRequestKey } from "@manent/sync-protocol";
import type {
  Identity,
  PrompterApprovalRequest,
  PrompterSendRequest,
} from "@manent/sync-protocol";
import type {
  PrompterOutcome,
  PrompterRefusal,
  PrompterService,
} from "../../prompter/service.ts";
import { failure, json, readJsonBody } from "../respond.ts";
import type { Route } from "../route.ts";
import { isObject } from "./docs.ts";
import {
  PROMPTER_CONTROL_ROUTES,
  answerPrompterControlRequest,
} from "./prompter-control.ts";

/** Who asks, and the service that answers. */
interface PrompterCaller {
  service: PrompterService;
  /** The signed-in person; null: nobody. */
  user(): Identity | null;
}

interface PrompterRoute {
  method: Route["method"];
  path: string;
  /** Null: the body is not a request of this route. */
  run(
    service: PrompterService,
    userId: string,
    body: Record<string, unknown>,
  ): Promise<PrompterOutcome<unknown>> | null;
}

const STATUS: Readonly<Record<PrompterRefusal, number>> = {
  bad_request: 400,
  forbidden: 403,
  not_in_rundown: 404,
  cannot_send: 409,
  deleted: 410,
  busy: 429,
  in_air_window: 409,
};

function readSend(body: Record<string, unknown>): PrompterSendRequest | null {
  const { docId, rowId, key } = body;
  if (
    !isDocId(docId) ||
    typeof rowId !== "string" ||
    rowId.length === 0 ||
    !isRequestKey(key)
  )
    return null;
  return { docId, rowId, key };
}

function readApproval(
  body: Record<string, unknown>,
): PrompterApprovalRequest | null {
  const { docId, required } = body;
  return isDocId(docId) && typeof required === "boolean"
    ? { docId, required }
    : null;
}

const ANSWERS: readonly PrompterRoute[] = [
  {
    method: "POST",
    path: "/api/prompter/send",
    run(service, userId, body) {
      const send = readSend(body);
      return send === null ? null : service.send(userId, send);
    },
  },
  {
    method: "POST",
    path: "/api/prompter/send-previous",
    run(service, userId, body) {
      const send = readSend(body);
      return send === null ? null : service.sendPrevious(userId, send);
    },
  },
  {
    method: "POST",
    path: "/api/prompter/approval",
    run(service, userId, body) {
      const approval = readApproval(body);
      return approval === null ? null : service.setApproval(userId, approval);
    },
  },
];

async function answerAs(
  route: PrompterRoute,
  request: Request,
  caller: PrompterCaller,
): Promise<Response> {
  const user = caller.user();
  if (user === null) return failure("unauthenticated", 401);
  const read = await readJsonBody(request);
  const answer =
    read.ok && isObject(read.body)
      ? route.run(caller.service, user.userId, read.body)
      : null;
  if (answer === null) return failure("bad_request", 400);
  const outcome = await answer;
  return outcome.ok
    ? json(outcome.value)
    : failure(outcome.code, STATUS[outcome.code]);
}

/** A prompter route's answer, for a server whose configuration carries no prompter service; null for any other request. */
export async function answerPrompterRequest(
  request: Request,
  caller: PrompterCaller,
): Promise<Response | null> {
  const { pathname } = new URL(request.url);
  const route = ANSWERS.find(
    (r) => r.method === request.method && r.path === pathname,
  );
  if (route !== undefined) return answerAs(route, request, caller);
  return answerPrompterControlRequest(request, {
    control: caller.service.control,
    user: caller.user,
  });
}

const SEND_ROUTES: readonly Route[] = ANSWERS.map((route) => ({
  method: route.method,
  path: route.path,
  handle(context) {
    const service = context.config.prompter;
    if (service === undefined) return failure("not_found", 404);
    return answerAs(route, context.request, {
      service,
      user: context.user,
    });
  },
}));

export const PROMPTER_ROUTES: readonly Route[] = [
  ...SEND_ROUTES,
  ...PROMPTER_CONTROL_ROUTES,
];
