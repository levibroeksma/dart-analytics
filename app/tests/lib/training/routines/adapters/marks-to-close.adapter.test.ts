// @vitest-environment jsdom
import { describe, it, expect, vi } from "vitest";
import { marksToCloseAdapter } from "@lib/training/routines/adapters/marks-to-close.adapter";
import { MarksToCloseEngine } from "@modules/training/exercises/marks-to-close.engine.module";
import type { RoutinePlayContext } from "@lib/types";
import type { StartTrainingStepResponseData } from "@client/api/types";

function makeContext(): RoutinePlayContext {
  return {
    marksToCloseEngine: null,
    startStepTimer: vi.fn(),
  } as unknown as RoutinePlayContext;
}

function resultStub(): StartTrainingStepResponseData {
  return {
    sessionId: "s1",
    exerciseTypeKey: "MARKS_TO_CLOSE",
    configuration: {},
    participant: { ref: "pt1", displayName: "Levi" },
  } as StartTrainingStepResponseData;
}

const S20 = {
  hitTargetNumber: 20,
  hitZoneKey: "SINGLE" as const,
  locationX: 0,
  locationY: -130,
};

describe("marksToCloseAdapter", () => {
  it("declares its key, header label and panel", () => {
    expect(marksToCloseAdapter.key).toBe("MARKS_TO_CLOSE");
    expect(marksToCloseAdapter.headerLabel).toBe("A1 Routine");
    expect(marksToCloseAdapter.title).toBe("A1 Routine");
    expect(marksToCloseAdapter.panel).toBe("marks-to-close");
    expect(marksToCloseAdapter.completesOwnSession).toBe(false);
  });

  it("open() builds the engine on 20 with nothing marked and starts the step timer", () => {
    const ctx = makeContext();

    marksToCloseAdapter.open(ctx, resultStub(), 600);

    expect(ctx.marksToCloseEngine).toBeInstanceOf(MarksToCloseEngine);
    expect(ctx.marksToCloseEngine!.state()).toMatchObject({
      marks: 0,
      targetIndex: 0,
      round: 1,
      status: "IN_PROGRESS",
    });
    expect(ctx.startStepTimer).toHaveBeenCalledWith(600);
  });

  it("facts() reads the engine's fact log, and is null before open()", () => {
    const ctx = makeContext();
    expect(marksToCloseAdapter.facts(ctx)).toBeNull();

    marksToCloseAdapter.open(ctx, resultStub(), 600);
    ctx.marksToCloseEngine!.record(S20);
    expect(marksToCloseAdapter.facts(ctx)).toEqual(
      ctx.marksToCloseEngine!.facts(),
    );
  });

  it("summarise() is null before open(), and reports the live run after", () => {
    const ctx = makeContext();
    expect(marksToCloseAdapter.summarise(ctx)).toBeNull();
    marksToCloseAdapter.open(ctx, resultStub(), 600);

    ctx.marksToCloseEngine!.record(S20);

    const summary = marksToCloseAdapter.summarise(ctx);
    expect(summary?.stepKey).toBe("MARKS_TO_CLOSE");
    expect(summary?.rows[0]).toEqual({ label: "Marks", value: "0/45" });
  });

  it("close() nulls the engine", () => {
    const ctx = makeContext();
    marksToCloseAdapter.open(ctx, resultStub(), 600);

    marksToCloseAdapter.close(ctx);

    expect(ctx.marksToCloseEngine).toBeNull();
  });
});
