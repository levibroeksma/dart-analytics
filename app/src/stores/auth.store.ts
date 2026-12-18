import { isPublicPage, normalizePath } from "@utils/auth-routes";
import { authClient } from "@client/auth/client";
import { clearStatsCache } from "@client/stats-cache/cache";

type AuthStatus = "checking" | "anonymous" | "authenticated";

async function sessionExists(
  options?: Parameters<typeof authClient.getSession>[0],
): Promise<boolean> {
  try {
    const result = await authClient.getSession(options);
    return Boolean(result.data?.session);
  } catch {
    return false;
  }
}

/**
 * Whether the browser holds a Neon Auth session. A miss is confirmed once
 * past the client's in-memory session cache and request dedupe before it
 * counts: a home-screen app resumed from the background can still hold an
 * expired cached session or a request the OS suspended mid-flight.
 */
async function hasActiveSession(): Promise<boolean> {
  if (await sessionExists()) return true;
  return sessionExists({
    query: { disableCookieCache: true },
    fetchOptions: { headers: { "X-Force-Fetch": "true" } },
  });
}

export function authStore() {
  return {
    status: "checking" as AuthStatus,
    ready: false,
    loading: false,

    async init() {
      this.loading = true;
      const hasSession = await hasActiveSession();
      const path = normalizePath(globalThis.location.pathname);

      if (isPublicPage(path) && hasSession) {
        globalThis.location.replace("/");
        return;
      }

      if (!isPublicPage(path) && !hasSession) {
        globalThis.location.replace("/login");
        return;
      }

      this.status = hasSession ? "authenticated" : "anonymous";
      this.ready = true;
      this.loading = false;
    },

    async signIn(email: string, password: string) {
      this.loading = true;
      try {
        const result = await authClient.signIn.email({ email, password });
        if (result.error) {
          throw new Error(result.error.message ?? "Sign in failed");
        }
        this.status = "authenticated";
      } finally {
        this.loading = false;
      }
    },

    async signOut() {
      this.loading = true;
      try {
        await Promise.all([
          authClient.signOut(),
          clearStatsCache().catch(() => undefined),
        ]);
        this.status = "anonymous";
      } finally {
        this.loading = false;
      }
    },
  };
}
