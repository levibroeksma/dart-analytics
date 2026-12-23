// @vitest-environment jsdom
import { describe, it, expect, vi } from "vitest";
import { visitPathAdapter } from "@lib/training/routines/adapters/visit-path.adapter";
import { VisitPathEngine } from "@modules/training/exercises/visit-path.engine.module";
import type { RoutinePlayContext } from "@lib/types";
import type { StartTrainingStepResponseData } from "@client/api/types";

function makeContext(): RoutinePlayContext {
  return {
    visitPathEngine: null,
    startStepTimer: vi.fn(),
  } as unknown as RoutinePlayContext;
}

function resultStub(): StartTrainingStepResponseData {
  return {
    sessionId: "s1",
    exerciseTypeKey: "VISIT_PATH",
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

describe("visitPathAdapter", () => {
  it("declares its key, header label and panel", () => {
    expect(visitPathAdapter.key).toBe("VISIT_PATH");
    expect(visitPathAdapter.headerLabel).toBe("170 practice");
    expect(visitPathAdapter.title).toBe("170 Practice");
    expect(visitPathAdapter.panel).toBe("visit-path");
    expect(visitPathAdapter.completesOwnSession).toBe(false);
  });

  it("open() builds the engine with no attempts and starts the step timer", () => {
    const ctx = makeContext();

    visitPathAdapter.open(ctx, resultStub(), 600);

    expect(ctx.visitPathEngine).toBeInstanceOf(VisitPathEngine);
    expect(ctx.visitPathEngine!.state()).toMatchObject({
      attempts: 0,
      dartsInVisit: 0,
      status: "IN_PROGRESS",
    });
    expect(ctx.startStepTimer).toHaveBeenCalledWith(600);
  });

  it("facts() reads the engine's fact log, and is null before open()", () => {
    const ctx = makeContext();
    expect(visitPathAdapter.facts(ctx)).toBeNull();

    visitPathAdapter.open(ctx, resultStub(), 600);
    ctx.visitPathEngine!.record(T20);
    expect(visitPathAdapter.facts(ctx)).toEqual(ctx.visitPathEngine!.facts());
  });

  it("summarise() is null before open(), and reports the live run after", () => {
    const ctx = makeContext();
    expect(visitPathAdapter.summarise(ctx)).toBeNull();
    visitPathAdapter.open(ctx, resultStub(), 600);

    ctx.visitPathEngine!.record(T20);

    const summary = visitPathAdapter.summarise(ctx);
    expect(summary?.stepKey).toBe("VISIT_PATH");
    expect(summary?.rows[0]).toEqual({ label: "Checkouts", value: "0" });
  });

  it("close() nulls the engine", () => {
    const ctx = makeContext();
    visitPathAdapter.open(ctx, resultStub(), 600);

    visitPathAdapter.close(ctx);

    expect(ctx.visitPathEngine).toBeNull();
  });
});
