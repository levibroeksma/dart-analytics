// @vitest-environment jsdom
import { describe, it, expect, vi } from "vitest";
import { halvingDoublesAdapter } from "@lib/training/routines/adapters/halving-doubles.adapter";
import { HalvingDoublesEngine } from "@modules/training/exercises/halving-doubles.engine.module";
import type { RoutinePlayContext } from "@lib/types";
import type { StartTrainingStepResponseData } from "@client/api/types";

function makeContext(): RoutinePlayContext {
  return {
    halvingDoublesEngine: null,
    startStepTimer: vi.fn(),
  } as unknown as RoutinePlayContext;
}

function resultStub(): StartTrainingStepResponseData {
  return {
    sessionId: "s1",
    exerciseTypeKey: "HALVING_DOUBLES",
    configuration: {},
    participant: { ref: "pt1", displayName: "Levi" },
  } as StartTrainingStepResponseData;
}

const DOUBLE_20 = {
  hitTargetNumber: 20,
  hitZoneKey: "DOUBLE" as const,
  locationX: 0,
  locationY: 0,
};

describe("halvingDoublesAdapter", () => {
  it("declares its key, header label and panel", () => {
    expect(halvingDoublesAdapter.key).toBe("HALVING_DOUBLES");
    expect(halvingDoublesAdapter.headerLabel).toBe("Halving Doubles");
    expect(halvingDoublesAdapter.title).toBe("Halving Doubles");
    expect(halvingDoublesAdapter.panel).toBe("halving-doubles");
    expect(halvingDoublesAdapter.completesOwnSession).toBe(false);
  });

  it("open() builds the engine on D20 and starts the step timer", () => {
    const ctx = makeContext();

    halvingDoublesAdapter.open(ctx, resultStub(), 600);

    expect(ctx.halvingDoublesEngine).toBeInstanceOf(HalvingDoublesEngine);
    expect(ctx.halvingDoublesEngine!.state()).toMatchObject({
      targetIndex: 0,
      remaining: 40,
      points: 0,
      attempts: 0,
      status: "IN_PROGRESS",
    });
    expect(ctx.startStepTimer).toHaveBeenCalledWith(600);
  });

  it("facts() reads the engine's fact log, and is null before open()", () => {
    const ctx = makeContext();
    expect(halvingDoublesAdapter.facts(ctx)).toBeNull();

    halvingDoublesAdapter.open(ctx, resultStub(), 600);
    ctx.halvingDoublesEngine!.record(DOUBLE_20);
    expect(halvingDoublesAdapter.facts(ctx)).toEqual(
      ctx.halvingDoublesEngine!.facts(),
    );
  });

  it("summarise() is null before open(), and reports the live run after", () => {
    const ctx = makeContext();
    expect(halvingDoublesAdapter.summarise(ctx)).toBeNull();
    halvingDoublesAdapter.open(ctx, resultStub(), 600);

    ctx.halvingDoublesEngine!.record(DOUBLE_20);

    const summary = halvingDoublesAdapter.summarise(ctx);
    expect(summary?.stepKey).toBe("HALVING_DOUBLES");
    expect(summary?.rows[0]).toEqual({ label: "Points", value: "3" });
  });

  it("close() nulls the engine", () => {
    const ctx = makeContext();
    halvingDoublesAdapter.open(ctx, resultStub(), 600);

    halvingDoublesAdapter.close(ctx);

    expect(ctx.halvingDoublesEngine).toBeNull();
  });
});
