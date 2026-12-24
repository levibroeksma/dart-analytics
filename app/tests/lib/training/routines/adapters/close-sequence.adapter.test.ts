// @vitest-environment jsdom
import { describe, it, expect, vi } from "vitest";
import { closeSequenceAdapter } from "@lib/training/routines/adapters/close-sequence.adapter";
import { CloseSequenceEngine } from "@modules/training/exercises/close-sequence.engine.module";
import type { RoutinePlayContext } from "@lib/types";
import type { StartTrainingStepResponseData } from "@client/api/types";

function makeContext(): RoutinePlayContext {
  return {
    closeSequenceEngine: null,
    startStepTimer: vi.fn(),
  } as unknown as RoutinePlayContext;
}

function resultStub(): StartTrainingStepResponseData {
  return {
    sessionId: "s1",
    exerciseTypeKey: "CLOSE_SEQUENCE",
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

describe("closeSequenceAdapter", () => {
  it("declares its key, header label and panel", () => {
    expect(closeSequenceAdapter.key).toBe("CLOSE_SEQUENCE");
    expect(closeSequenceAdapter.headerLabel).toBe("Mikko's Megatrain");
    expect(closeSequenceAdapter.title).toBe("Mikko's Megatrain");
    expect(closeSequenceAdapter.panel).toBe("close-sequence");
    expect(closeSequenceAdapter.completesOwnSession).toBe(false);
  });

  it("open() builds the engine on T20 and starts the step timer", () => {
    const ctx = makeContext();

    closeSequenceAdapter.open(ctx, resultStub(), 600);

    expect(ctx.closeSequenceEngine).toBeInstanceOf(CloseSequenceEngine);
    expect(ctx.closeSequenceEngine!.state()).toMatchObject({
      targetIndex: 0,
      closed: 0,
      currentTarget: { kind: "TREBLE", number: 20 },
      status: "IN_PROGRESS",
    });
    expect(ctx.startStepTimer).toHaveBeenCalledWith(600);
  });

  it("facts() reads the engine's fact log, and is null before open()", () => {
    const ctx = makeContext();
    expect(closeSequenceAdapter.facts(ctx)).toBeNull();

    closeSequenceAdapter.open(ctx, resultStub(), 600);
    [T20, T20, T20].forEach((dart) => ctx.closeSequenceEngine!.record(dart));
    expect(closeSequenceAdapter.facts(ctx)).toEqual(
      ctx.closeSequenceEngine!.facts(),
    );
  });

  it("summarise() is null before open(), and reports the live run after", () => {
    const ctx = makeContext();
    expect(closeSequenceAdapter.summarise(ctx)).toBeNull();
    closeSequenceAdapter.open(ctx, resultStub(), 600);

    [T20, T20, T20].forEach((dart) => ctx.closeSequenceEngine!.record(dart));

    const summary = closeSequenceAdapter.summarise(ctx);
    expect(summary?.stepKey).toBe("CLOSE_SEQUENCE");
    expect(summary?.rows[0]).toEqual({ label: "Closed", value: "1/20" });
  });

  it("close() nulls the engine", () => {
    const ctx = makeContext();
    closeSequenceAdapter.open(ctx, resultStub(), 600);

    closeSequenceAdapter.close(ctx);

    expect(ctx.closeSequenceEngine).toBeNull();
  });
});
