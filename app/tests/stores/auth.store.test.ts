import { describe, it, expect, vi, beforeEach } from "vitest";
import { authClient } from "@client/auth/client";
import { authStore } from "@stores/auth.store";

const clearStatsCache = vi.fn();
vi.mock("@client/stats-cache/cache", () => ({
  clearStatsCache: () => clearStatsCache(),
}));

describe("authStore.init", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubGlobal("location", { pathname: "/login", replace: vi.fn() });
  });

  it("treats getSession failure as anonymous on a public page", async () => {
    vi.mocked(authClient.getSession).mockRejectedValue(
      new Error("HTTP 401 Unauthorized"),
    );
    const store = authStore();
    await store.init();
    expect(store.status).toBe("anonymous");
    expect(store.ready).toBe(true);
  });

  it("sets loading true while init is in flight, false once it settles", async () => {
    vi.mocked(authClient.getSession).mockResolvedValue({
      data: { session: { id: "s1" } },
    });
    vi.stubGlobal("location", { pathname: "/", replace: vi.fn() });
    const store = authStore();

    const promise = store.init();
    expect(store.loading).toBe(true);
    await promise;

    expect(store.loading).toBe(false);
  });
});

describe("authStore.init on a resumed page", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("refetches the session past the client cache before sending a protected page to login", async () => {
    const replace = vi.fn();
    vi.stubGlobal("location", { pathname: "/games", replace });
    vi.mocked(authClient.getSession)
      .mockResolvedValueOnce({ data: null, error: { status: 401 } })
      .mockResolvedValueOnce({ data: { session: { id: "s1" } }, error: null });

    const store = authStore();
    await store.init();

    expect(authClient.getSession).toHaveBeenCalledTimes(2);
    expect(vi.mocked(authClient.getSession).mock.calls[1]![0]).toMatchObject({
      query: { disableCookieCache: true },
      fetchOptions: { headers: { "X-Force-Fetch": "true" } },
    });
    expect(replace).not.toHaveBeenCalled();
    expect(store.status).toBe("authenticated");
  });

  it("still sends a protected page to login when the refetch finds no session", async () => {
    const replace = vi.fn();
    vi.stubGlobal("location", { pathname: "/games", replace });
    vi.mocked(authClient.getSession).mockResolvedValue({
      data: null,
      error: null,
    });

    await authStore().init();

    expect(replace).toHaveBeenCalledWith("/login");
  });
});

describe("authStore.signIn", () => {
  beforeEach(() => vi.resetAllMocks());

  it("sets authenticated on success", async () => {
    vi.mocked(authClient.signIn.email).mockResolvedValue({
      data: {},
      error: null,
    });
    const store = authStore();
    await store.signIn("a@b.nl", "secret");
    expect(store.status).toBe("authenticated");
  });

  it("throws on SDK error", async () => {
    vi.mocked(authClient.signIn.email).mockResolvedValue({
      data: null,
      error: { message: "Invalid credentials" },
    });
    const store = authStore();
    await expect(store.signIn("a@b.nl", "wrong")).rejects.toThrow(
      "Invalid credentials",
    );
  });

  it("sets loading true while signIn is in flight, false after success", async () => {
    let resolveSignIn!: (
      v: Awaited<ReturnType<typeof authClient.signIn.email>>,
    ) => void;
    vi.mocked(authClient.signIn.email).mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveSignIn = resolve;
        }),
    );
    const store = authStore();

    const promise = store.signIn("a@b.nl", "secret");
    expect(store.loading).toBe(true);
    resolveSignIn({ data: {}, error: null });
    await promise;

    expect(store.loading).toBe(false);
  });

  it("clears loading even when signIn throws", async () => {
    vi.mocked(authClient.signIn.email).mockResolvedValue({
      data: null,
      error: { message: "Invalid credentials" },
    });
    const store = authStore();

    await expect(store.signIn("a@b.nl", "wrong")).rejects.toThrow(
      "Invalid credentials",
    );

    expect(store.loading).toBe(false);
  });
});

describe("authStore.signOut", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    clearStatsCache.mockResolvedValue(undefined);
  });

  it("sets anonymous after signOut resolves", async () => {
    vi.mocked(authClient.signOut).mockResolvedValue(undefined);
    const store = authStore();
    store.status = "authenticated";
    await store.signOut();
    expect(authClient.signOut).toHaveBeenCalled();
    expect(store.status).toBe("anonymous");
  });

  it("clears the statistics cache", async () => {
    vi.mocked(authClient.signOut).mockResolvedValue(undefined);
    const store = authStore();
    await store.signOut();
    expect(clearStatsCache).toHaveBeenCalled();
  });

  it("a rejected clearStatsCache never blocks sign-out", async () => {
    vi.mocked(authClient.signOut).mockResolvedValue(undefined);
    clearStatsCache.mockRejectedValue(new Error("blocked"));
    const store = authStore();
    await store.signOut();
    expect(store.status).toBe("anonymous");
  });

  it("sets loading true while signOut is in flight, false after", async () => {
    let resolveSignOut!: () => void;
    vi.mocked(authClient.signOut).mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          resolveSignOut = resolve;
        }),
    );
    const store = authStore();

    const promise = store.signOut();
    expect(store.loading).toBe(true);
    resolveSignOut();
    await promise;

    expect(store.loading).toBe(false);
  });
});
