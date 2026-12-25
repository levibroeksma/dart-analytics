import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@lib/auth/verify-jwt", () => ({ verifyBearerToken: vi.fn() }));
vi.mock("@db/client", () => ({ getDb: vi.fn() }));

import { verifyBearerToken } from "@lib/auth/verify-jwt";
import { getDb } from "@db/client";
import { onRequest } from "../src/middleware";
import { clearPlayerIdCache } from "@lib/server/player-id-cache";

function ctxFor(path: string) {
  return {
    locals: {} as Record<string, unknown>,
    url: new URL(`https://x${path}`),
    request: new Request(`https://x${path}`, {
      headers: { authorization: "Bearer t" },
    }),
  };
}

describe("middleware error boundary", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(verifyBearerToken).mockResolvedValue({
      authUserId: "u1",
    } as never);
    vi.mocked(getDb).mockReturnValue({
      select: () => ({
        from: () => ({
          where: () => ({ limit: () => Promise.resolve([{ id: "p1" }]) }),
        }),
      }),
    } as never);
  });

  it("envelopes a generic thrown error as 500 INTERNAL_ERROR", async () => {
    const next = vi.fn(() => {
      throw new Error("boom");
    });
    const res = await onRequest(
      ctxFor("/api/sessions/active") as never,
      next as never,
    );
    expect(res).toBeInstanceOf(Response);
    expect((res as Response).status).toBe(500);
    const body = await (res as Response).json();
    expect(body).toMatchObject({
      ok: false,
      error: { code: "INTERNAL_ERROR" },
    });
    expect(body.requestId).toBeTruthy();
  });

  it("hands the handler the token's email beside the player id", async () => {
    vi.mocked(verifyBearerToken).mockResolvedValue({
      authUserId: "u1",
      email: "sam@example.test",
    });
    const ctx = ctxFor("/api/bug-reports");
    await onRequest(ctx as never, vi.fn(() => new Response("{}")) as never);
    expect(ctx.locals.auth).toEqual({
      authUserId: "u1",
      playerId: "p1",
      email: "sam@example.test",
    });
  });

  it("envelopes a transient thrown error as 503 SERVICE_UNAVAILABLE", async () => {
    const next = vi.fn(() => {
      throw new Error("Connection terminated");
    });
    const res = await onRequest(
      ctxFor("/api/sessions/active") as never,
      next as never,
    );
    expect(res).toBeInstanceOf(Response);
    expect((res as Response).status).toBe(503);
    const body = await (res as Response).json();
    expect(body.error.code).toBe("SERVICE_UNAVAILABLE");
    expect(body.error.retryable).toBe(true);
  });

  it("does not envelope a thrown error on a page route", async () => {
    const next = vi.fn(() => {
      throw new Error("page boom");
    });
    await expect(
      onRequest(ctxFor("/games") as never, next as never),
    ).rejects.toThrow("page boom");
  });
});

describe("middleware auth proxy bypass", () => {
  beforeEach(() => vi.clearAllMocks());

  it("skips JWT verification for /api/auth/* and returns next() directly", async () => {
    const next = vi.fn(() => new Response("proxied", { status: 200 }));
    const res = await onRequest(
      ctxFor("/api/auth/sign-in/email") as never,
      next as never,
    );
    expect(next).toHaveBeenCalledTimes(1);
    expect(verifyBearerToken).not.toHaveBeenCalled();
    expect((res as Response).status).toBe(200);
    expect(await (res as Response).text()).toBe("proxied");
  });

  it("does not envelope a thrown error on the auth proxy route", async () => {
    const next = vi.fn(() => {
      throw new Error("proxy boom");
    });
    await expect(
      onRequest(ctxFor("/api/auth/get-session") as never, next as never),
    ).rejects.toThrow("proxy boom");
  });
});

describe("middleware request timing", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(verifyBearerToken).mockResolvedValue({
      authUserId: "u1",
    } as never);
    vi.mocked(getDb).mockReturnValue({
      select: () => ({
        from: () => ({
          where: () => ({ limit: () => Promise.resolve([{ id: "p1" }]) }),
        }),
      }),
    } as never);
  });

  it("sets a Server-Timing header on an API response", async () => {
    const next = vi.fn(() => new Response("{}", { status: 200 }));
    const res = (await onRequest(
      ctxFor("/api/sessions/active") as never,
      next as never,
    )) as Response;
    const header = res.headers.get("Server-Timing") ?? "";
    expect(header).toMatch(
      /^db;dur=\d+\.\d;desc="\d+ queries", app;dur=\d+\.\d$/,
    );
  });

  it("logs one timing line with the status, also when the handler throws", async () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
    const next = vi.fn(() => {
      throw new Error("boom");
    });
    await onRequest(ctxFor("/api/sessions/active") as never, next as never);
    const lines = info.mock.calls.filter((call) => call[0] === "[api-timing]");
    expect(lines).toHaveLength(1);
    const entry = JSON.parse(String(lines[0]![1]));
    expect(entry.path).toBe("/api/sessions/active");
    expect(entry.status).toBe(500);
    expect(typeof entry.dbCalls).toBe("number");
    info.mockRestore();
  });

  it("leaves the header off when the caller is not authenticated", async () => {
    vi.mocked(verifyBearerToken).mockResolvedValue(null as never);
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    const next = vi.fn(() => new Response("{}", { status: 200 }));
    const res = (await onRequest(
      ctxFor("/api/sessions/active") as never,
      next as never,
    )) as Response;
    expect(res.headers.get("Server-Timing")).toBeNull();
    const lines = info.mock.calls.filter((call) => call[0] === "[api-timing]");
    expect(lines).toHaveLength(1);
    info.mockRestore();
  });

  it("does not time page routes", async () => {
    const next = vi.fn(() => new Response("page"));
    const res = (await onRequest(
      ctxFor("/games") as never,
      next as never,
    )) as Response;
    expect(res.headers.get("Server-Timing")).toBeNull();
  });
});

describe("middleware player lookup cache", () => {
  const select = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    clearPlayerIdCache();
    vi.mocked(verifyBearerToken).mockResolvedValue({
      authUserId: "u1",
    } as never);
    vi.mocked(getDb).mockReturnValue({ select } as never);
  });

  const rows = (result: { id: string }[]) =>
    select.mockReturnValue({
      from: () => ({
        where: () => ({ limit: () => Promise.resolve(result) }),
      }),
    });

  it("looks the player up once per isolate for the same user", async () => {
    rows([{ id: "p1" }]);
    const next = vi.fn(() => new Response("{}"));
    await onRequest(ctxFor("/api/sessions/active") as never, next as never);
    const ctx = ctxFor("/api/sessions/active");
    await onRequest(ctx as never, next as never);
    expect(select).toHaveBeenCalledTimes(1);
    expect(ctx.locals.auth).toEqual({ authUserId: "u1", playerId: "p1" });
  });

  it("does not remember a user with no player, so the next request queries again", async () => {
    rows([]);
    const next = vi.fn(() => new Response("{}"));
    await onRequest(ctxFor("/api/sessions/active") as never, next as never);
    await onRequest(ctxFor("/api/sessions/active") as never, next as never);
    expect(select).toHaveBeenCalledTimes(2);
  });
});
