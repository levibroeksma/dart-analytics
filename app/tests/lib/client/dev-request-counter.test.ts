import { describe, expect, it, vi } from "vitest";
import {
  countApiRequests,
  installDevRequestCounter,
} from "@client/dev-request-counter";

describe("countApiRequests", () => {
  it("counts API requests and leaves out the auth proxy and assets", () => {
    const entries = [
      { name: "https://app.test/api/statistics/home?tz=UTC" },
      { name: "https://app.test/api/auth/get-session" },
      { name: "https://app.test/_astro/x.js" },
      { name: "https://app.test/api/players/me" },
    ];
    expect(countApiRequests(entries)).toBe(2);
  });
});

describe("installDevRequestCounter", () => {
  it("logs the page's API request count on pagehide", () => {
    const listeners: Record<string, () => void> = {};
    vi.stubGlobal("addEventListener", (type: string, fn: () => void) => {
      listeners[type] = fn;
    });
    vi.stubGlobal("location", { pathname: "/statistics" });
    vi.spyOn(performance, "getEntriesByType").mockReturnValue([
      { name: "https://app.test/api/statistics/overview" },
    ] as never);
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    installDevRequestCounter();
    listeners.pagehide!();
    expect(info).toHaveBeenCalledWith("[page-requests]", "/statistics", 1);
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("does nothing without a window to listen on", () => {
    vi.stubGlobal("addEventListener", undefined);
    expect(() => installDevRequestCounter()).not.toThrow();
    vi.unstubAllGlobals();
  });
});
