import { describe, expect, it } from "vitest";
import {
  LAWN_DARTS_RINGER_POINTS,
  LawnDartsEngine,
  foldLawnDartsState,
  isRinger,
  lawnDartsEngineFactory,
  settleRound,
} from "@modules/game/lawn-darts.engine.module";
import type { LawnDartsEngineConfig } from "@lib/types";
import type { DartObservation, DartZoneKey } from "@modules/types";

const seat = (n: number) => ({
  participantRef: `p${n}`,
  displayName: `P${n}`,
  sideKey: "AB"[n - 1],
  participantTypeKey: n === 1 ? ("PLAYER" as const) : ("GUEST" as const),
});
const CONFIG = { seats: [seat(1), seat(2)] };

const dart = (number: number | null, zone: DartZoneKey): DartObservation => ({
  hitTargetNumber: number,
  hitZoneKey: zone,
  locationX: null,
  locationY: null,
});
const ringer = dart(25, "INNER_BULL");
const outer = dart(25, "OUTER_BULL");
const miss = dart(null, "MISS");

/** Plays rounds given as [seat 1 ringers, seat 2 ringers], each seat two darts. */
function play(
  rounds: [number, number][],
  config: LawnDartsEngineConfig = CONFIG,
) {
  const engine = new LawnDartsEngine(config);
  for (const [first, second] of rounds)
    for (const count of [first, second])
      for (let index = 0; index < 2; index += 1)
        engine.record(index < count ? ringer : outer);
  return engine;
}

describe("isRinger", () => {
  it("counts only the inner bull", () => {
    expect(isRinger(ringer)).toBe(true);
    expect(isRinger(outer)).toBe(false);
    expect(isRinger(dart(20, "TREBLE"))).toBe(false);
    expect(isRinger(miss)).toBe(false);
  });
});

describe("settleRound", () => {
  it("gives the seat with more ringers the difference times 3", () => {
    expect(settleRound([2, 1], [0, 0], 21)).toEqual({
      seat: 0,
      gain: LAWN_DARTS_RINGER_POINTS,
      bust: false,
    });
    expect(settleRound([0, 2], [0, 0], 21)).toEqual({
      seat: 1,
      gain: 6,
      bust: false,
    });
  });

  it("cancels equal ringers", () => {
    expect(settleRound([1, 1], [0, 0], 21)).toBeNull();
    expect(settleRound([0, 0], [0, 0], 21)).toBeNull();
  });

  it("busts a gain that passes 21, but not one that lands on it", () => {
    expect(settleRound([2, 0], [18, 0], 21)?.bust).toBe(true);
    expect(settleRound([1, 0], [18, 0], 21)?.bust).toBe(false);
  });
});

describe("LawnDartsEngine", () => {
  it("has seat 1 throw two darts, then seat 2, then seat 1 again next round", () => {
    const engine = new LawnDartsEngine(CONFIG);
    engine.record(ringer);
    expect(engine.state()).toMatchObject({ thrower: 0, visitDarts: 1 });
    engine.record(miss);
    expect(engine.state()).toMatchObject({ thrower: 1, visitDarts: 0 });
    engine.record(outer);
    engine.record(miss);
    expect(engine.state()).toMatchObject({ round: 2, thrower: 0 });
    expect(engine.state().seats[0]).toMatchObject({
      score: 3,
      ringers: 1,
      roundRingers: 0,
      darts: 2,
    });
  });

  it("shows a round's ringers until seat 2 settles it", () => {
    const engine = play([]);
    engine.record(ringer);
    engine.record(ringer);
    expect(engine.state().seats[0]).toMatchObject({
      score: 0,
      roundRingers: 2,
    });
  });

  it("voids a gain past 21 as a bust and plays on", () => {
    const engine = play([
      [2, 0],
      [2, 0],
      [2, 0],
      [2, 0],
    ]);
    expect(engine.state().seats[0]).toMatchObject({ score: 18, busts: 1 });
    expect(engine.state().status).toBe("IN_PROGRESS");
  });

  it("ends the game on the dart that settles a round with a seat on exactly 21", () => {
    const engine = play([
      [2, 0],
      [2, 0],
      [2, 0],
      [1, 0],
    ]);
    expect(engine.state()).toMatchObject({
      status: "COMPLETE",
      winningSideKey: "A",
    });
    expect(engine.state().seats[0]).toMatchObject({
      score: 21,
      won: true,
    });
  });

  it("aims every dart at the inner bull", () => {
    const engine = play([[1, 0]]);
    expect(engine.facts().turns[0].darts[0]).toMatchObject({
      intendedZoneKey: "INNER_BULL",
    });
  });

  it("refolds the stored facts to the same state and refuses darts once over", () => {
    const engine = play([
      [2, 0],
      [0, 2],
      [2, 0],
      [2, 0],
      [1, 0],
    ]);
    expect(foldLawnDartsState(engine.facts(), CONFIG)).toEqual(engine.state());
    expect(engine.state().status).toBe("COMPLETE");
    expect(() => engine.record(miss)).toThrow();
  });

  it("registers its factory for LAWN_DARTS_V1", () => {
    expect(lawnDartsEngineFactory.rulesetVersionKey).toBe("LAWN_DARTS_V1");
  });
});

describe("LAWN_DARTS_V2", () => {
  it("wins on exactly the chosen total and busts past it", () => {
    const nine = { ...CONFIG, playTo: 9 as const };
    const past = play(
      [
        [2, 0],
        [2, 0],
      ],
      nine,
    );
    expect(past.state().seats[0]).toMatchObject({ score: 6, busts: 1 });
    const won = play(
      [
        [2, 0],
        [1, 0],
      ],
      nine,
    );
    expect(won.state()).toMatchObject({
      status: "COMPLETE",
      winningSideKey: "A",
    });
  });
});
