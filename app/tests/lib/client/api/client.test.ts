import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@client/auth/client", () => ({
  getAccessToken: vi.fn(),
}));

const reports = vi.hoisted(() => ({ bugReportsEnabled: false }));
vi.mock("@lib/bug-report/enabled", () => reports);
vi.mock("@lib/bug-report/trail", () => ({ recordApiError: vi.fn() }));

import { recordApiError } from "@lib/bug-report/trail";
import { getAccessToken } from "@client/auth/client";
import { apiRequest } from "@client/api/client";

describe("apiRequest", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("returns UNAUTHORIZED when no token", async () => {
    vi.mocked(getAccessToken).mockResolvedValue(null);
    const result = await apiRequest("/api/players/provision");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("UNAUTHORIZED");
    }
  });

  it.each([true, false])(
    "remembers a failed request only while bug reports are on: %s",
    async (enabled) => {
      reports.bugReportsEnabled = enabled;
      vi.mocked(getAccessToken).mockResolvedValue(null);
      const { requestId } = await apiRequest("/api/players/me");
      expect(vi.mocked(recordApiError).mock.calls).toEqual(
        enabled
          ? [
              [
                {
                  code: "UNAUTHORIZED",
                  method: "GET",
                  path: "/api/players/me",
                  requestId,
                },
              ],
            ]
          : [],
      );
    },
  );

  it("does not remember a report that failed to send", async () => {
    reports.bugReportsEnabled = true;
    vi.mocked(getAccessToken).mockResolvedValue(null);
    await apiRequest("/api/bug-reports", { method: "POST" });
    expect(recordApiError).not.toHaveBeenCalled();
  });

  it("attaches Bearer header and parses success envelope", async () => {
    vi.mocked(getAccessToken).mockResolvedValue("test-jwt");
    const fetchMock = vi.fn().mockResolvedValue({
      json: async () => ({
        ok: true,
        data: { playerId: "p1", authUserId: "a1", created: true },
        requestId: "req-1",
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await apiRequest("/api/players/provision", {
      method: "POST",
      body: "{}",
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/players/provision",
      expect.objectContaining({
        method: "POST",
        headers: expect.any(Headers),
      }),
    );
    const headers = fetchMock.mock.calls[0][1].headers as Headers;
    expect(headers.get("Authorization")).toBe("Bearer test-jwt");
    expect(result.ok).toBe(true);

    vi.unstubAllGlobals();
  });

  it("gives up on a request that never answers and returns a retryable failure", async () => {
    vi.useFakeTimers();
    vi.mocked(getAccessToken).mockResolvedValue("test-jwt");
    const fetchMock = vi.fn(
      (_path: string, init: RequestInit) =>
        new Promise((_, reject) => {
          init.signal!.addEventListener("abort", () =>
            reject(new DOMException("Timed out", "TimeoutError")),
          );
        }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const pending = apiRequest("/api/sessions/s1", {
      method: "PATCH",
      body: "{}",
    });
    await vi.advanceTimersByTimeAsync(20_000);
    const result = await pending;

    expect(fetchMock.mock.calls[0]![1].signal).toBeInstanceOf(AbortSignal);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("SERVICE_UNAVAILABLE");
      expect(result.error.retryable).toBe(true);
    }
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("returns a retryable SERVICE_UNAVAILABLE failure on a non-JSON 500 (no throw)", async () => {
    vi.mocked(getAccessToken).mockResolvedValue("test-jwt");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        status: 500,
        json: async () => {
          throw new SyntaxError("Unexpected token < in JSON");
        },
      }),
    );
    const result = await apiRequest("/api/sessions/active");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("SERVICE_UNAVAILABLE");
      expect(result.error.retryable).toBe(true);
    }
    vi.unstubAllGlobals();
  });

  it("retries a GET on a retryable failure, then succeeds", async () => {
    vi.useFakeTimers();
    vi.mocked(getAccessToken).mockResolvedValue("test-jwt");
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new TypeError("fetch failed"))
      .mockResolvedValueOnce({
        status: 200,
        json: async () => ({ ok: true, data: [], requestId: "r" }),
      });
    vi.stubGlobal("fetch", fetchMock);
    const pending = apiRequest("/api/sessions/active");
    await vi.runAllTimersAsync();
    const result = await pending;
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result.ok).toBe(true);
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("does not retry a POST", async () => {
    vi.mocked(getAccessToken).mockResolvedValue("test-jwt");
    const fetchMock = vi.fn().mockRejectedValue(new TypeError("fetch failed"));
    vi.stubGlobal("fetch", fetchMock);
    const result = await apiRequest("/api/sessions", {
      method: "POST",
      body: "{}",
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(result.ok).toBe(false);
    vi.unstubAllGlobals();
  });

  it("treats a 204 as a success envelope with null data", async () => {
    vi.mocked(getAccessToken).mockResolvedValue("test-jwt");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(null, { status: 204 })),
    );
    const result = await apiRequest("/api/routines/x", { method: "DELETE" });
    expect(result).toMatchObject({ ok: true, data: null });
    vi.unstubAllGlobals();
  });

  it("surfaces X-Request-Id from a 204 response", async () => {
    vi.mocked(getAccessToken).mockResolvedValue("test-jwt");
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(null, {
            status: 204,
            headers: { "X-Request-Id": "req-123" },
          }),
      ),
    );
    const result = await apiRequest("/api/routines/x", { method: "DELETE" });
    expect(result).toMatchObject({ ok: true, requestId: "req-123" });
    vi.unstubAllGlobals();
  });

  it("refreshes the token and retries once when the server answers UNAUTHORIZED", async () => {
    vi.mocked(getAccessToken)
      .mockResolvedValueOnce("stale-jwt")
      .mockResolvedValueOnce("fresh-jwt");
    const unauthorized = {
      ok: false,
      requestId: "r1",
      error: {
        code: "UNAUTHORIZED",
        message: "Authentication required",
        retryable: false,
      },
    };
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ status: 401, json: async () => unauthorized })
      .mockResolvedValueOnce({
        status: 200,
        json: async () => ({
          ok: true,
          data: { saved: true },
          requestId: "r2",
        }),
      });
    vi.stubGlobal("fetch", fetchMock);

    const result = await apiRequest("/api/sessions/s1/events/batch", {
      method: "POST",
      body: "{}",
      headers: { "Idempotency-Key": "k1" },
    });

    expect(result.ok).toBe(true);
    expect(getAccessToken).toHaveBeenNthCalledWith(2, { forceRefresh: true });
    const retryHeaders = fetchMock.mock.calls[1][1].headers as Headers;
    expect(retryHeaders.get("Authorization")).toBe("Bearer fresh-jwt");
    expect(retryHeaders.get("Idempotency-Key")).toBe("k1");

    vi.unstubAllGlobals();
  });

  it("returns UNAUTHORIZED after one refresh when the server still rejects the token", async () => {
    vi.mocked(getAccessToken).mockResolvedValue("jwt");
    const unauthorized = {
      ok: false,
      requestId: "r1",
      error: {
        code: "UNAUTHORIZED",
        message: "Authentication required",
        retryable: false,
      },
    };
    const fetchMock = vi
      .fn()
      .mockResolvedValue({ status: 401, json: async () => unauthorized });
    vi.stubGlobal("fetch", fetchMock);

    const result = await apiRequest("/api/sessions/active");

    expect(result.ok).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(2);

    vi.unstubAllGlobals();
  });
});
