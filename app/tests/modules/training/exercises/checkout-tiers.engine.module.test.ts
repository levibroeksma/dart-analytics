import { describe, expect, it } from "vitest";
import {
  CHECKOUT_TIERS_OUTSHOTS,
  CheckoutTiersEngine,
  foldCheckoutTiersState,
} from "@modules/training/exercises/checkout-tiers.engine.module";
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
const BULLSEYE = dart(25, "INNER_BULL");
const OUTER_BULL = dart(25, "OUTER_BULL");
const MISS = dart(null, "MISS");

/** Three misses: an outshot worth nothing. */
const BLANK = [MISS, MISS, MISS];

function play(darts: readonly DartObservation[]): CheckoutTiersEngine {
  const engine = new CheckoutTiersEngine(CONFIG);
  darts.forEach((each) => engine.record(each));
  return engine;
}

/** The run up to `outshot`, every earlier one blanked. */
const upTo = (outshot: number) =>
  Array.from({ length: outshot - 101 }, () => BLANK).flat();

describe("CheckoutTiersEngine", () => {
  it("lists the thirty outshots from 101 up to 130", () => {
    expect(CHECKOUT_TIERS_OUTSHOTS).toHaveLength(30);
    expect(CHECKOUT_TIERS_OUTSHOTS[0]).toBe(101);
    expect(CHECKOUT_TIERS_OUTSHOTS.at(-1)).toBe(130);
  });

  it("starts on 101", () => {
    expect(play([]).state()).toEqual({
      targetIndex: 0,
      remaining: 101,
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
    ["5: checked out on a double", [T(20), S(1), D(20)], 5],
    ["5: checked out in two on the bullseye", [T(17), BULLSEYE], 5],
    ["3: the double missed outside", [T(20), S(1), MISS], 3],
    ["3: the single of the double", [T(20), S(1), S(20)], 3],
    ["3: the double overshot", [T(20), S(1), T(20)], 3],
    ["3: zero reached without a double", [T(17), T(10), S(20)], 3],
    ["3: a bullseye missed on dart two", [T(17), OUTER_BULL, MISS], 3],
    ["1: a double left by the last dart", [T(20), MISS, S(1)], 1],
    ["1: 50 left by the last dart", [S(17), S(17), S(17)], 1],
    ["0: an odd score left", [T(20), MISS, MISS], 0],
    ["0: nothing near a finish", BLANK, 0],
    ["0: overshot before a double was left", [T(20), T(20)], 0],
    ["0: 1 left before a double was left", [T(20), D(20)], 0],
  ])("pays %s", (_tier, darts, points) => {
    expect(play(darts).state()).toMatchObject({
      points,
      lastPoints: points,
      checkouts: points === 5 ? 1 : 0,
      attempts: 1,
      targetIndex: 1,
      remaining: 102,
      dartsInVisit: 0,
    });
  });

  it("shows the open visit's remaining without judging it", () => {
    expect(play([T(20)]).state()).toMatchObject({
      remaining: 41,
      dartsInVisit: 1,
      attempts: 0,
      lastPoints: null,
    });
  });

  it("ends an overshot visit at once, so the next dart opens the next outshot", () => {
    const turns = play([T(20), T(20), S(2)]).facts().turns;
    expect(turns.map((turn) => turn.darts.length)).toEqual([2, 1]);
  });

  it("scores each outshot from its own start", () => {
    expect(play([...upTo(110), T(20), BULLSEYE]).state()).toMatchObject({
      points: 5,
      checkouts: 1,
      attempts: 10,
      remaining: 111,
    });
  });

  it("stores no intent on any dart", () => {
    const [turn] = play([T(20), S(1), D(20)]).facts().turns;
    expect(
      turn.darts.map((d) => [d.intendedTargetNumber, d.intendedZoneKey]),
    ).toEqual(Array.from({ length: 3 }, () => [null, null]));
  });

  it("completes after 130 whatever it scored, and undo reopens it", () => {
    const engine = play([...upTo(130), T(20), T(20), D(5)]);
    expect(engine.state()).toMatchObject({
      points: 5,
      attempts: 30,
      finishes: 1,
      status: "COMPLETE",
    });
    expect(() => engine.record(MISS)).toThrow();
    engine.undo();
    expect(engine.isComplete()).toBe(false);
    expect(engine.state()).toMatchObject({ points: 0, remaining: 10 });
  });

  it("leaves a visit open at expiry unjudged", () => {
    const engine = play([T(20), S(1)]);
    engine.expireTimer();
    expect(engine.state()).toMatchObject({
      points: 0,
      attempts: 0,
      finishes: 0,
      status: "COMPLETE",
    });
  });

  it("refolds the same state from its facts", () => {
    const engine = play([T(20), S(1), D(20), T(20), S(2), MISS, S(5)]);
    expect(foldCheckoutTiersState(engine.facts(), CONFIG, false)).toEqual(
      engine.state(),
    );
  });

  it("is registered under CHECKOUT_TIERS_V1", () => {
    expect(getDartExerciseEngineFactory("CHECKOUT_TIERS_V1")).toBeDefined();
  });
});
