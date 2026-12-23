// @vitest-environment jsdom
import { describe, it, expect, vi } from "vitest";
import { doublesCountdownAdapter } from "@lib/training/routines/adapters/doubles-countdown.adapter";
import { DoublesCountdownEngine } from "@modules/training/exercises/doubles-countdown.engine.module";
import type { RoutinePlayContext } from "@lib/types";
import type { StartTrainingStepResponseData } from "@client/api/types";

function makeContext(): RoutinePlayContext {
  return {
    doublesCountdownEngine: null,
    startStepTimer: vi.fn(),
  } as unknown as RoutinePlayContext;
}

function resultStub(): StartTrainingStepResponseData {
  return {
    sessionId: "s1",
    exerciseTypeKey: "DOUBLES_COUNTDOWN",
    configuration: {},
    participant: { ref: "pt1", displayName: "Levi" },
  } as StartTrainingStepResponseData;
}

const D1 = {
  hitTargetNumber: 1,
  hitZoneKey: "DOUBLE" as const,
  locationX: 52,
  locationY: -158,
};

describe("doublesCountdownAdapter", () => {
  it("declares its key, header label and panel", () => {
    expect(doublesCountdownAdapter.key).toBe("DOUBLES_COUNTDOWN");
    expect(doublesCountdownAdapter.headerLabel).toBe("420");
    expect(doublesCountdownAdapter.title).toBe("420");
    expect(doublesCountdownAdapter.panel).toBe("doubles-countdown");
    expect(doublesCountdownAdapter.completesOwnSession).toBe(false);
  });

  it("open() builds the engine at 420 on D1 and starts the step timer", () => {
    const ctx = makeContext();

    doublesCountdownAdapter.open(ctx, resultStub(), 600);

    expect(ctx.doublesCountdownEngine).toBeInstanceOf(DoublesCountdownEngine);
    expect(ctx.doublesCountdownEngine!.state()).toMatchObject({
      remaining: 420,
      targetIndex: 0,
      status: "IN_PROGRESS",
    });
    expect(ctx.startStepTimer).toHaveBeenCalledWith(600);
  });

  it("facts() reads the engine's fact log, and is null before open()", () => {
    const ctx = makeContext();
    expect(doublesCountdownAdapter.facts(ctx)).toBeNull();

    doublesCountdownAdapter.open(ctx, resultStub(), 600);
    ctx.doublesCountdownEngine!.record(D1);
    expect(doublesCountdownAdapter.facts(ctx)).toEqual(
      ctx.doublesCountdownEngine!.facts(),
    );
  });

  it("summarise() is null before open(), and reports the live run after", () => {
    const ctx = makeContext();
    expect(doublesCountdownAdapter.summarise(ctx)).toBeNull();
    doublesCountdownAdapter.open(ctx, resultStub(), 600);

    ctx.doublesCountdownEngine!.record(D1);

    const summary = doublesCountdownAdapter.summarise(ctx);
    expect(summary?.stepKey).toBe("DOUBLES_COUNTDOWN");
    expect(summary?.rows[0]).toEqual({ label: "Remaining", value: "418" });
  });

  it("close() nulls the engine", () => {
    const ctx = makeContext();
    doublesCountdownAdapter.open(ctx, resultStub(), 600);

    doublesCountdownAdapter.close(ctx);

    expect(ctx.doublesCountdownEngine).toBeNull();
  });
});
