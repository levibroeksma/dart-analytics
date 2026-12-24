// @vitest-environment jsdom
import { describe, it, expect, vi } from "vitest";
import { jdcChallengeAdapter } from "@lib/training/routines/adapters/jdc-challenge.adapter";
import { JdcChallengeEngine } from "@modules/training/exercises/jdc-challenge.engine.module";
import type { RoutinePlayContext } from "@lib/types";
import type { StartTrainingStepResponseData } from "@client/api/types";

function makeContext(): RoutinePlayContext {
  return {
    jdcChallengeEngine: null,
    startStepTimer: vi.fn(),
  } as unknown as RoutinePlayContext;
}

function resultStub(): StartTrainingStepResponseData {
  return {
    sessionId: "s1",
    exerciseTypeKey: "JDC_CHALLENGE",
    configuration: {},
    participant: { ref: "pt1", displayName: "Levi" },
  } as StartTrainingStepResponseData;
}

/** S10, D10, T10: a Shanghai on 10. */
const SHANGHAI = (
  [
    [10, "INNER_SINGLE"],
    [10, "DOUBLE"],
    [10, "TREBLE"],
  ] as const
).map(([hitTargetNumber, hitZoneKey]) => ({
  hitTargetNumber,
  hitZoneKey,
  locationX: 0,
  locationY: 0,
}));

describe("jdcChallengeAdapter", () => {
  it("declares its key, header label and panel", () => {
    expect(jdcChallengeAdapter.key).toBe("JDC_CHALLENGE");
    expect(jdcChallengeAdapter.headerLabel).toBe("JDC Challenge");
    expect(jdcChallengeAdapter.title).toBe("JDC Challenge");
    expect(jdcChallengeAdapter.panel).toBe("jdc-challenge");
    expect(jdcChallengeAdapter.completesOwnSession).toBe(false);
  });

  it("open() builds the engine on 10 and starts the step timer", () => {
    const ctx = makeContext();

    jdcChallengeAdapter.open(ctx, resultStub(), 600);

    expect(ctx.jdcChallengeEngine).toBeInstanceOf(JdcChallengeEngine);
    expect(ctx.jdcChallengeEngine!.state()).toMatchObject({
      targetIndex: 0,
      total: 0,
      currentTarget: { kind: "NUMBER", number: 10 },
      status: "IN_PROGRESS",
    });
    expect(ctx.startStepTimer).toHaveBeenCalledWith(600);
  });

  it("facts() reads the engine's fact log, and is null before open()", () => {
    const ctx = makeContext();
    expect(jdcChallengeAdapter.facts(ctx)).toBeNull();

    jdcChallengeAdapter.open(ctx, resultStub(), 600);
    SHANGHAI.forEach((dart) => ctx.jdcChallengeEngine!.record(dart));
    expect(jdcChallengeAdapter.facts(ctx)).toEqual(
      ctx.jdcChallengeEngine!.facts(),
    );
  });

  it("summarise() is null before open(), and reports the live run after", () => {
    const ctx = makeContext();
    expect(jdcChallengeAdapter.summarise(ctx)).toBeNull();
    jdcChallengeAdapter.open(ctx, resultStub(), 600);

    SHANGHAI.forEach((dart) => ctx.jdcChallengeEngine!.record(dart));

    const summary = jdcChallengeAdapter.summarise(ctx);
    expect(summary?.stepKey).toBe("JDC_CHALLENGE");
    expect(summary?.rows[0]).toEqual({ label: "Total", value: "160" });
  });

  it("close() nulls the engine", () => {
    const ctx = makeContext();
    jdcChallengeAdapter.open(ctx, resultStub(), 600);

    jdcChallengeAdapter.close(ctx);

    expect(ctx.jdcChallengeEngine).toBeNull();
  });
});
