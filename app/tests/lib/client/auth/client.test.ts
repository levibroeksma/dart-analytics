import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const { getSession, token, createAuthClient, BetterAuthVanillaAdapter } =
  vi.hoisted(() => {
    vi.stubGlobal("location", { origin: "https://app.example.com" });
    const getSession = vi.fn();
    const token = vi.fn();
    return {
      getSession,
      token,
      createAuthClient: vi.fn(() => ({ getSession, token })),
      BetterAuthVanillaAdapter: vi.fn(() => "vanilla-adapter"),
    };
  });

vi.mock("@neon/auth", () => ({ createAuthClient }));
vi.mock("@neon/auth/vanilla", () => ({ BetterAuthVanillaAdapter }));

vi.unmock("@client/auth/client");

import { getAccessToken } from "@client/auth/client";

const adapterCalls = [...BetterAuthVanillaAdapter.mock.calls];
const clientCalls = [...createAuthClient.mock.calls];

function jwt(expSecondsFromNow: number): string {
  const encode = (value: object) =>
    Buffer.from(JSON.stringify(value)).toString("base64url");
  const exp = Math.floor(Date.now() / 1000) + expSecondsFromNow;
  return `${encode({ alg: "EdDSA" })}.${encode({ sub: "u1", exp })}.sig`;
}

function sessionWith(tokenValue: string | null) {
  return {
    data:
      tokenValue === null ? null : { session: { token: tokenValue }, user: {} },
    error: null,
  };
}

describe("authClient", () => {
  it("never refetches the session on its own when the page regains focus", () => {
    expect(adapterCalls).toEqual([
      [{ sessionOptions: { refetchOnWindowFocus: false } }],
    ]);
    expect(clientCalls).toEqual([
      ["https://app.example.com/api/auth", { adapter: "vanilla-adapter" }],
    ]);
  });
});

describe("getAccessToken", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("returns the session JWT while it is still valid", async () => {
    const valid = jwt(600);
    getSession.mockResolvedValue(sessionWith(valid));

    expect(await getAccessToken()).toBe(valid);
    expect(getSession).toHaveBeenCalledTimes(1);
    expect(token).not.toHaveBeenCalled();
  });

  it("refetches the session past every cache when the cached JWT has expired", async () => {
    const fresh = jwt(600);
    getSession
      .mockResolvedValueOnce(sessionWith(jwt(-60)))
      .mockResolvedValueOnce(sessionWith(fresh));

    expect(await getAccessToken()).toBe(fresh);
    expect(getSession).toHaveBeenCalledTimes(2);
    expect(getSession.mock.calls[1]![0]).toMatchObject({
      query: { disableCookieCache: true },
      fetchOptions: { headers: { "X-Force-Fetch": "true" } },
    });
  });

  it("refetches when the session carries an opaque token instead of a JWT", async () => {
    const fresh = jwt(600);
    getSession
      .mockResolvedValueOnce(sessionWith("opaque-session-token"))
      .mockResolvedValueOnce(sessionWith(fresh));

    expect(await getAccessToken()).toBe(fresh);
  });

  it("falls back to the JWT endpoint when the refetched session still has no JWT", async () => {
    const minted = jwt(900);
    getSession.mockResolvedValue(sessionWith("opaque-session-token"));
    token.mockResolvedValue({ data: { token: minted }, error: null });

    expect(await getAccessToken()).toBe(minted);
  });

  it("returns null when there is no session at all", async () => {
    getSession.mockResolvedValue(sessionWith(null));
    token.mockResolvedValue({ data: null, error: { status: 401 } });

    expect(await getAccessToken()).toBeNull();
  });

  it("skips the cache on the first call when asked to force a refresh", async () => {
    const fresh = jwt(600);
    getSession.mockResolvedValue(sessionWith(fresh));

    expect(await getAccessToken({ forceRefresh: true })).toBe(fresh);
    expect(getSession).toHaveBeenCalledTimes(1);
    expect(getSession.mock.calls[0]![0]).toMatchObject({
      query: { disableCookieCache: true },
    });
  });

  describe("when an auth request throws", () => {
    const failure = Object.assign(new Error("Load failed"), {
      code: "unexpected_failure",
      status: 500,
    });

    beforeEach(() => {
      vi.useFakeTimers();
    });
    afterEach(() => {
      vi.useRealTimers();
    });

    it("retries the session fetch past every cache and returns its JWT", async () => {
      const fresh = jwt(600);
      getSession
        .mockRejectedValueOnce(failure)
        .mockResolvedValueOnce(sessionWith(fresh));

      const pending = getAccessToken();
      await vi.runAllTimersAsync();

      expect(await pending).toBe(fresh);
      expect(getSession.mock.calls[1]![0]).toMatchObject({
        fetchOptions: { headers: { "X-Force-Fetch": "true" } },
      });
    });

    it("abandons a cached session read that never answers and refetches past every cache", async () => {
      const fresh = jwt(600);
      getSession
        .mockReturnValueOnce(new Promise(() => {}))
        .mockResolvedValueOnce(sessionWith(fresh));

      const pending = getAccessToken();
      await vi.runAllTimersAsync();

      expect(await pending).toBe(fresh);
      expect(getSession.mock.calls[1]![0]).toMatchObject({
        fetchOptions: {
          headers: { "X-Force-Fetch": "true" },
          signal: expect.any(AbortSignal),
        },
      });
    });

    it("gives up on a refetch that never answers and tries again", async () => {
      const fresh = jwt(600);
      getSession
        .mockResolvedValueOnce(sessionWith(jwt(-60)))
        .mockReturnValueOnce(new Promise(() => {}))
        .mockResolvedValueOnce(sessionWith(fresh));

      const pending = getAccessToken();
      await vi.runAllTimersAsync();

      expect(await pending).toBe(fresh);
      expect(getSession).toHaveBeenCalledTimes(3);
    });

    it("rethrows the last failure once every attempt has failed", async () => {
      getSession.mockRejectedValue(failure);
      token.mockRejectedValue(failure);

      const pending = getAccessToken();
      const settled = pending.catch((error: unknown) => error);
      await vi.runAllTimersAsync();

      expect(await settled).toBe(failure);
      expect(getSession).toHaveBeenCalledTimes(3);
    });
  });
});
