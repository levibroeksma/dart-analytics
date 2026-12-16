import type { APIRoute } from "astro";
import {
  handleAuthRequest,
  parseSetCookies,
  serializeSetCookie,
} from "@neondatabase/neon-js/auth/server";
import { env } from "@lib/env";

/**
 * Upstream response headers the browser receives, as Neon's own proxy
 * forwards them. `content-encoding` is left out: `fetch` already decoded
 * the body, so the header would describe bytes the browser never gets.
 */
const RESPONSE_HEADERS = [
  "content-type",
  "date",
  "set-auth-jwt",
  "set-auth-token",
  "x-neon-ret-request-id",
];

/**
 * True when `forwardPath` contains a `..` path segment, literal or
 * percent-encoded (`%2e`/`%2E` for the dot, `%2f`/`%2F` for a slash hiding
 * a segment boundary from the URL parser). Neon Auth is trusted (spec
 * decision B1), but its own stack may decode `%2f` before routing, so a
 * segment that only looks opaque here must still be rejected before it is
 * forwarded byte-for-byte.
 */
function hasTraversalSegment(forwardPath: string): boolean {
  const decoded = forwardPath.replace(/%2e/gi, ".").replace(/%2f/gi, "/");
  return decoded.split("/").some((segment) => segment === "..");
}

/**
 * Rebinds every upstream cookie first-party, as Neon's proxy toolkit does:
 * no `Partitioned` (WebKit drops partitioned cookies in the iOS home-screen
 * app), `SameSite=Lax`, `Secure`, and no `Domain`, so it binds to whatever
 * host served the request rather than Neon Auth's own domain.
 */
function firstPartyCookies(upstream: Headers): string[] {
  return upstream.getSetCookie().flatMap((header) =>
    parseSetCookies(header).map((cookie) =>
      serializeSetCookie({
        ...cookie,
        domain: undefined,
        partitioned: undefined,
        sameSite: "lax",
        secure: true,
      }),
    ),
  );
}

function browserResponse(upstream: Response): Response {
  const headers = new Headers();
  for (const name of RESPONSE_HEADERS) {
    const value = upstream.headers.get(name);
    if (value) headers.set(name, value);
  }
  for (const cookie of firstPartyCookies(upstream.headers)) {
    headers.append("set-cookie", cookie);
  }
  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers,
  });
}

/**
 * Same-origin transport for Neon Auth (Better Auth) traffic (D172). The
 * upstream call is Neon's own `handleAuthRequest` from
 * `@neondatabase/auth/server`: it forwards only the headers and Neon Auth
 * cookies upstream needs, sets `Origin` from the browser request (Better
 * Auth's CSRF check) and marks the request as proxied. Its session-data
 * cookie cache (`handleAuthProxyRequest`) is deliberately not used: a cached
 * `get-session` carries no `set-auth-jwt`, and the Worker API authenticates
 * with that JWT. The upstream response is never wrapped in the
 * `ok/data/requestId` envelope. Trailing slash(es) on `NEON_AUTH_BASE_URL`
 * are stripped before joining.
 */
/**
 * Where `handleAuthRequest` reports an upstream 5xx or an unreachable Neon
 * Auth: the Worker logs. Without it those failures are silent, and a login
 * token that cannot be fetched shows the client only `unexpected_failure`.
 */
const AUTH_PROXY_LOG = {
  error: (message: string, meta?: Record<string, unknown>) =>
    console.error(message, meta),
  warn: (message: string, meta?: Record<string, unknown>) =>
    console.warn(message, meta),
  info: () => {},
  debug: () => {},
};

export const ALL: APIRoute = async ({ request, params }) => {
  let authBaseUrl: string;
  try {
    authBaseUrl = env.auth.baseUrl;
  } catch {
    return new Response("NEON_AUTH_BASE_URL is not configured", {
      status: 500,
    });
  }

  const forwardPath = params.path ?? "";
  if (hasTraversalSegment(forwardPath)) {
    return new Response("Invalid path segment", { status: 400 });
  }

  const upstream = await handleAuthRequest(
    authBaseUrl.replace(/\/+$/, ""),
    request,
    forwardPath,
    AUTH_PROXY_LOG,
  );
  return browserResponse(upstream);
};
