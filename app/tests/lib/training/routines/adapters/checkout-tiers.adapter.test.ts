// @vitest-environment jsdom
import { describe, it, expect, vi } from "vitest";
import { checkoutTiersAdapter } from "@lib/training/routines/adapters/checkout-tiers.adapter";
import { CheckoutTiersEngine } from "@modules/training/exercises/checkout-tiers.engine.module";
import type { RoutinePlayContext } from "@lib/types";
import type { StartTrainingStepResponseData } from "@client/api/types";

function makeContext(): RoutinePlayContext {
  return {
    checkoutTiersEngine: null,
    startStepTimer: vi.fn(),
  } as unknown as RoutinePlayContext;
}

function resultStub(): StartTrainingStepResponseData {
  return {
    sessionId: "s1",
    exerciseTypeKey: "CHECKOUT_TIERS",
    configuration: {},
    participant: { ref: "pt1", displayName: "Levi" },
  } as StartTrainingStepResponseData;
}

/** T20, S1, D20: 101 checked out. */
const CHECKOUT = (
  [
    [20, "TREBLE"],
    [1, "INNER_SINGLE"],
    [20, "DOUBLE"],
  ] as const
).map(([hitTargetNumber, hitZoneKey]) => ({
  hitTargetNumber,
  hitZoneKey,
  locationX: 0,
  locationY: 0,
}));

describe("checkoutTiersAdapter", () => {
  it("declares its key, header label and panel", () => {
    expect(checkoutTiersAdapter.key).toBe("CHECKOUT_TIERS");
    expect(checkoutTiersAdapter.headerLabel).toBe("Hubbe");
    expect(checkoutTiersAdapter.title).toBe("Hubbe");
    expect(checkoutTiersAdapter.panel).toBe("checkout-tiers");
    expect(checkoutTiersAdapter.completesOwnSession).toBe(false);
  });

  it("open() builds the engine on 101 and starts the step timer", () => {
    const ctx = makeContext();

    checkoutTiersAdapter.open(ctx, resultStub(), 600);

    expect(ctx.checkoutTiersEngine).toBeInstanceOf(CheckoutTiersEngine);
    expect(ctx.checkoutTiersEngine!.state()).toMatchObject({
      targetIndex: 0,
      remaining: 101,
      points: 0,
      attempts: 0,
      status: "IN_PROGRESS",
    });
    expect(ctx.startStepTimer).toHaveBeenCalledWith(600);
  });

  it("facts() reads the engine's fact log, and is null before open()", () => {
    const ctx = makeContext();
    expect(checkoutTiersAdapter.facts(ctx)).toBeNull();

    checkoutTiersAdapter.open(ctx, resultStub(), 600);
    CHECKOUT.forEach((dart) => ctx.checkoutTiersEngine!.record(dart));
    expect(checkoutTiersAdapter.facts(ctx)).toEqual(
      ctx.checkoutTiersEngine!.facts(),
    );
  });

  it("summarise() is null before open(), and reports the live run after", () => {
    const ctx = makeContext();
    expect(checkoutTiersAdapter.summarise(ctx)).toBeNull();
    checkoutTiersAdapter.open(ctx, resultStub(), 600);

    CHECKOUT.forEach((dart) => ctx.checkoutTiersEngine!.record(dart));

    const summary = checkoutTiersAdapter.summarise(ctx);
    expect(summary?.stepKey).toBe("CHECKOUT_TIERS");
    expect(summary?.rows[0]).toEqual({ label: "Points", value: "5" });
  });

  it("close() nulls the engine", () => {
    const ctx = makeContext();
    checkoutTiersAdapter.open(ctx, resultStub(), 600);

    checkoutTiersAdapter.close(ctx);

    expect(ctx.checkoutTiersEngine).toBeNull();
  });
});
