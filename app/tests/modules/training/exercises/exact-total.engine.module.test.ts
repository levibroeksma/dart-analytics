import { describe, expect, it } from "vitest";
import {
  ExactTotalEngine,
  foldExactTotalState,
} from "@modules/training/exercises/exact-total.engine.module";
import { getDartExerciseEngineFactory } from "@modules/training/exercises/dart-engine.registry";
import type { DartObservation } from "@modules/types";

const CONFIG = {};

function dart(
  hitTargetNumber: number | null,
  hitZoneKey: DartObservation["hitZoneKey"],
): DartObservation {
  return { hitTargetNumber, hitZoneKey, locationX: null, locationY: null };
}

const S = (number: number) => dart(number, "OUTER_SINGLE");
const D = (number: number) => dart(number, "DOUBLE");
const T = (number: number) => dart(number, "TREBLE");
const MISS = dart(null, "MISS");

/** 99 after eight darts: 60 in the first visit, 38 in the second, then 1 and 0. */
const NINETY_NINE = [S(20), S(20), S(20), S(20), S(10), S(8), S(1), MISS];

function play(darts: readonly DartObservation[]): ExactTotalEngine {
  const engine = new ExactTotalEngine(CONFIG);
  darts.forEach((each) => engine.record(each));
  return engine;
}

const visitLengths = (engine: ExactTotalEngine) =>
  engine.facts().turns.map((turn) => turn.darts.length);

describe("ExactTotalEngine", () => {
  it("starts an attempt at 0 of 100", () => {
    expect(play([]).state()).toEqual({
      total: 0,
      remaining: 100,
      attemptDart: 0,
      successes: 0,
      successDarts: 0,
      lastAttempt: null,
      attempts: 0,
      finishes: 0,
      dartsInVisit: 0,
      dartsThrown: 0,
      status: "IN_PROGRESS",
    });
  });

  it("carries the total and the dart count across visits", () => {
    expect(play([S(20), S(20), S(20), S(5)]).state()).toMatchObject({
      total: 65,
      remaining: 35,
      attemptDart: 4,
      attempts: 0,
      dartsInVisit: 1,
    });
  });

  it.each([
    ["on a double, in two darts", [T(20), D(20)], 2],
    ["on a single, no double needed", [T(20), S(20), S(20)], 3],
    ["in the second visit", [S(20), S(20), S(20), D(20)], 4],
    ["with the ninth dart", [...NINETY_NINE, S(1)], 9],
  ])("succeeds on exactly 100 %s", (_case, darts, used) => {
    expect(play(darts).state()).toMatchObject({
      successes: 1,
      successDarts: used,
      lastAttempt: "SUCCESS",
      attempts: 1,
      total: 0,
      attemptDart: 0,
    });
  });

  it("fails an attempt the moment it passes 100, and the next dart starts over", () => {
    const engine = play([T(20), T(20), S(7)]);
    expect(engine.state()).toMatchObject({
      successes: 0,
      attempts: 1,
      lastAttempt: "OVER",
      total: 7,
      attemptDart: 1,
    });
    expect(visitLengths(engine)).toEqual([2, 1]);
  });

  it("fails an attempt over 100 in its last visit", () => {
    expect(play([...NINETY_NINE, S(2)]).state()).toMatchObject({
      successes: 0,
      attempts: 1,
      lastAttempt: "OVER",
    });
  });

  it("fails an attempt still under 100 after nine darts", () => {
    expect(play([...NINETY_NINE, MISS]).state()).toMatchObject({
      successes: 0,
      successDarts: 0,
      attempts: 1,
      lastAttempt: "UNDER",
      total: 0,
    });
  });

  it("adds up the darts of successes only", () => {
    const engine = play([T(20), D(20), T(20), T(20), T(20), S(20), S(20)]);
    expect(engine.state()).toMatchObject({
      successes: 2,
      attempts: 3,
      successDarts: 5,
      dartsThrown: 7,
    });
  });

  it("keeps going until the time runs out and leaves an open attempt unjudged", () => {
    const engine = play([T(20), D(20), T(20)]);
    expect(engine.isComplete()).toBe(false);
    engine.expireTimer();
    expect(engine.state()).toMatchObject({
      successes: 1,
      attempts: 1,
      dartsThrown: 3,
      status: "COMPLETE",
    });
    expect(() => engine.record(MISS)).toThrow();
  });

  it("undoes the dart that ended an attempt", () => {
    const engine = play([T(20), T(20)]);
    engine.undo();
    expect(engine.state()).toMatchObject({
      total: 60,
      attempts: 0,
      lastAttempt: null,
    });
    engine.record(D(20));
    expect(engine.state()).toMatchObject({ successes: 1 });
    expect(visitLengths(engine)).toEqual([2]);
  });

  it("stores no intent on any dart", () => {
    const [turn] = play([T(20), S(20), S(20)]).facts().turns;
    expect(
      turn.darts.every(
        (d) => d.intendedTargetNumber === null && d.intendedZoneKey === null,
      ),
    ).toBe(true);
  });

  it("refolds and resumes to the same state from its facts", () => {
    const engine = play([T(20), T(20), ...NINETY_NINE]);
    expect(foldExactTotalState(engine.facts(), CONFIG, false)).toEqual(
      engine.state(),
    );
    const resumed = getDartExerciseEngineFactory("EXACT_TOTAL_V1")!.create(
      CONFIG,
      engine.facts(),
    );
    expect(resumed).toBeInstanceOf(ExactTotalEngine);
    expect(resumed.record(S(1))).toMatchObject({ successes: 1 });
  });
});
