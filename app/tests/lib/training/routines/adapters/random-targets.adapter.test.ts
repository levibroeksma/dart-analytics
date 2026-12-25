// @vitest-environment jsdom
import { describe, it, expect, vi } from "vitest";
import { randomTargetsAdapter } from "@lib/training/routines/adapters/random-targets.adapter";
import { RandomTargetsEngine } from "@modules/training/exercises/random-targets.engine.module";
import type { RoutinePlayContext } from "@lib/types";
import type { StartTrainingStepResponseData } from "@client/api/types";

function makeContext(): RoutinePlayContext {
  return {
    randomTargetsEngine: null,
    startStepTimer: vi.fn(),
  } as unknown as RoutinePlayContext;
}

function resultStub(): StartTrainingStepResponseData {
  return {
    sessionId: "s1",
    exerciseTypeKey: "RANDOM_TARGETS",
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

describe("randomTargetsAdapter", () => {
  it("declares its key, header label and panel", () => {
    expect(randomTargetsAdapter.key).toBe("RANDOM_TARGETS");
    expect(randomTargetsAdapter.headerLabel).toBe("Random Targets");
    expect(randomTargetsAdapter.title).toBe("Random Targets");
    expect(randomTargetsAdapter.panel).toBe("random-targets");
    expect(randomTargetsAdapter.completesOwnSession).toBe(false);
  });

  it("open() builds the engine on the drawn targets and starts the step timer", () => {
    const ctx = makeContext();

    randomTargetsAdapter.open(ctx, resultStub(), 600);

    expect(ctx.randomTargetsEngine).toBeInstanceOf(RandomTargetsEngine);
    expect(ctx.randomTargetsEngine!.state()).toMatchObject({
      targetIndex: 0,
      hits: 0,
      dartsThrown: 0,
      status: "IN_PROGRESS",
    });
    expect(ctx.startStepTimer).toHaveBeenCalledWith(600);
  });

  it("facts() reads the engine's fact log, and is null before open()", () => {
    const ctx = makeContext();
    expect(randomTargetsAdapter.facts(ctx)).toBeNull();

    randomTargetsAdapter.open(ctx, resultStub(), 600);
    [T20, T20, T20].forEach((dart) => ctx.randomTargetsEngine!.record(dart));
    expect(randomTargetsAdapter.facts(ctx)).toEqual(
      ctx.randomTargetsEngine!.facts(),
    );
  });

  it("summarise() is null before open(), and reports the live run after", () => {
    const ctx = makeContext();
    expect(randomTargetsAdapter.summarise(ctx)).toBeNull();
    randomTargetsAdapter.open(ctx, resultStub(), 600);

    [T20, T20, T20].forEach((dart) => ctx.randomTargetsEngine!.record(dart));

    const summary = randomTargetsAdapter.summarise(ctx);
    expect(summary?.stepKey).toBe("RANDOM_TARGETS");
    expect(summary?.rows.at(-1)).toEqual({ label: "Darts", value: "3" });
  });

  it("close() nulls the engine", () => {
    const ctx = makeContext();
    randomTargetsAdapter.open(ctx, resultStub(), 600);

    randomTargetsAdapter.close(ctx);

    expect(ctx.randomTargetsEngine).toBeNull();
  });
});
