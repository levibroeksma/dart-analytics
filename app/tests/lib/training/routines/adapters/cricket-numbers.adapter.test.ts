// @vitest-environment jsdom
import { describe, it, expect, vi } from "vitest";
import { cricketNumbersAdapter } from "@lib/training/routines/adapters/cricket-numbers.adapter";
import { CricketNumbersEngine } from "@modules/training/exercises/cricket-numbers.engine.module";
import type { RoutinePlayContext } from "@lib/types";
import type { StartTrainingStepResponseData } from "@client/api/types";

function makeContext(): RoutinePlayContext {
  return {
    cricketNumbersEngine: null,
    startStepTimer: vi.fn(),
  } as unknown as RoutinePlayContext;
}

function resultStub(): StartTrainingStepResponseData {
  return {
    sessionId: "s1",
    exerciseTypeKey: "CRICKET_NUMBERS",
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

describe("cricketNumbersAdapter", () => {
  it("declares its key, header label and panel", () => {
    expect(cricketNumbersAdapter.key).toBe("CRICKET_NUMBERS");
    expect(cricketNumbersAdapter.headerLabel).toBe("Cricket Numbers");
    expect(cricketNumbersAdapter.title).toBe("Cricket Numbers");
    expect(cricketNumbersAdapter.panel).toBe("cricket-numbers");
    expect(cricketNumbersAdapter.completesOwnSession).toBe(false);
  });

  it("open() builds the engine at the 20 with no marks and starts the step timer", () => {
    const ctx = makeContext();

    cricketNumbersAdapter.open(ctx, resultStub(), 600);

    expect(ctx.cricketNumbersEngine).toBeInstanceOf(CricketNumbersEngine);
    expect(ctx.cricketNumbersEngine!.state()).toMatchObject({
      targetIndex: 0,
      targetMarks: 0,
      marks: 0,
      status: "IN_PROGRESS",
    });
    expect(ctx.startStepTimer).toHaveBeenCalledWith(600);
  });

  it("facts() reads the engine's fact log, and is null before open()", () => {
    const ctx = makeContext();
    expect(cricketNumbersAdapter.facts(ctx)).toBeNull();

    cricketNumbersAdapter.open(ctx, resultStub(), 600);
    [T20, T20, T20].forEach((dart) => ctx.cricketNumbersEngine!.record(dart));
    expect(cricketNumbersAdapter.facts(ctx)).toEqual(
      ctx.cricketNumbersEngine!.facts(),
    );
  });

  it("summarise() is null before open(), and reports the live run after", () => {
    const ctx = makeContext();
    expect(cricketNumbersAdapter.summarise(ctx)).toBeNull();
    cricketNumbersAdapter.open(ctx, resultStub(), 600);

    [T20, T20, T20].forEach((dart) => ctx.cricketNumbersEngine!.record(dart));

    const summary = cricketNumbersAdapter.summarise(ctx);
    expect(summary?.stepKey).toBe("CRICKET_NUMBERS");
    expect(summary?.rows[1]).toEqual({ label: "Laps", value: "0" });
  });

  it("close() nulls the engine", () => {
    const ctx = makeContext();
    cricketNumbersAdapter.open(ctx, resultStub(), 600);

    cricketNumbersAdapter.close(ctx);

    expect(ctx.cricketNumbersEngine).toBeNull();
  });
});
