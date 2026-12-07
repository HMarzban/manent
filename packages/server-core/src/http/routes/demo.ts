// The routes that tell the web app it runs in demo mode and ensure lazy locale studios.
import type { DemoResponse, LocaleSeedResponse } from "@manent/sync-protocol";
import { isLoopbackAddress } from "../../net/bind.ts";
import { failure, json, readJsonBody } from "../respond.ts";
import type { Route } from "../route.ts";

function localeOf(body: unknown): string | null {
  if (typeof body !== "object" || body === null || !("locale" in body))
    return null;
  return typeof body.locale === "string" && body.locale.trim().length > 0
    ? body.locale.trim()
    : null;
}

export const DEMO_ROUTES: readonly Route[] = [
  {
    method: "GET",
    path: "/api/demo",
    handle({ config, peer }) {
      if (config.demo === null) return failure("not_found", 404);
      return json<DemoResponse>({
        demo: true,
        seedId: config.demo.seedId(),
        // the server control may stop the server, so it is given to this machine only
        control: isLoopbackAddress(peer.remoteAddress)
          ? config.demo.control
          : null,
      });
    },
  },
  {
    method: "POST",
    path: "/api/demo/locale-seed",
    async handle({ config, request, user }) {
      const localeSeed = config.demo?.localeSeed ?? null;
      if (localeSeed === null) return failure("not_found", 404);
      const identity = user();
      if (identity === null) return failure("unauthenticated", 401);
      const read = await readJsonBody(request);
      if (!read.ok) return failure("bad_request", 400);
      const locale = localeOf(read.body);
      if (locale === null) return failure("bad_request", 400);
      const workspace = await localeSeed.ensure(locale, identity.userId);
      return json<LocaleSeedResponse>({
        ok: true,
        ready: true,
        workspaceId: workspace?.id ?? null,
        workspace,
      });
    },
  },
];
