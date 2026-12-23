// @vitest-environment jsdom
import { describe, it, expect, vi } from "vitest";
import { setupFinishAdapter } from "@lib/training/routines/adapters/setup-finish.adapter";
import { SetupFinishEngine } from "@modules/training/exercises/setup-finish.engine.module";
import type { RoutinePlayContext } from "@lib/types";
import type { StartTrainingStepResponseData } from "@client/api/types";

function makeContext(): RoutinePlayContext {
  return {
    setupFinishEngine: null,
    startStepTimer: vi.fn(),
  } as unknown as RoutinePlayContext;
}

function resultStub(): StartTrainingStepResponseData {
  return {
    sessionId: "s1",
    exerciseTypeKey: "SETUP_FINISH",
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

describe("setupFinishAdapter", () => {
  it("declares its key, header label and panel", () => {
    expect(setupFinishAdapter.key).toBe("SETUP_FINISH");
    expect(setupFinishAdapter.headerLabel).toBe("Frustration");
    expect(setupFinishAdapter.title).toBe("Frustration");
    expect(setupFinishAdapter.panel).toBe("setup-finish");
    expect(setupFinishAdapter.completesOwnSession).toBe(false);
  });

  it("open() builds the engine on D1 and starts the step timer", () => {
    const ctx = makeContext();

    setupFinishAdapter.open(ctx, resultStub(), 600);

    expect(ctx.setupFinishEngine).toBeInstanceOf(SetupFinishEngine);
    expect(ctx.setupFinishEngine!.state()).toMatchObject({
      targetIndex: 0,
      setupTotal: 0,
      cleared: 0,
      attempts: 0,
      status: "IN_PROGRESS",
    });
    expect(ctx.startStepTimer).toHaveBeenCalledWith(600);
  });

  it("facts() reads the engine's fact log, and is null before open()", () => {
    const ctx = makeContext();
    expect(setupFinishAdapter.facts(ctx)).toBeNull();

    setupFinishAdapter.open(ctx, resultStub(), 600);
    ctx.setupFinishEngine!.record(TREBLE_20);
    expect(setupFinishAdapter.facts(ctx)).toEqual(
      ctx.setupFinishEngine!.facts(),
    );
  });

  it("summarise() is null before open(), and reports the live run after", () => {
    const ctx = makeContext();
    expect(setupFinishAdapter.summarise(ctx)).toBeNull();
    setupFinishAdapter.open(ctx, resultStub(), 600);

    ctx.setupFinishEngine!.record(TREBLE_20);

    const summary = setupFinishAdapter.summarise(ctx);
    expect(summary?.stepKey).toBe("SETUP_FINISH");
    expect(summary?.rows[0]).toEqual({ label: "Cleared", value: "0/21" });
  });

  it("close() nulls the engine", () => {
    const ctx = makeContext();
    setupFinishAdapter.open(ctx, resultStub(), 600);

    setupFinishAdapter.close(ctx);

    expect(ctx.setupFinishEngine).toBeNull();
  });
});
