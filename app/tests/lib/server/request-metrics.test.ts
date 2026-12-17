import { describe, expect, it, vi } from "vitest";
import {
  recordDbCall,
  runWithMetrics,
  serverTimingHeader,
  timedFetch,
} from "@server/request-metrics";

describe("runWithMetrics", () => {
  it("counts calls and sums time inside a scope", async () => {
    const { metrics } = await runWithMetrics(async () => {
      recordDbCall(2.5);
      await Promise.all([
        Promise.resolve().then(() => recordDbCall(1)),
        Promise.resolve().then(() => recordDbCall(1)),
      ]);
    });
    expect(metrics).toEqual({ dbCalls: 3, dbMs: 4.5 });
  });

  it("returns the callback's result", async () => {
    const { result } = await runWithMetrics(async () => 42);
    expect(result).toBe(42);
  });

  it("ignores calls outside a scope", () => {
    expect(() => recordDbCall(1)).not.toThrow();
  });

  it("keeps concurrent scopes apart", async () => {
    const [a, b] = await Promise.all([
      runWithMetrics(async () => recordDbCall(1)),
      runWithMetrics(async () => {
        recordDbCall(1);
        recordDbCall(1);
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
  it("writes database time, call count and the remaining app time", () => {
    expect(serverTimingHeader({ dbCalls: 4, dbMs: 12.34 }, 20)).toBe(
      'db;dur=12.3;desc="4 queries", app;dur=7.7',
    );
  });

  it("never reports negative app time", () => {
    expect(serverTimingHeader({ dbCalls: 2, dbMs: 30 }, 25)).toBe(
      'db;dur=30.0;desc="2 queries", app;dur=0.0',
    );
  });
});
