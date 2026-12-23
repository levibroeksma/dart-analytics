import { describe, expect, it } from "vitest";
import {
  CHECKOUT_PYRAMID_LEVELS,
  CheckoutPyramidEngine,
  foldCheckoutPyramidState,
} from "@modules/training/exercises/checkout-pyramid.engine.module";
import { getDartExerciseEngineFactory } from "@modules/training/exercises/dart-engine.registry";
import type { DartObservation } from "@modules/types";

const CONFIG = {};

function dart(
  hitTargetNumber: number | null,
  hitZoneKey: DartObservation["hitZoneKey"],
): DartObservation {
  return { hitTargetNumber, hitZoneKey, locationX: null, locationY: null };
}

const T20 = dart(20, "TREBLE");
const D20 = dart(20, "DOUBLE");
const S20 = dart(20, "INNER_SINGLE");
const BULLSEYE = dart(25, "INNER_BULL");
const MISS = dart(null, "MISS");

/** One checkout per level, 60 to 170. */
const CLIMB: readonly DartObservation[][] = [
  [S20, D20],
  [dart(10, "TREBLE"), D20],
  [D20, D20],
  [BULLSEYE, D20],
  [T20, D20],
  [T20, BULLSEYE],
  [T20, S20, D20],
  [T20, dart(10, "TREBLE"), D20],
  [T20, D20, D20],
  [T20, BULLSEYE, D20],
  [T20, T20, D20],
  [T20, T20, BULLSEYE],
];

function play(darts: readonly DartObservation[]): CheckoutPyramidEngine {
  const engine = new CheckoutPyramidEngine(CONFIG);
  darts.forEach((each) => engine.record(each));
  return engine;
}

describe("CheckoutPyramidEngine (Finishing Pyramid)", () => {
  it("climbs from 60 to 170 in steps of 10", () => {
    expect(CHECKOUT_PYRAMID_LEVELS).toHaveLength(12);
    expect(CHECKOUT_PYRAMID_LEVELS[0]).toBe(60);
    expect(CHECKOUT_PYRAMID_LEVELS.at(-1)).toBe(170);
  });

  it("starts on 60 with nothing cleared", () => {
    expect(play([]).state()).toEqual({
      level: 60,
      remaining: 60,
      highestLevel: 0,
      checkouts: 0,
      attempts: 0,
      finishes: 0,
      dartsInVisit: 0,
      dartsThrown: 0,
      status: "IN_PROGRESS",
    });
  });

  it("moves up ten on a checkout and closes the visit there", () => {
    const engine = play([S20, D20]);
    expect(engine.state()).toMatchObject({
      level: 70,
      remaining: 70,
      highestLevel: 60,
      attempts: 1,
    });
    expect(engine.facts().turns[0].completedAt).not.toBeNull();
  });

  it("checks out on the bullseye as a double", () => {
    expect(play([dart(10, "INNER_SINGLE"), BULLSEYE]).state().level).toBe(70);
  });

  it.each([
    ["three darts short", [MISS, S20, MISS], 3],
    ["zero without a double", [T20], 1],
    ["exactly 1 left", [dart(19, "TREBLE"), dart(2, "INNER_SINGLE")], 2],
    ["below zero", [D20, D20], 2],
    ["a remainder the darts left cannot finish", [MISS, MISS], 2],
  ])("keeps the level after %s", (_why, darts, dartsThrown) => {
    expect(play(darts).state()).toMatchObject({
      level: 60,
      remaining: 60,
      highestLevel: 0,
      checkouts: 0,
      attempts: 1,
      dartsInVisit: 0,
      dartsThrown,
    });
  });

  it("has no limit on attempts at one level", () => {
    const misses = Array.from({ length: 10 }, () => T20);
    expect(play([...misses, S20, D20]).state()).toMatchObject({
      attempts: 11,
      level: 70,
    });
  });

  it("completes the run on the 170 checkout and takes no more darts", () => {
    const engine = play(CLIMB.flat());
    expect(engine.state()).toMatchObject({
      level: 170,
      remaining: 0,
      highestLevel: 170,
      checkouts: 12,
      attempts: 12,
      finishes: 1,
      status: "COMPLETE",
    });
    expect(engine.isComplete()).toBe(true);
    expect(() => engine.record(MISS)).toThrow();
  });

  it("undo takes back the summit checkout", () => {
    const engine = play(CLIMB.flat());
    engine.undo();
    expect(engine.state()).toMatchObject({
      level: 170,
      remaining: 50,
      highestLevel: 160,
      finishes: 0,
    });
    expect(engine.isComplete()).toBe(false);
  });

  it("completes unfinished when the timer expires, the open attempt unjudged", () => {
    const engine = play([S20]);
    engine.expireTimer();
    expect(engine.state()).toMatchObject({
      attempts: 0,
      dartsThrown: 1,
      finishes: 0,
      status: "COMPLETE",
    });
  });

  it("records no intent on any dart", () => {
    const darts = play([S20, D20]).facts().turns[0].darts;
    darts.forEach((thrown) =>
      expect(thrown).toMatchObject({
        intendedTargetNumber: null,
        intendedZoneKey: null,
      }),
    );
  });

  it("refolds the same state from its facts", () => {
    const engine = play([S20, D20, T20, S20]);
    expect(foldCheckoutPyramidState(engine.facts(), CONFIG, false)).toEqual(
      engine.state(),
    );
  });

  it("is registered under CHECKOUT_PYRAMID_V1", () => {
    expect(getDartExerciseEngineFactory("CHECKOUT_PYRAMID_V1")).toBeDefined();
  });
});
