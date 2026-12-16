import { createAuthClient } from "@neondatabase/neon-js/auth";

const AUTH_PROXY_PATH = "/api/auth";

/** A JWT this close to expiry is refreshed before it is sent. */
const EXPIRY_MARGIN_MS = 30_000;

/** Bypasses the Neon Auth client's in-memory session cache and request dedupe. */
const FORCE_FETCH = { "X-Force-Fetch": "true" };

export const authClient = createAuthClient(
  `${globalThis.location.origin}${AUTH_PROXY_PATH}`,
);

/**
 * True for a JWT whose `exp` is still more than the margin away. Anything
 * else — an expired JWT, or Better Auth's opaque session token that the
 * session carries when no `set-auth-jwt` reached it — fails the Worker's
 * bearer check, so it is never sent.
 */
function isUsableJwt(token: string | null | undefined): token is string {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  try {
    const base64 = parts[1]!.replace(/-/g, "+").replace(/_/g, "/");
    const exp: unknown = JSON.parse(atob(base64)).exp;
    return (
      typeof exp === "number" && exp * 1000 - EXPIRY_MARGIN_MS > Date.now()
    );
  } catch {
    return false;
  }
}

async function cachedSessionToken(): Promise<string | null> {
  const result = await authClient.getSession();
  return result.data?.session?.token ?? null;
}

async function freshSessionToken(): Promise<string | null> {
  const result = await authClient.getSession({
    query: { disableCookieCache: true },
    fetchOptions: { headers: FORCE_FETCH },
  });
  return result.data?.session?.token ?? null;
}

async function mintedToken(): Promise<string | null> {
  const result = await authClient.token({
    fetchOptions: { headers: FORCE_FETCH },
  });
  return result.data?.token ?? null;
}

/**
 * The Neon Auth JWT for the Worker API's bearer check. Uses the cached
 * session's JWT while it is valid; past its expiry (a long game, or the
 * home-screen app resumed from the background) it refetches the session
 * past every cache, and then asks the JWT endpoint, before giving up.
 * `forceRefresh` skips the cached session, for a retry after a 401.
 */
export async function getAccessToken(
  options: { forceRefresh?: boolean } = {},
): Promise<string | null> {
  if (!options.forceRefresh) {
    const cached = await cachedSessionToken();
    if (isUsableJwt(cached)) return cached;
  }
  const fresh = await freshSessionToken();
  if (isUsableJwt(fresh)) return fresh;
  const minted = await mintedToken();
  return isUsableJwt(minted) ? minted : null;
}
