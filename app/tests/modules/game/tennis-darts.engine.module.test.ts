import { describe, expect, it } from "vitest";
import {
  TennisDartsEngine,
  halfValue,
  isAce,
  tennisDartsEngineFactory,
} from "@modules/game/tennis-darts.engine.module";
import { TENNIS_HALVES, throwerOf } from "@modules/game/tennis-match.module";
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
const ace = dart(20, "DOUBLE");

/** Gives the point to seat `at` (0 or 1): an Ace when it serves, else three server misses and a return that scores in either half. */
function point(engine: TennisDartsEngine, at: number): void {
  if (engine.state().server === at) {
    engine.record(ace);
    return;
  }
  for (const each of [miss, miss, miss, dart(5, "SINGLE"), dart(1, "SINGLE")])
    engine.record(each);
  engine.record(miss);
}

function points(engine: TennisDartsEngine, seats: number[]): void {
  for (const at of seats) point(engine, at);
}

function game(engine: TennisDartsEngine, at: number): void {
  points(engine, [at, at, at, at]);
}

describe("Tennis Darts darts", () => {
  it("scores only darts in the current half, at board value", () => {
    expect(halfValue(dart(14, "SINGLE"), "LEFT")).toBe(14);
    expect(halfValue(dart(11, "TREBLE"), "LEFT")).toBe(33);
    expect(halfValue(dart(20, "SINGLE"), "LEFT")).toBe(0);
    expect(halfValue(dart(3, "TREBLE"), "RIGHT")).toBe(0);
    expect(halfValue(dart(1, "DOUBLE"), "LEFT")).toBe(0);
    expect(halfValue(dart(1, "DOUBLE"), "RIGHT")).toBe(2);
    expect(halfValue(dart(25, "INNER_BULL"), "LEFT")).toBe(0);
    expect(halfValue(miss, "RIGHT")).toBe(0);
  });

  it("names the halves of nine numbers each, without 20, 3 or the bull", () => {
    const all = [...TENNIS_HALVES.LEFT, ...TENNIS_HALVES.RIGHT];
    expect(new Set(all).size).toBe(18);
    expect(all).not.toContain(20);
    expect(all).not.toContain(3);
  });

  it("calls any number's double an Ace, never the bulls or a treble", () => {
    expect(isAce(dart(20, "DOUBLE"))).toBe(true);
    expect(isAce(dart(3, "DOUBLE"))).toBe(true);
    expect(isAce(dart(25, "INNER_BULL"))).toBe(false);
    expect(isAce(dart(20, "TREBLE"))).toBe(false);
    expect(isAce(miss)).toBe(false);
  });
});

