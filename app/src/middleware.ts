import type { MiddlewareHandler } from "astro";
import { eq } from "drizzle-orm";
import { getDb } from "./db/client";
import {
  getCachedPlayerId,
  rememberPlayerId,
} from "./lib/server/player-id-cache";
import { players } from "./db/schema";
import { verifyBearerToken } from "./lib/auth/verify-jwt";
import { fail } from "./lib/server/envelope";
import { classifyThrownError } from "./lib/server/classify-error";
import { classifyRoute } from "./lib/utils/route-class";
import { runWithMetrics, withTiming } from "./lib/server/request-metrics";

type Ctx = Parameters<MiddlewareHandler>[0];
type Next = Parameters<MiddlewareHandler>[1];

/**
 * The player id for a verified auth user: remembered per Worker isolate after
 * the first lookup; a user with no player is never remembered.
 */
async function playerIdFor(authUserId: string): Promise<string | undefined> {
  const cached = getCachedPlayerId(authUserId);
  if (cached) return cached;
  const [player] = await getDb()
    .select({ id: players.id })
    .from(players)
    .where(eq(players.authUserId, authUserId))
    .limit(1);
  if (player) rememberPlayerId(authUserId, player.id);
  return player?.id;
}

/**
 * Resolves identity for the two API route classes and runs the handler.
 * `api-provision` (D62): JWT verified, player lookup skipped. `api-protected`:
 * JWT verified and player resolved. Any error thrown here (including inside the
 * downstream handler via next()) propagates to the boundary in onRequest.
 */
async function handleApiRequest(
  ctx: Ctx,
  next: Next,
  cls: "api-provision" | "api-protected",
): Promise<Response> {
  const verified = await verifyBearerToken(
    ctx.request.headers.get("authorization"),
  );
  if (!verified) return fail("UNAUTHORIZED", ctx.locals.requestId);

  if (cls === "api-provision") {
    ctx.locals.auth = {
      authUserId: verified.authUserId,
      ...(verified.name ? { name: verified.name } : {}),
    };
    return next();
  }

  const playerId = await playerIdFor(verified.authUserId);
  if (!playerId) return fail("PLAYER_NOT_PROVISIONED", ctx.locals.requestId);

  ctx.locals.auth = {
    authUserId: verified.authUserId,
    playerId,
    ...(verified.email ? { email: verified.email } : {}),
  };
  return next();
}

/**
 * Route-class auth gate with an API error boundary. On `api-*` routes an
 * uncaught error is classified (D131) to SERVICE_UNAVAILABLE (transient) or
 * INTERNAL_ERROR and returned in the frozen envelope with requestId; the raw
 * error is logged server-side, never sent to the client. Page routes
 * (D97/D98) bypass the boundary — navigation UX is enforced by auth.store
 * init(), not here. Note: `api-auth-proxy` is explicit in the early bypass to
 * ensure it survives future catch-all narrowing; do not remove as redundant.
 */
export const onRequest: MiddlewareHandler = async (ctx, next) => {
  ctx.locals.requestId = crypto.randomUUID();
  const cls = classifyRoute(ctx.url.pathname);

  if (cls === "public-page" || cls === "asset" || cls === "api-auth-proxy")
    return next();

  if (cls === "api-provision" || cls === "api-protected") {
    const started = performance.now();
    const { result, metrics } = await runWithMetrics(async () => {
      try {
        return await handleApiRequest(ctx, next, cls);
      } catch (error) {
        console.error(
          `[api] uncaught error requestId=${ctx.locals.requestId}`,
          error,
        );
        return fail(classifyThrownError(error), ctx.locals.requestId);
      }
    });
    return withTiming(
      result,
      metrics,
      performance.now() - started,
      ctx.url.pathname,
      ctx.locals.auth !== undefined,
    );
  }

  return next();
};
