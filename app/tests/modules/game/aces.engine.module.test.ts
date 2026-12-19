import { describe, expect, it } from "vitest";
import {
  AcesEngine,
  acesEngineFactory,
  acesValue,
  isAcesAce,
} from "@modules/game/aces.engine.module";
import type { DartObservation, DartZoneKey } from "@modules/types";

const seat = (n: number) => ({
  participantRef: `p${n}`,
  displayName: `P${n}`,
  sideKey: "AB"[n - 1],
  participantTypeKey: n === 1 ? ("PLAYER" as const) : ("GUEST" as const),
});
const config = (sets: 1 | 3 | 5 = 1) => ({ sets, seats: [seat(1), seat(2)] });

const dart = (number: number | null, zone: DartZoneKey): DartObservation => ({
  hitTargetNumber: number,
  hitZoneKey: zone,
  locationX: null,
  locationY: null,
});
const miss = dart(null, "MISS");
const bull = dart(25, "OUTER_BULL");

function record(engine: AcesEngine, darts: DartObservation[]): void {
  for (const each of darts) engine.record(each);
}

/** Seat 0 takes the point: an Ace when it serves, else seat 1 misses the half twice. */
function pointToFirst(engine: AcesEngine): void {
  record(engine, engine.state().server === 0 ? [bull] : [miss, miss]);
}

describe("Aces darts", () => {
  it("counts every dart at board value and any bull as 2", () => {
    expect(acesValue(dart(20, "TREBLE"))).toBe(60);
    expect(acesValue(dart(3, "DOUBLE"))).toBe(6);
    expect(acesValue(bull)).toBe(2);
    expect(acesValue(dart(25, "INNER_BULL"))).toBe(2);
    expect(acesValue(miss)).toBe(0);
  });

  it("calls any double or either bull an Ace, never a treble or single", () => {
    expect(isAcesAce(dart(20, "DOUBLE"))).toBe(true);
    expect(isAcesAce(bull)).toBe(true);
    expect(isAcesAce(dart(25, "INNER_BULL"))).toBe(true);
    expect(isAcesAce(dart(20, "TREBLE"))).toBe(false);
    expect(isAcesAce(dart(5, "SINGLE"))).toBe(false);
  });
});

describe("Aces points", () => {
  it("wins the point on the server's first-dart bull, closing the one-dart visit", () => {
    const engine = new AcesEngine(config());
    record(engine, [bull]);
    const state = engine.state();
    expect(state.seats.map((each) => [each.points, each.aces])).toEqual([
      [1, 1],
      [0, 0],
    ]);
    expect(state).toMatchObject({
      phase: "SERVE",
      visitDarts: 0,
      half: "RIGHT",
    });
    expect(engine.facts().turns.at(-1)?.completedAt).not.toBeNull();
  });

  it("gives the point to the receiver when the server's first two darts miss the half", () => {
    const engine = new AcesEngine(config());
    record(engine, [dart(20, "TREBLE"), dart(1, "SINGLE")]);
    const state = engine.state();
    expect(state.seats.map((each) => each.points)).toEqual([0, 1]);
    expect(state.seats[1].returnPointsWon).toBe(1);
    expect(state).toMatchObject({ phase: "SERVE", visitDarts: 0 });
  });

  it("totals every server dart once the half is reached, and the receiver throws anywhere", () => {
    const engine = new AcesEngine(config());
    record(engine, [dart(5, "SINGLE"), dart(20, "TREBLE"), bull]);
    expect(engine.state()).toMatchObject({ phase: "RETURN", serverTotal: 67 });
    record(engine, [dart(20, "DOUBLE"), dart(20, "TREBLE"), miss]);
    const state = engine.state();
    expect(state.seats.map((each) => [each.points, each.aces])).toEqual([
      [0, 0],
      [1, 0],
    ]);
  });

  it("lets a server who reached the half on the second dart throw the third", () => {
    const engine = new AcesEngine(config());
    record(engine, [dart(20, "SINGLE"), dart(14, "SINGLE")]);
    expect(engine.state()).toMatchObject({ phase: "SERVE", visitDarts: 2 });
    record(engine, [miss]);
    expect(engine.state()).toMatchObject({ phase: "RETURN", serverTotal: 34 });
  });

  it("throws a tied point again from the serve, on the same half", () => {
    const engine = new AcesEngine(config());
    record(engine, [dart(5, "SINGLE"), miss, miss]);
    record(engine, [dart(5, "SINGLE"), miss, miss]);
    const state = engine.state();
    expect(state.seats.map((each) => each.points)).toEqual([0, 0]);
    expect(state).toMatchObject({
      phase: "SERVE",
      serverTotal: null,
      half: "LEFT",
      server: 0,
    });
    record(engine, [bull]);
    expect(engine.state().seats[0].points).toBe(1);
  });

  it("is lost by a server whose receiver beats it, and won when the return falls short", () => {
    const engine = new AcesEngine(config());
    record(engine, [
      dart(5, "SINGLE"),
      miss,
      miss,
      dart(4, "SINGLE"),
      miss,
      miss,
    ]);
    expect(engine.state().seats.map((each) => each.points)).toEqual([1, 0]);
  });
});

describe("Aces match", () => {
  it("plays the tennis match: four games take the set, and the set the one-set match", () => {
    const engine = new AcesEngine(config());
    for (let index = 0; index < 15; index += 1) pointToFirst(engine);
    expect(engine.state().seats.map((each) => each.games)).toEqual([3, 0]);
    expect(
      engine.wouldComplete(engine.state().server === 0 ? bull : miss),
    ).toBe(engine.state().server === 0);
    pointToFirst(engine);
    const state = engine.state();
    expect(state.status).toBe("COMPLETE");
    expect(state.winningSideKey).toBe("A");
    expect(state.seats.map((each) => each.setGames)).toEqual([[4], [0]]);
  });

  it("rehydrates from its facts", () => {
    const engine = new AcesEngine(config(3));
    record(engine, [
      bull,
      dart(20, "TREBLE"),
      dart(1, "SINGLE"),
      dart(5, "SINGLE"),
    ]);
    const again = acesEngineFactory.create(config(3), engine.facts());
    expect(again.state()).toEqual(engine.state());
  });
});
