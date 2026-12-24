// @vitest-environment jsdom
import { describe, it, expect, vi } from "vitest";
import { doubleDownAdapter } from "@lib/training/routines/adapters/double-down.adapter";
import { DoubleDownEngine } from "@modules/training/exercises/double-down.engine.module";
import type { RoutinePlayContext } from "@lib/types";
import type { StartTrainingStepResponseData } from "@client/api/types";

function makeContext(): RoutinePlayContext {
  return {
    doubleDownEngine: null,
    startStepTimer: vi.fn(),
  } as unknown as RoutinePlayContext;
}

function resultStub(): StartTrainingStepResponseData {
  return {
    sessionId: "s1",
    exerciseTypeKey: "DOUBLE_DOWN",
    configuration: { drawSeed: 1 },
    participant: { ref: "pt1", displayName: "Levi" },
  } as StartTrainingStepResponseData;
}

const T20 = {
  hitTargetNumber: 20,
  hitZoneKey: "TREBLE" as const,
  locationX: 0,
  locationY: -103,
};

describe("doubleDownAdapter", () => {
  it("declares its key, header label and panel", () => {
    expect(doubleDownAdapter.key).toBe("DOUBLE_DOWN");
    expect(doubleDownAdapter.headerLabel).toBe("Double Down");
    expect(doubleDownAdapter.title).toBe("Double Down");
    expect(doubleDownAdapter.panel).toBe("double-down");
    expect(doubleDownAdapter.completesOwnSession).toBe(false);
  });

  it("open() builds the engine at the first drawn outshot and starts the step timer", () => {
    const ctx = makeContext();

    doubleDownAdapter.open(ctx, resultStub(), 600);

    expect(ctx.doubleDownEngine).toBeInstanceOf(DoubleDownEngine);
    expect(ctx.doubleDownEngine!.state()).toMatchObject({
      currentTry: 1,
      attempts: 0,
      status: "IN_PROGRESS",
    });
    expect(ctx.startStepTimer).toHaveBeenCalledWith(600);
  });

  it("facts() reads the engine's fact log, and is null before open()", () => {
    const ctx = makeContext();
    expect(doubleDownAdapter.facts(ctx)).toBeNull();

    doubleDownAdapter.open(ctx, resultStub(), 600);
    [T20, T20, T20].forEach((dart) => ctx.doubleDownEngine!.record(dart));
    expect(doubleDownAdapter.facts(ctx)).toEqual(ctx.doubleDownEngine!.facts());
  });

  it("summarise() is null before open(), and reports the live run after", () => {
    const ctx = makeContext();
    expect(doubleDownAdapter.summarise(ctx)).toBeNull();
    doubleDownAdapter.open(ctx, resultStub(), 600);

    [T20, T20, T20].forEach((dart) => ctx.doubleDownEngine!.record(dart));

    const summary = doubleDownAdapter.summarise(ctx);
    expect(summary?.stepKey).toBe("DOUBLE_DOWN");
    expect(summary?.rows[1]).toEqual({ label: "Attempts", value: "1" });
  });

  it("close() nulls the engine", () => {
    const ctx = makeContext();
    doubleDownAdapter.open(ctx, resultStub(), 600);

    doubleDownAdapter.close(ctx);

    expect(ctx.doubleDownEngine).toBeNull();
  });
});
