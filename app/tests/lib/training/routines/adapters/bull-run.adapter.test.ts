// @vitest-environment jsdom
import { describe, it, expect, vi } from "vitest";
import { bullRunAdapter } from "@lib/training/routines/adapters/bull-run.adapter";
import { BullRunEngine } from "@modules/training/exercises/bull-run.engine.module";
import type { RoutinePlayContext } from "@lib/types";
import type { StartTrainingStepResponseData } from "@client/api/types";

function makeContext(): RoutinePlayContext {
  return {
    bullRunEngine: null,
    startStepTimer: vi.fn(),
  } as unknown as RoutinePlayContext;
}

function resultStub(): StartTrainingStepResponseData {
  return {
    sessionId: "s1",
    exerciseTypeKey: "BULL_RUN",
    configuration: {},
    participant: { ref: "pt1", displayName: "Levi" },
  } as StartTrainingStepResponseData;
}

const BULLSEYE = {
  hitTargetNumber: 25,
  hitZoneKey: "INNER_BULL" as const,
  locationX: 0,
  locationY: 0,
};

describe("bullRunAdapter", () => {
  it("declares its key, header label and panel", () => {
    expect(bullRunAdapter.key).toBe("BULL_RUN");
    expect(bullRunAdapter.headerLabel).toBe("Bullseye 500");
    expect(bullRunAdapter.title).toBe("Bullseye 500");
    expect(bullRunAdapter.panel).toBe("bull-run");
    expect(bullRunAdapter.completesOwnSession).toBe(false);
  });

  it("open() builds the engine at 0 and starts the step timer", () => {
    const ctx = makeContext();

    bullRunAdapter.open(ctx, resultStub(), 600);

    expect(ctx.bullRunEngine).toBeInstanceOf(BullRunEngine);
    expect(ctx.bullRunEngine!.state()).toMatchObject({
      total: 0,
      bestTotal: 0,
      resets: 0,
      status: "IN_PROGRESS",
    });
    expect(ctx.startStepTimer).toHaveBeenCalledWith(600);
  });

  it("facts() reads the engine's fact log, and is null before open()", () => {
    const ctx = makeContext();
    expect(bullRunAdapter.facts(ctx)).toBeNull();

    bullRunAdapter.open(ctx, resultStub(), 600);
    ctx.bullRunEngine!.record(BULLSEYE);
    expect(bullRunAdapter.facts(ctx)).toEqual(ctx.bullRunEngine!.facts());
  });

  it("summarise() is null before open(), and reports the live run after", () => {
    const ctx = makeContext();
    expect(bullRunAdapter.summarise(ctx)).toBeNull();
    bullRunAdapter.open(ctx, resultStub(), 600);

    ctx.bullRunEngine!.record(BULLSEYE);

    const summary = bullRunAdapter.summarise(ctx);
    expect(summary?.stepKey).toBe("BULL_RUN");
    expect(summary?.rows[0]).toEqual({ label: "Best total", value: "50" });
  });

  it("close() nulls the engine", () => {
    const ctx = makeContext();
    bullRunAdapter.open(ctx, resultStub(), 600);

    bullRunAdapter.close(ctx);

    expect(ctx.bullRunEngine).toBeNull();
  });
});