describe("TennisDartsEngine", () => {
  it("walks the shared dart walk: a closed point's turn is closed, and the next dart opens a new one", () => {
    const engine = new TennisDartsEngine(config());
    expect(engine.state().activeParticipantRef).toBe("p1");
    engine.record(miss);
    expect(engine.state().visitDarts).toBe(1);
    expect(engine.facts().turns[0].completedAt).toBeNull();
  });

  it("wins the point at once on the server's first-dart double, closing the one-dart visit", () => {
    const engine = new TennisDartsEngine(config());
    engine.record(ace);
    const state = engine.state();
    expect(state.seats[0].points).toBe(1);
    expect(state.seats[0].aces).toBe(1);
    expect(state.seats[0].servePointsWon).toBe(1);
    expect(state.half).toBe("RIGHT");
    expect(state.visitHalf).toBe("LEFT");
    expect(state.activeParticipantRef).toBe("p1");
    expect(engine.facts().turns[0].completedAt).not.toBeNull();
    engine.record(miss);
    expect(engine.facts().turns).toHaveLength(2);
  });

  it("gives the point to a receiver who beats the server's half total, and a tie to the server", () => {
    const engine = new TennisDartsEngine(config());
    for (const each of [
      dart(14, "SINGLE"),
      dart(11, "TREBLE"),
      dart(20, "SINGLE"),
    ])
      engine.record(each);
    let state = engine.state();
    expect(state.serverTotal).toBe(47);
    expect(state.phase).toBe("RETURN");
    expect(throwerOf(state)).toBe(1);
    expect(state.activeParticipantRef).toBe("p2");
    for (const each of [dart(16, "TREBLE"), miss, miss]) engine.record(each);
    state = engine.state();
    expect(state.seats[1].points).toBe(1);
    expect(state.seats[1].returnPointsWon).toBe(1);
    expect(state.seats[1].visitTotal).toBe(48);
    for (const each of [dart(1, "TREBLE"), miss, miss]) engine.record(each);
    for (const each of [
      dart(1, "SINGLE"),
      dart(1, "DOUBLE"),
      dart(20, "TREBLE"),
    ])
      engine.record(each);
    state = engine.state();
    expect(state.seats[0].points).toBe(1);
    expect(state.half).toBe("LEFT");
  });

  it("does not let the receiver's first-dart double be an Ace", () => {
    const engine = new TennisDartsEngine(config());
    for (const each of [miss, miss, miss, ace]) engine.record(each);
    const state = engine.state();
    expect(state.seats[1].aces).toBe(0);
    expect(state.seats[1].points).toBe(0);
    expect(state.visitDarts).toBe(1);
  });

  it("takes a game at four points and passes the serve", () => {
    const engine = new TennisDartsEngine(config());
    game(engine, 0);
    const state = engine.state();
    expect(state.seats[0].games).toBe(1);
    expect(state.seats[0].points).toBe(0);
    expect(state.server).toBe(1);
    expect(state.activeParticipantRef).toBe("p2");
    expect(state.half).toBe("LEFT");
  });

  it("plays deuce and advantage until a seat leads by two", () => {
    const engine = new TennisDartsEngine(config());
    points(engine, [0, 0, 0, 1, 1, 1, 0, 1, 0]);
    expect(engine.state().seats[0].games).toBe(0);
    expect(engine.state().seats.map((each) => each.points)).toEqual([5, 4]);
    point(engine, 0);
    expect(engine.state().seats[0].games).toBe(1);
  });

  it("plays a tiebreak at 3–3: single alternating serves, first to 7 by two, the set 4–3", () => {
    const engine = new TennisDartsEngine(config());
    for (const at of [0, 1, 0, 1, 0, 1]) game(engine, at);
    let state = engine.state();
    expect(state.tiebreak).toBe(true);
    expect(state.server).toBe(0);
    point(engine, 0);
    expect(engine.state().server).toBe(1);
    point(engine, 1);
    expect(engine.state().server).toBe(0);
    points(engine, [0, 1, 0, 1, 0, 1, 0, 1, 0, 1]);
    state = engine.state();
    expect(state.seats.map((each) => each.points)).toEqual([6, 6]);
    expect(state.status).toBe("IN_PROGRESS");
    points(engine, [0, 0]);
    state = engine.state();
    expect(state.status).toBe("COMPLETE");
    expect(state.winningSideKey).toBe("A");
    expect(state.seats.map((each) => each.won)).toEqual([true, false]);
    expect(state.seats.map((each) => each.setGames)).toEqual([[4], [3]]);
    expect(() => engine.record(miss)).toThrow();
  });

  it("takes a set at four games and plays on to the majority of sets", () => {
    const engine = new TennisDartsEngine(config(3));
    for (let index = 0; index < 4; index += 1) game(engine, 1);
    let state = engine.state();
    expect(state.seats[1].sets).toBe(1);
    expect(state.setNumber).toBe(2);
    expect(state.server).toBe(0);
    expect(state.status).toBe("IN_PROGRESS");
    for (let index = 0; index < 4; index += 1) game(engine, 1);
    state = engine.state();
    expect(state.status).toBe("COMPLETE");
    expect(state.winningSideKey).toBe("B");
    expect(state.seats[1].gamesWon).toBe(8);
  });

  it("serves the next set from the seat that did not serve the tiebreak's first point", () => {
    const engine = new TennisDartsEngine(config(3));
    for (const at of [0, 1, 0, 1, 0, 1]) game(engine, at);
    points(engine, [1, 1, 1, 1, 1, 1, 1]);
    const state = engine.state();
    expect(state.seats[1].sets).toBe(1);
    expect(state.server).toBe(1);
    expect(state.tiebreak).toBe(false);
  });

  it("undoes darts and judges the match-winning dart", () => {
    const engine = new TennisDartsEngine(config());
    for (let index = 0; index < 3; index += 1) game(engine, 0);
    points(engine, [0, 0, 0]);
    expect(engine.state().server).toBe(1);
    for (const each of [miss, miss, miss, dart(5, "SINGLE")])
      engine.record(each);
    expect(engine.wouldComplete(miss)).toBe(false);
    engine.record(dart(1, "SINGLE"));
    expect(engine.wouldComplete(miss)).toBe(true);
    expect(engine.state().status).toBe("IN_PROGRESS");
    expect(engine.state().visitDarts).toBe(2);
    expect(engine.undo()).toBe(true);
    expect(engine.state().visitDarts).toBe(1);
  });

  it("rehydrates from its facts", () => {
    const engine = new TennisDartsEngine(config());
    points(engine, [0, 1, 1]);
    const again = tennisDartsEngineFactory.create(config(), engine.facts());
    expect(again.state()).toEqual(engine.state());
  });
});

describe("TENNIS_DARTS_V2 without Aces", () => {
  it("plays on after the server's first-dart double", () => {
    const engine = new TennisDartsEngine({ ...config(), aces: false });
    engine.record(ace);
    expect(engine.state()).toMatchObject({ visitDarts: 1 });
    expect(engine.state().seats[0]).toMatchObject({ points: 0, aces: 0 });
    engine.record(miss);
    engine.record(miss);
    expect(engine.state().activeParticipantRef).toBe("p2");
  });

  it("still wins the point at once with Aces on", () => {
    const engine = new TennisDartsEngine({ ...config(), aces: true });
    engine.record(ace);
    expect(engine.state().seats[0]).toMatchObject({ points: 1, aces: 1 });
  });
});
