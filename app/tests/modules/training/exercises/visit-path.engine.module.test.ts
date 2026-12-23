import { describe, expect, it } from "vitest";
import {
  VISIT_PATH,
  VisitPathEngine,
  foldVisitPathState,
  visitPathEngineFactory,
} from "@modules/training/exercises/visit-path.engine.module";
import { getDartExerciseEngineFactory } from "@modules/training/exercises/dart-engine.registry";
import type { DartObservation } from "@modules/types";

const CONFIG = {};

function dart(
  hitTargetNumber: number | null,
  hitZoneKey: DartObservation["hitZoneKey"],
): DartObservation {
  return { hitTargetNumber, hitZoneKey, locationX: null, locationY: null };
}

const MISS = dart(null, "MISS");
const T20 = dart(20, "TREBLE");
const S20 = dart(20, "OUTER_SINGLE");
const T19 = dart(19, "TREBLE");
const BULL = dart(25, "INNER_BULL");
const OUTER = dart(25, "OUTER_BULL");

function play(darts: DartObservation[]): VisitPathEngine {
  const engine = new VisitPathEngine(CONFIG);
  darts.forEach((each) => engine.record(each));
  return engine;
}

describe("VisitPathEngine (170 Practice)", () => {
  it("walks the fixed path: T20, T20, then the bullseye", () => {
    expect(VISIT_PATH).toEqual([
      { intendedTargetNumber: 20, intendedZoneKey: "TREBLE" },
      { intendedTargetNumber: 20, intendedZoneKey: "TREBLE" },
      { intendedTargetNumber: 25, intendedZoneKey: "INNER_BULL" },
    ]);
  });

  it("starts with no attempts and no last result", () => {
    expect(play([]).state()).toEqual({
      attempts: 0,
      checkouts: 0,
      twoOfThree: 0,
      trebleHits: 0,
      trebleDarts: 0,
      bullseyes: 0,
      bullDarts: 0,
      lastAttempt: null,
      slotHits: [],
      dartsInVisit: 0,
      dartsThrown: 0,
      status: "IN_PROGRESS",
    });
  });

  it("stores each dart slot's own intent", () => {
    const engine = play([MISS, MISS, MISS, MISS]);
    expect(
      engine
        .facts()
        .turns.flatMap((turn) => turn.darts)
        .map((each) => [each.intendedTargetNumber, each.intendedZoneKey]),
    ).toEqual([
      [20, "TREBLE"],
      [20, "TREBLE"],
      [25, "INNER_BULL"],
      [20, "TREBLE"],
    ]);
  });

  it("checks out only when every dart hits its own target", () => {
    const state = play([T20, T20, BULL]).state();
    expect(state).toMatchObject({
      attempts: 1,
      checkouts: 1,
      twoOfThree: 1,
      lastAttempt: 3,
      dartsInVisit: 0,
    });
  });

  it("counts an outer bull, a single 20 or a T19 as off the path", () => {
    const state = play([T20, S20, OUTER, T19, T20, BULL]).state();
    expect(state).toMatchObject({
      attempts: 2,
      checkouts: 0,
      twoOfThree: 1,
      trebleHits: 2,
      trebleDarts: 4,
      bullseyes: 1,
      bullDarts: 2,
      lastAttempt: 2,
    });
  });

  it("throws all three darts after a miss and judges the visit on the third", () => {
    const engine = play([MISS, T20]);
    expect(engine.state()).toMatchObject({
      attempts: 0,
      slotHits: [false, true],
      dartsInVisit: 2,
      dartsThrown: 2,
    });
    engine.record(BULL);
    expect(engine.state()).toMatchObject({
      attempts: 1,
      twoOfThree: 1,
      lastAttempt: 2,
      slotHits: [],
    });
    expect(engine.facts().turns).toHaveLength(1);
  });

  it("keeps starting attempts past the block of ten until the time runs out", () => {
    const engine = play(Array.from({ length: 33 }, () => MISS));
    expect(engine.state()).toMatchObject({ attempts: 11, dartsThrown: 33 });
    engine.expireTimer();
    expect(engine.state().status).toBe("COMPLETE");
  });

  it("refolds its facts to the same state", () => {
    const engine = play([T20, T20, BULL, T20, MISS]);
    expect(foldVisitPathState(engine.facts(), CONFIG, false)).toEqual(
      engine.state(),
    );
  });

  it("registers its factory under VISIT_PATH_V1", () => {
    expect(getDartExerciseEngineFactory("VISIT_PATH_V1")).toBe(
      visitPathEngineFactory,
    );
  });
});
