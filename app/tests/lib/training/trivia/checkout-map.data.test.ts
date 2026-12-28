import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { checkoutMap } from "@lib/training/trivia/checkout-map.data";
import type { CheckoutProgressMap } from "@lib/types";

const entry = (missed: boolean) => ({
  gap: 1,
  due: "2026-12-28",
  missed,
  first: "2026-12-01",
});

function map(progress: CheckoutProgressMap | null, failed = false) {
  const answers = { progress, failed, load: vi.fn(), add: vi.fn() };
  return Object.assign(checkoutMap(), {
    $store: { checkoutAnswers: { ...answers, flush: vi.fn() } },
  });
}

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-12-28T10:00:00Z") });
});
afterEach(() => {
  vi.useRealTimers();
});

describe("checkoutMap", () => {
  it("shows what waits and the state of every checkout", () => {
    const ctx = map({ 61: entry(true), 62: entry(false) });
    expect([ctx.due().count, ctx.loading()]).toEqual([12, false]);
    expect([ctx.targetState(61), ctx.countState("NEW")]).toEqual(["WEAK", 128]);
  });

  it("opens on the first of today's review, then on the tapped checkout", () => {
    const ctx = map({ 61: entry(true), 62: entry(false) });
    expect(ctx.detail().target).toBe(61);
    ctx.openTarget = 62;
    expect(ctx.detail().note).toBe("Back today");
  });

  it("holds the card's shape while loading and offers a retry after a failure", () => {
    const loading = map(null);
    expect([loading.loading(), loading.due().title]).toEqual([
      true,
      "Checkouts to review",
    ]);
    const failed = map(null, true);
    expect([failed.failed(), failed.due().button]).toEqual([true, "Try again"]);
  });
});
