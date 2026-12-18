import { createAuthClient } from "@neon/auth";
import { BetterAuthVanillaAdapter } from "@neon/auth/vanilla";
import { timeoutSignal, withTimeout } from "@client/timeout";

const AUTH_PROXY_PATH = "/api/auth";

/** A JWT this close to expiry is refreshed before it is sent. */
const EXPIRY_MARGIN_MS = 30_000;

/** Bypasses the Neon Auth client's in-memory session cache and request dedupe. */
const FORCE_FETCH = { "X-Force-Fetch": "true" };

/** An auth request that has not answered by then is treated as failed. */
const AUTH_TIMEOUT_MS = 8_000;

/**
 * The client never refetches the session on its own when the page regains
 * focus. On iOS the home-screen app resumes before its network does; that
 * refetch then hangs, and every later session read is deduplicated onto it,
 * so nothing that needs a token ever finishes. Tokens are fetched on demand
 * by `getAccessToken` instead.
 */
export const authClient = createAuthClient(
  `${globalThis.location.origin}${AUTH_PROXY_PATH}`,
  {
    adapter: BetterAuthVanillaAdapter({
      sessionOptions: { refetchOnWindowFocus: false },
    }),
  },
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

/**
 * The cached session's token. The client shares one in-flight request
 * between callers and cannot be aborted, so a hung one is abandoned after
 * `AUTH_TIMEOUT_MS` and the caller refetches past every cache.
 */
async function cachedSessionToken(): Promise<string | null> {
  const result = await withTimeout(authClient.getSession(), AUTH_TIMEOUT_MS);
  return result.data?.session?.token ?? null;
}

async function freshSessionToken(): Promise<string | null> {
  const result = await withTimeout(
    authClient.getSession({
      query: { disableCookieCache: true },
      fetchOptions: {
        headers: FORCE_FETCH,
        signal: timeoutSignal(AUTH_TIMEOUT_MS),
      },
    }),
    AUTH_TIMEOUT_MS,
  );
  return result.data?.session?.token ?? null;
}

async function mintedToken(): Promise<string | null> {
  const result = await withTimeout(
    authClient.token({
      fetchOptions: {
        headers: FORCE_FETCH,
        signal: timeoutSignal(AUTH_TIMEOUT_MS),
      },
    }),
    AUTH_TIMEOUT_MS,
  );
  return result.data?.token ?? null;
}

/** Pauses before each refetch that follows a thrown auth request. */
const RETRY_DELAYS_MS = [400, 1200];

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** The fresh session's JWT, else a minted one, else null. */
async function refreshedToken(): Promise<string | null> {
  const fresh = await freshSessionToken();
  if (isUsableJwt(fresh)) return fresh;
  const minted = await mintedToken();
  return isUsableJwt(minted) ? minted : null;
}

/**
 * The Neon Auth JWT for the Worker API's bearer check. Uses the cached
 * session's JWT while it is valid; past its expiry (a long game, or the
 * home-screen app resumed from the background) it refetches the session
 * past every cache, and then asks the JWT endpoint, before giving up.
 * `forceRefresh` skips the cached session, for a retry after a 401.
 *
 * An auth request that throws or times out (a dropped connection, an
 * upstream 5xx, a request stalled by the app's suspension) is retried past every cache after a pause; the last failure is rethrown so
 * the caller can show its code.
 */
export async function getAccessToken(
  options: { forceRefresh?: boolean } = {},
): Promise<string | null> {
  let lastFailure: unknown;
  if (!options.forceRefresh) {
    try {
      const cached = await cachedSessionToken();
      if (isUsableJwt(cached)) return cached;
    } catch (error) {
      lastFailure = error;
      await sleep(RETRY_DELAYS_MS[0]!);
    }
  }
  for (let attempt = 0; attempt < RETRY_DELAYS_MS.length; attempt++) {
    try {
      return await refreshedToken();
    } catch (error) {
      lastFailure = error;
      if (attempt + 1 < RETRY_DELAYS_MS.length) {
        await sleep(RETRY_DELAYS_MS[attempt + 1]!);
      }
    }
  }
  throw lastFailure;
}
