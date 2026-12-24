import { describe, expect, it } from "vitest";
import {
  foldHalvingDoublesState,
  HALVING_DOUBLES_PATH,
  HalvingDoublesEngine,
} from "@modules/training/exercises/halving-doubles.engine.module";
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
const MISS = dart(null, "MISS");

/** Every listed double hit with its first dart. */
const PERFECT = HALVING_DOUBLES_PATH.map(({ number }) => D(number));

function play(darts: readonly DartObservation[]): HalvingDoublesEngine {
  const engine = new HalvingDoublesEngine(CONFIG);
  darts.forEach((each) => engine.record(each));
  return engine;
}

describe("HalvingDoublesEngine", () => {
  it("lists the even doubles from D20 down to D2", () => {
    expect(HALVING_DOUBLES_PATH.map(({ number }) => number)).toEqual([
      20, 18, 16, 14, 12, 10, 8, 6, 4, 2,
    ]);
  });

  it("starts on D20 with 40 left", () => {
    expect(play([]).state()).toEqual({
      targetIndex: 0,
      remaining: 40,
      points: 0,
      lastPoints: null,
      checkouts: 0,
      attempts: 0,
      finishes: 0,
      dartsInVisit: 0,
      dartsThrown: 0,
      status: "IN_PROGRESS",
    });
  });

  it.each([
    ["first", [D(20)], 3],
    ["second", [MISS, D(20)], 2],
    ["third", [MISS, MISS, D(20)], 1],
    ["second, after the split", [S(20), D(10)], 2],
    ["third, after two splits", [S(20), S(10), D(5)], 1],
  ])("pays a finish on the %s dart", (_which, darts, points) => {
    expect(play(darts).state()).toMatchObject({
      points,
      lastPoints: points,
      checkouts: 1,
      attempts: 1,
      targetIndex: 1,
      remaining: 36,
    });
  });

  it("halves on either single of the target", () => {
    expect(play([dart(20, "INNER_SINGLE")]).state().remaining).toBe(20);
    expect(play([S(20)]).state().remaining).toBe(20);
  });

  it.each([
    ["a miss", MISS],
    ["the target's treble", dart(20, "TREBLE")],
    ["another number's single", S(5)],
    ["another double worth the single", D(10)],
    ["the bullseye", dart(25, "INNER_BULL")],
  ])("leaves the remaining unchanged on %s", (_what, thrown) => {
    expect(play([thrown]).state()).toMatchObject({
      remaining: 40,
      dartsInVisit: 1,
      attempts: 0,
    });
  });

  it("does not accept the listed double once the score was halved", () => {
    expect(play([S(20), D(20)]).state()).toMatchObject({
      remaining: 20,
      checkouts: 0,
    });
  });

  it("takes the listed double's value when three darts fail", () => {
    expect(play([MISS, S(20), MISS]).state()).toMatchObject({
      points: -40,
      lastPoints: -40,
      checkouts: 0,
      attempts: 1,
      targetIndex: 1,
      remaining: 36,
    });
  });

  it("fails the visit at once when halving leaves an odd score", () => {
    const engine = play([D(20), S(18), S(9)]);
    expect(engine.state()).toMatchObject({
      points: 3 - 36,
      attempts: 2,
      targetIndex: 2,
      dartsInVisit: 0,
    });
    engine.record(D(16));
    expect(engine.facts().turns.map((turn) => turn.darts.length)).toEqual([
      1, 2, 1,
    ]);
  });

  it("stores each dart's intent as the double in play", () => {
    const [turn] = play([S(20), MISS, S(10)]).facts().turns;
    expect(
      turn.darts.map((d) => [d.intendedTargetNumber, d.intendedZoneKey]),
    ).toEqual([
      [20, "DOUBLE"],
      [10, "DOUBLE"],
      [10, "DOUBLE"],
    ]);
  });

  it("completes after D2 with 30 points on a perfect run, and undo reopens it", () => {
    const engine = play(PERFECT);
    expect(engine.state()).toMatchObject({
      points: 30,
      checkouts: 10,
      finishes: 1,
      status: "COMPLETE",
    });
    expect(engine.isComplete()).toBe(true);
    expect(() => engine.record(MISS)).toThrow();
    engine.undo();
    expect(engine.isComplete()).toBe(false);
    expect(engine.state()).toMatchObject({ points: 27, remaining: 4 });
  });

  it("completes when D2 fails, a single 1 on D1 included", () => {
    expect(play([...PERFECT.slice(0, 9), S(2), S(1)]).state()).toMatchObject({
      points: 27 - 4,
      checkouts: 9,
      finishes: 1,
      status: "COMPLETE",
    });
  });

  it("leaves a visit open at expiry unjudged", () => {
    const engine = play([S(20)]);
    engine.expireTimer();
    expect(engine.state()).toMatchObject({
      points: 0,
      attempts: 0,
      finishes: 0,
      status: "COMPLETE",
    });
  });

  it("refolds the same state from its facts", () => {
    const engine = play([S(20), D(10), S(18), S(9), MISS]);
    expect(foldHalvingDoublesState(engine.facts(), CONFIG, false)).toEqual(
      engine.state(),
    );
  });

  it("is registered under HALVING_DOUBLES_V1", () => {
    expect(getDartExerciseEngineFactory("HALVING_DOUBLES_V1")).toBeDefined();
  });
});
