// @vitest-environment jsdom
import { describe, it, expect, vi } from "vitest";
import { checkoutPyramidAdapter } from "@lib/training/routines/adapters/checkout-pyramid.adapter";
import { CheckoutPyramidEngine } from "@modules/training/exercises/checkout-pyramid.engine.module";
import type { RoutinePlayContext } from "@lib/types";
import type { StartTrainingStepResponseData } from "@client/api/types";

function makeContext(): RoutinePlayContext {
  return {
    checkoutPyramidEngine: null,
    startStepTimer: vi.fn(),
  } as unknown as RoutinePlayContext;
}

function resultStub(): StartTrainingStepResponseData {
  return {
    sessionId: "s1",
    exerciseTypeKey: "CHECKOUT_PYRAMID",
    configuration: {},
    participant: { ref: "pt1", displayName: "Levi" },
  } as StartTrainingStepResponseData;
}

const TREBLE_20 = {
  hitTargetNumber: 20,
  hitZoneKey: "TREBLE" as const,
  locationX: 0,
  locationY: 0,
};

describe("checkoutPyramidAdapter", () => {
  it("declares its key, header label and panel", () => {
    expect(checkoutPyramidAdapter.key).toBe("CHECKOUT_PYRAMID");
    expect(checkoutPyramidAdapter.headerLabel).toBe("Finishing Pyramid");
    expect(checkoutPyramidAdapter.title).toBe("Finishing Pyramid");
    expect(checkoutPyramidAdapter.panel).toBe("checkout-pyramid");
    expect(checkoutPyramidAdapter.completesOwnSession).toBe(false);
  });

  it("open() builds the engine on level 60 and starts the step timer", () => {
    const ctx = makeContext();

    checkoutPyramidAdapter.open(ctx, resultStub(), 600);

    expect(ctx.checkoutPyramidEngine).toBeInstanceOf(CheckoutPyramidEngine);
    expect(ctx.checkoutPyramidEngine!.state()).toMatchObject({
      level: 60,
      remaining: 60,
      highestLevel: 0,
      attempts: 0,
      status: "IN_PROGRESS",
    });
    expect(ctx.startStepTimer).toHaveBeenCalledWith(600);
  });

  it("facts() reads the engine's fact log, and is null before open()", () => {
    const ctx = makeContext();
    expect(checkoutPyramidAdapter.facts(ctx)).toBeNull();

    checkoutPyramidAdapter.open(ctx, resultStub(), 600);
    ctx.checkoutPyramidEngine!.record(TREBLE_20);
    expect(checkoutPyramidAdapter.facts(ctx)).toEqual(
      ctx.checkoutPyramidEngine!.facts(),
    );
  });

  it("summarise() is null before open(), and reports the live run after", () => {
    const ctx = makeContext();
    expect(checkoutPyramidAdapter.summarise(ctx)).toBeNull();
    checkoutPyramidAdapter.open(ctx, resultStub(), 600);

    ctx.checkoutPyramidEngine!.record(TREBLE_20);

    const summary = checkoutPyramidAdapter.summarise(ctx);
    expect(summary?.stepKey).toBe("CHECKOUT_PYRAMID");
    expect(summary?.rows[0]).toEqual({ label: "Highest level", value: "—" });
  });

  it("close() nulls the engine", () => {
    const ctx = makeContext();
    checkoutPyramidAdapter.open(ctx, resultStub(), 600);

    checkoutPyramidAdapter.close(ctx);

    expect(ctx.checkoutPyramidEngine).toBeNull();
  });
});
