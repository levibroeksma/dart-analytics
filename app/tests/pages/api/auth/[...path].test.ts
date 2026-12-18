import { describe, it, expect, vi, beforeEach } from "vitest";

const { authBaseUrlBox } = vi.hoisted(() => ({
  authBaseUrlBox: {
    value: "https://auth.example.com/neondb/auth" as string | undefined,
  },
}));

vi.mock("@lib/env", () => ({
  get env() {
    return {
      auth: {
        get baseUrl() {
          if (authBaseUrlBox.value === undefined) {
            throw new Error("NEON_AUTH_BASE_URL missing");
          }
          return authBaseUrlBox.value;
        },
      },
    };
  },
}));

import { ALL } from "../../../../src/pages/api/auth/[...path]";

function requestFor(path: string, init: RequestInit = {}) {
  return {
    request: new Request(`https://app.example.com/api/auth/${path}`, init),
    params: { path },
  };
}

describe("ALL /api/auth/[...path]", () => {
  beforeEach(() => {
    authBaseUrlBox.value = "https://auth.example.com/neondb/auth";
    vi.restoreAllMocks();
  });

  it("forwards method, target path, and body to NEON_AUTH_BASE_URL", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () => new Response("{}", { status: 200 }));

    await ALL(
      requestFor("sign-in/email", {
        method: "POST",
        body: JSON.stringify({ email: "a@b.com" }),
      }) as never,
    );

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [target, init] = fetchSpy.mock.calls[0] as [
      string | URL,
      RequestInit,
    ];
    expect(String(target)).toBe(
      "https://auth.example.com/neondb/auth/sign-in/email",
    );
    expect(init.method).toBe("POST");
    expect(String(init.body)).toBe(JSON.stringify({ email: "a@b.com" }));
  });

  it("forwards no body for a GET request", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () => new Response("{}", { status: 200 }));

    await ALL(requestFor("get-session", { method: "GET" }) as never);

    const [, init] = fetchSpy.mock.calls[0] as [string | URL, RequestInit];
    expect(init.body).toBeUndefined();
  });

  it("strips Domain and forces SameSite=Lax on Set-Cookie, keeping Secure", async () => {
    const upstream = new Response("{}", {
      status: 200,
      headers: {
        "set-cookie":
          "better-auth.session_token=abc; Domain=auth.example.com; Path=/; SameSite=None; Secure",
      },
    });
    vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
      upstream.clone(),
    );

    const response = await ALL(requestFor("get-session") as never);

    const setCookie = response.headers.get("set-cookie");
    expect(setCookie).toContain("SameSite=Lax");
    expect(setCookie).toContain("Secure");
    expect(setCookie).not.toContain("Domain=");
  });

  it("rewrites SameSite=Strict to SameSite=Lax", async () => {
    const upstream = new Response("{}", {
      status: 200,
      headers: {
        "set-cookie":
          "better-auth.session_token=abc; Path=/; SameSite=Strict; Secure",
      },
    });
    vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
      upstream.clone(),
    );

    const response = await ALL(requestFor("get-session") as never);

    const setCookie = response.headers.get("set-cookie");
    expect(setCookie).toContain("SameSite=Lax");
    expect(setCookie).not.toContain("SameSite=Strict");
  });

  it("appends SameSite=Lax when upstream omits the attribute", async () => {
    const upstream = new Response("{}", {
      status: 200,
      headers: {
        "set-cookie": "better-auth.session_token=abc; Path=/; HttpOnly",
      },
    });
    vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
      upstream.clone(),
    );

    const response = await ALL(requestFor("get-session") as never);

    expect(response.headers.get("set-cookie")).toContain("SameSite=Lax");
  });

  it("forwards the browser Origin header unchanged for the upstream CSRF check", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () => new Response("{}", { status: 200 }));

    await ALL(
      requestFor("sign-in/email", {
        method: "POST",
        headers: { origin: "https://app.example.com" },
        body: "{}",
      }) as never,
    );

    const [, init] = fetchSpy.mock.calls[0] as [string | URL, RequestInit];
    expect(new Headers(init.headers).get("origin")).toBe(
      "https://app.example.com",
    );
  });

  it("strips X-Forwarded-Host and Forwarded so Neon Auth does not reject the hostname", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () => new Response("{}", { status: 200 }));

    await ALL(
      requestFor("sign-in/email", {
        method: "POST",
        headers: {
          origin: "http://localhost:4321",
          "x-forwarded-host": "localhost:4321",
          "x-forwarded-proto": "http",
          forwarded: "host=localhost:4321;proto=http",
        },
        body: "{}",
      }) as never,
    );

    const [, init] = fetchSpy.mock.calls[0] as [string | URL, RequestInit];
    const headers = new Headers(init.headers);
    expect(headers.get("origin")).toBe("http://localhost:4321");
    expect(headers.get("x-forwarded-host")).toBeNull();
    expect(headers.get("x-forwarded-proto")).toBeNull();
    expect(headers.get("forwarded")).toBeNull();
  });

  it("passes non-2xx status and body through untouched", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ error: "invalid" }), { status: 401 }),
    );

    const response = await ALL(requestFor("sign-in/email") as never);

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "invalid" });
  });

  it("logs an upstream 5xx, so a failed login token can be traced in the Worker logs", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("{}", { status: 503, statusText: "Service Unavailable" }),
    );

    const response = await ALL(requestFor("get-session") as never);

    expect(response.status).toBe(503);
    expect(warn).toHaveBeenCalledWith(
      "[neon-auth] Upstream HTTP error",
      expect.objectContaining({ proxyPath: "get-session", status: 503 }),
    );
    warn.mockRestore();
  });

  it("returns 502 when Neon Auth is unreachable", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(
      new TypeError("fetch failed", {
        cause: Object.assign(new Error("connect ECONNREFUSED"), {
          code: "ECONNREFUSED",
        }),
      }),
    );

    const response = await ALL(requestFor("get-session") as never);

    expect(response.status).toBe(502);
    const body = await response.text();
    expect(body).not.toContain('"ok"');
    let parsed: unknown;
    let didParse = true;
    try {
      parsed = JSON.parse(body);
    } catch {
      didParse = false;
    }
    if (didParse) expect(parsed).not.toHaveProperty("ok");
  });

  it("returns 500 when NEON_AUTH_BASE_URL is not configured", async () => {
    authBaseUrlBox.value = undefined;

    const response = await ALL(requestFor("get-session") as never);

    expect(response.status).toBe(500);
    const body = await response.text();
    expect(body).not.toContain('"ok"');
    let parsed: unknown;
    let didParse = true;
    try {
      parsed = JSON.parse(body);
    } catch {
      didParse = false;
    }
    if (didParse) expect(parsed).not.toHaveProperty("ok");
  });

  it("builds a well-formed target URL for the bare /api/auth path", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () => new Response("{}", { status: 200 }));

    await ALL({
      request: new Request("https://app.example.com/api/auth", {
        method: "GET",
      }),
      params: { path: undefined },
    } as never);

    const [target] = fetchSpy.mock.calls[0] as [string | URL, RequestInit];
    const targetString = String(target);
    expect(targetString.replace(/^https:\/\//, "")).not.toContain("//");
    expect(targetString).not.toContain("undefined");
  });

  it("strips content-encoding and content-length from the response, since fetch already decoded the body", async () => {
    const upstream = new Response("{}", {
      status: 200,
      headers: {
        "content-encoding": "gzip",
        "content-length": "39",
      },
    });
    vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
      upstream.clone(),
    );

    const response = await ALL(requestFor("get-session") as never);

    expect(response.headers.get("content-encoding")).toBeNull();
    expect(response.headers.get("content-length")).toBeNull();
  });

  it("rejects a percent-encoded traversal segment with 400 and performs no upstream fetch", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    const response = await ALL(requestFor("..%2f..%2fsecret") as never);

    expect(response.status).toBe(400);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("rejects a literal .. traversal segment with 400 and performs no upstream fetch", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    const response = await ALL(requestFor("../secret") as never);

    expect(response.status).toBe(400);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("still forwards a normal path unaffected by the traversal check", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () => new Response("{}", { status: 200 }));

    const response = await ALL(requestFor("sign-in/email") as never);

    expect(response.status).toBe(200);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it("strips a trailing slash on NEON_AUTH_BASE_URL before joining the path", async () => {
    authBaseUrlBox.value = "https://auth.example.com/neondb/auth/";
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () => new Response("{}", { status: 200 }));

    await ALL(requestFor("sign-in/email") as never);

    const [target] = fetchSpy.mock.calls[0] as [string | URL, RequestInit];
    expect(String(target)).toBe(
      "https://auth.example.com/neondb/auth/sign-in/email",
    );
  });

  it("strips Partitioned from Set-Cookie so the home-screen app keeps the session cookie", async () => {
    const upstream = new Response("{}", {
      status: 200,
      headers: {
        "set-cookie":
          "__Secure-neon-auth.session_token=abc; Path=/; HttpOnly; Secure; SameSite=None; Partitioned",
      },
    });
    vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
      upstream.clone(),
    );

    const response = await ALL(requestFor("sign-in/email") as never);

    const cookies = response.headers.getSetCookie();
    const session = cookies.find((c) =>
      c.startsWith("__Secure-neon-auth.session_token="),
    );
    expect(session).toBeDefined();
    expect(session).not.toMatch(/Partitioned/i);
    expect(session).toMatch(/SameSite=Lax/i);
    expect(session).toMatch(/Secure/i);
  });

  it("marks the upstream request as coming through the Neon Auth proxy", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () => new Response("{}", { status: 200 }));

    await ALL(requestFor("get-session") as never);

    const [, init] = fetchSpy.mock.calls[0] as [string | URL, RequestInit];
    expect(new Headers(init.headers).get("x-neon-auth-middleware")).toBe(
      "true",
    );
  });

  it("forwards only the Neon Auth cookies upstream", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () => new Response("{}", { status: 200 }));

    await ALL(
      requestFor("get-session", {
        headers: {
          cookie:
            "__Secure-neon-auth.session_token=abc; unrelated=1; theme=dark",
        },
      }) as never,
    );

    const [, init] = fetchSpy.mock.calls[0] as [string | URL, RequestInit];
    const cookie = new Headers(init.headers).get("cookie") ?? "";
    expect(cookie).toContain("__Secure-neon-auth.session_token=abc");
    expect(cookie).not.toContain("unrelated");
    expect(cookie).not.toContain("theme");
  });

  it("passes the set-auth-jwt header through to the browser", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("{}", {
        status: 200,
        headers: { "set-auth-jwt": "header.payload.sig" },
      }),
    );

    const response = await ALL(
      requestFor("get-session", {
        headers: { cookie: "theme=dark" },
      }) as never,
    );

    expect(response.headers.get("set-auth-jwt")).toBe("header.payload.sig");
  });

  it("answers get-session from upstream with its JWT even when a session-data cookie is present", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(
      async () =>
        new Response("{}", {
          status: 200,
          headers: { "set-auth-jwt": "header.payload.sig" },
        }),
    );

    const response = await ALL(
      requestFor("get-session", {
        headers: {
          cookie:
            "__Secure-neon-auth.session_token=abc; __Secure-neon-auth.local.session_data=cached",
        },
      }) as never,
    );

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(response.headers.get("set-auth-jwt")).toBe("header.payload.sig");
  });
});
