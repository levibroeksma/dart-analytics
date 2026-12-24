import { describe, expect, it } from "vitest";
import { getDartExerciseEngineFactory } from "@modules/training/exercises/dart-engine.registry";
import { checkoutRunExercise } from "@modules/training/exercises/checkout-exercise-spec.module";
import {
  dartWalkJudge,
  unreachableFails,
} from "@modules/game/checkout-policies";
import { NO_INTENT } from "@modules/game/turn-log.module";
import type { DartObservation } from "@modules/types";

const D20: DartObservation = {
  hitTargetNumber: 20,
  hitZoneKey: "DOUBLE",
  locationX: null,
  locationY: null,
};
const MISS: DartObservation = {
  hitTargetNumber: null,
  hitZoneKey: "MISS",
  locationX: null,
  locationY: null,
};

/** Two attempts at 40, whatever their outcome. */
const run = checkoutRunExercise({
  exerciseRulesetVersionKey: "CHECKOUT_PYRAMID_V1",
  firstTarget: 40,
  initialExt: null,
  rules: {
    judge: unreachableFails,
    onAttemptClose: (seat) => seat,
    nextTarget: ({ attempts }) => (attempts < 2 ? 40 : null),
  },
  project: ({ remaining }) => ({ remaining }),
  intent: () => NO_INTENT,
});
class TwoAttempts extends run.Engine {}
const { factory } = run.register(TwoAttempts);

describe("checkoutRunExercise", () => {
  it("adds the shared counters to the exercise's own fields", () => {
    const engine = factory.create({});
    engine.record(D20);
    engine.record(MISS);
    expect(engine.state()).toEqual({
      remaining: 40,
      attempts: 1,
      finishes: 0,
      dartsInVisit: 1,
      dartsThrown: 2,
      status: "IN_PROGRESS",
    });
  });

  it("closes an attempt after one visit and ends when no target is left", () => {
    const engine = factory.create({});
    [MISS, MISS, MISS, D20].forEach((dart) => engine.record(dart));
    expect(engine.state()).toMatchObject({
      attempts: 2,
      finishes: 1,
      status: "COMPLETE",
    });
    expect(engine.isComplete()).toBe(true);
  });

  it("is complete but not finished when the time runs out", () => {
    const engine = new TwoAttempts({});
    engine.record(D20);
    engine.expireTimer();
    expect(engine.state()).toMatchObject({ finishes: 0, status: "COMPLETE" });
  });

  it("reads its rules and its fields from the parsed configuration", () => {
    const configured = checkoutRunExercise<
      null,
      { last: number },
      { last: number }
    >({
      exerciseRulesetVersionKey: "CHECKOUT_TIERS_V1",
      firstTarget: 40,
      initialExt: null,
      parse: (config) => ({ last: Number((config as { last: unknown }).last) }),
      rules: ({ last }) => ({
        judge: unreachableFails,
        onAttemptClose: (seat) => seat,
        nextTarget: ({ attempts }) => (attempts < last ? 40 : null),
      }),
      project: (_seat, _turns, { last }) => ({ last }),
      intent: () => NO_INTENT,
    });
    class Configured extends configured.Engine {}
    const engine = configured.register(Configured).factory.create({
      last: 1,
    });
    engine.record(D20);
    expect(engine.state()).toMatchObject({ last: 1, status: "COMPLETE" });
  });

  it("keeps an attempt open for the visits its rules allow", () => {
    const twoVisits = checkoutRunExercise({
      exerciseRulesetVersionKey: "CHECKOUT_PYRAMID_V1",
      firstTarget: 40,
      initialExt: null,
      rules: {
        visitsPerAttempt: 2,
        judge: dartWalkJudge,
        onAttemptClose: (seat) => seat,
        nextTarget: () => 40,
      },
      project: ({ visitIndex }) => ({ visitIndex }),
      intent: () => NO_INTENT,
    });
    const engine = new twoVisits.Engine({});
    [MISS, MISS, MISS].forEach((dart) => engine.record(dart));
    expect(engine.state()).toMatchObject({ attempts: 0, visitIndex: 1 });
    engine.record(D20);
    expect(engine.state()).toMatchObject({ attempts: 1, visitIndex: 0 });
  });

  it("refuses a configuration and registers the named class under its key", () => {
    expect(factory.create({})).toBeInstanceOf(TwoAttempts);
    expect(() => new TwoAttempts({ level: 1 } as never)).toThrow();
    expect(getDartExerciseEngineFactory("CHECKOUT_PYRAMID_V1")).toBe(factory);
  });
});
