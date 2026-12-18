import { describe, expect, it, vi } from "vitest";
import {
  beginDbCall,
  runWithMetrics,
  serverTimingHeader,
  timedFetch,
  withTiming,
} from "@server/request-metrics";

function clock(...times: number[]) {
  return () => times.shift()!;
}

describe("runWithMetrics", () => {
  it("counts calls and sums their durations", async () => {
    const { metrics } = await runWithMetrics(async () => {
      beginDbCall(clock(0, 2.5))();
      beginDbCall(clock(3, 4))();
    });
    expect(metrics).toEqual({ dbCalls: 2, dbMs: 3.5, dbWallMs: 3.5 });
  });

  it("counts overlapping calls once in wall time", async () => {
    const { metrics } = await runWithMetrics(async () => {
      const endA = beginDbCall(clock(0, 40));
      const endB = beginDbCall(clock(10, 50));
      endA();
      endB();
    });
    expect(metrics).toEqual({ dbCalls: 2, dbMs: 80, dbWallMs: 50 });
  });

  it("returns the callback's result", async () => {
    const { result } = await runWithMetrics(async () => 42);
    expect(result).toBe(42);
  });

  it("ignores calls outside a scope", () => {
    expect(() => beginDbCall()()).not.toThrow();
  });

  it("keeps concurrent scopes apart", async () => {
    const [a, b] = await Promise.all([
      runWithMetrics(async () => beginDbCall()()),
      runWithMetrics(async () => {
        beginDbCall()();
        beginDbCall()();
      }),
    ]);
    expect([a.metrics.dbCalls, b.metrics.dbCalls]).toEqual([1, 2]);
  });
});

describe("timedFetch", () => {
  it("records one call per fetch and returns the response", async () => {
    const response = new Response("{}");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response));
    const { result, metrics } = await runWithMetrics(() =>
      timedFetch("https://db.example/sql"),
    );
    expect(result).toBe(response);
    expect(metrics.dbCalls).toBe(1);
    vi.unstubAllGlobals();
  });

  it("records the call when the fetch rejects", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("down")));
    const { metrics } = await runWithMetrics(async () => {
      await timedFetch("https://db.example/sql").catch(() => undefined);
    });
    expect(metrics.dbCalls).toBe(1);
    vi.unstubAllGlobals();
  });
});

describe("serverTimingHeader", () => {
  it("writes database wall time, call count and the remaining time", () => {
    expect(
      serverTimingHeader({ dbCalls: 4, dbMs: 30, dbWallMs: 12.34 }, 20),
    ).toBe('db;dur=12.3;desc="4 queries", app;dur=7.7');
  });

  it("never reports negative remaining time", () => {
    expect(serverTimingHeader({ dbCalls: 2, dbMs: 30, dbWallMs: 30 }, 25)).toBe(
      'db;dur=30.0;desc="2 queries", app;dur=0.0',
    );
  });
});

describe("withTiming", () => {
  const metrics = { dbCalls: 1, dbMs: 5, dbWallMs: 5 };

  it("leaves the header off when it must not be exposed", () => {
    vi.spyOn(console, "info").mockImplementation(() => {});
    const res = withTiming(new Response("{}"), metrics, 10, "/api/x", false);
    expect(res.headers.get("Server-Timing")).toBeNull();
    vi.restoreAllMocks();
  });

  it("returns the original response when timing fails", () => {
    vi.spyOn(console, "info").mockImplementation(() => {
      throw new Error("log down");
    });
    const original = new Response("{}");
    expect(withTiming(original, metrics, 10, "/api/x", true)).toBe(original);
    vi.restoreAllMocks();
  });
});
