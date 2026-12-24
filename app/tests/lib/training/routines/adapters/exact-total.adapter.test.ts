// @vitest-environment jsdom
import { describe, it, expect, vi } from "vitest";
import { exactTotalAdapter } from "@lib/training/routines/adapters/exact-total.adapter";
import { ExactTotalEngine } from "@modules/training/exercises/exact-total.engine.module";
import type { RoutinePlayContext } from "@lib/types";
import type { StartTrainingStepResponseData } from "@client/api/types";

function makeContext(): RoutinePlayContext {
  return {
    exactTotalEngine: null,
    startStepTimer: vi.fn(),
  } as unknown as RoutinePlayContext;
}

function resultStub(): StartTrainingStepResponseData {
  return {
    sessionId: "s1",
    exerciseTypeKey: "EXACT_TOTAL",
    configuration: {},
    participant: { ref: "pt1", displayName: "Levi" },
  } as StartTrainingStepResponseData;
}

const T20 = {
  hitTargetNumber: 20,
  hitZoneKey: "TREBLE" as const,
  locationX: 0,
  locationY: -103,
};

describe("exactTotalAdapter", () => {
  it("declares its key, header label and panel", () => {
    expect(exactTotalAdapter.key).toBe("EXACT_TOTAL");
    expect(exactTotalAdapter.headerLabel).toBe("Nine Dart Century");
    expect(exactTotalAdapter.title).toBe("Nine Dart Century");
    expect(exactTotalAdapter.panel).toBe("exact-total");
    expect(exactTotalAdapter.completesOwnSession).toBe(false);
  });

  it("open() builds the engine at 0 of 100 and starts the step timer", () => {
    const ctx = makeContext();

    exactTotalAdapter.open(ctx, resultStub(), 600);

    expect(ctx.exactTotalEngine).toBeInstanceOf(ExactTotalEngine);
    expect(ctx.exactTotalEngine!.state()).toMatchObject({
      total: 0,
      remaining: 100,
      attempts: 0,
      status: "IN_PROGRESS",
    });
    expect(ctx.startStepTimer).toHaveBeenCalledWith(600);
  });

  it("facts() reads the engine's fact log, and is null before open()", () => {
    const ctx = makeContext();
    expect(exactTotalAdapter.facts(ctx)).toBeNull();

    exactTotalAdapter.open(ctx, resultStub(), 600);
    [T20, T20, T20].forEach((dart) => ctx.exactTotalEngine!.record(dart));
    expect(exactTotalAdapter.facts(ctx)).toEqual(ctx.exactTotalEngine!.facts());
  });

  it("summarise() is null before open(), and reports the live run after", () => {
    const ctx = makeContext();
    expect(exactTotalAdapter.summarise(ctx)).toBeNull();
    exactTotalAdapter.open(ctx, resultStub(), 600);

    [T20, T20, T20].forEach((dart) => ctx.exactTotalEngine!.record(dart));

    const summary = exactTotalAdapter.summarise(ctx);
    expect(summary?.stepKey).toBe("EXACT_TOTAL");
    expect(summary?.rows[1]).toEqual({ label: "Attempts", value: "1" });
  });

  it("close() nulls the engine", () => {
    const ctx = makeContext();
    exactTotalAdapter.open(ctx, resultStub(), 600);

    exactTotalAdapter.close(ctx);

    expect(ctx.exactTotalEngine).toBeNull();
  });
});
