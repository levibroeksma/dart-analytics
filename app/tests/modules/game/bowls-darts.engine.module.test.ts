import { describe, expect, it } from "vitest";
import {
  BowlsDartsEngine,
  bowlsDartsEngineFactory,
  bowlsThrowerOf,
  foldBowlsDartsState,
  scoreEnd,
  segmentOf,
} from "@modules/game/bowls-darts.engine.module";
import type { DartObservation, DartZoneKey } from "@modules/types";

const seat = (n: number) => ({
  participantRef: `p${n}`,
  displayName: `P${n}`,
  sideKey: "AB"[n - 1],
  participantTypeKey: n === 1 ? ("PLAYER" as const) : ("GUEST" as const),
});
const config = (target = 21) => ({ target, seats: [seat(1), seat(2)] });

const dart = (
  number: number | null,
  zone: DartZoneKey = "INNER_SINGLE",
): DartObservation => ({
  hitTargetNumber: number,
  hitZoneKey: zone,
  locationX: null,
  locationY: null,
});
const miss = dart(null, "MISS");
const bull = dart(25, "OUTER_BULL");

/** Plays numbers as single darts; `null` is a miss. */
function play(numbers: (number | null)[], target = 21) {
  const engine = new BowlsDartsEngine(config(target));
  for (const each of numbers) engine.record(each === null ? miss : dart(each));
  return engine;
}

describe("segmentOf", () => {
  it("reads a dart's number whatever the ring; a bull or a miss has none", () => {
    expect(segmentOf(dart(14, "TREBLE"))).toBe(14);
    expect(segmentOf(dart(14, "DOUBLE"))).toBe(14);
    expect(segmentOf(dart(14, "OUTER_SINGLE"))).toBe(14);
    expect(segmentOf(bull)).toBeNull();
    expect(segmentOf(dart(25, "INNER_BULL"))).toBeNull();
    expect(segmentOf(miss)).toBeNull();
  });
});

describe("scoreEnd", () => {
  it("scores each dart closer than the other seat's best (the ruleset's worked example)", () => {
    expect(
      scoreEnd(14, [
        [14, 15, 18],
        [11, 17, 20],
      ]),
    ).toEqual({ seat: 0, points: 2 });
  });

  it("disregards tied closest darts in pairs (the ruleset's tie example)", () => {
    expect(
      scoreEnd(14, [
        [14, 12, 20],
        [14, 16, 3],
      ]),
    ).toEqual({ seat: 0, points: 1 });
  });

  it("scores every remaining live dart when the other seat has none left", () => {
    expect(
      scoreEnd(10, [
        [null, null, null],
        [9, 13, null],
      ]),
    ).toEqual({ seat: 1, points: 2 });
    expect(
      scoreEnd(10, [
        [10, 12, null],
        [10, null, null],
      ]),
    ).toEqual({ seat: 0, points: 1 });
  });

  it("is scoreless when nothing is left to separate the seats", () => {
    expect(
      scoreEnd(10, [
        [null, null, null],
        [null, null, null],
      ]),
    ).toBeNull();
    expect(
      scoreEnd(10, [
        [9, null, null],
        [11, null, null],
      ]),
    ).toBeNull();
  });
});

describe("BowlsDartsEngine", () => {
  it("sets the jack from the first dart's number, re-throwing a bull or a miss", () => {
    const engine = new BowlsDartsEngine(config());
    engine.record(bull);
    engine.record(miss);
    expect(engine.state()).toMatchObject({ phase: "JACK", jack: null });
    engine.record(dart(14, "TREBLE"));
    const state = engine.state();
    expect(state).toMatchObject({ phase: "FIRST", jack: 14 });
    expect(state.activeParticipantRef).toBe("p2");
    expect(engine.facts().turns.map((turn) => turn.darts.length)).toEqual([
      1, 1, 1,
    ]);
  });

  it("has the other seat throw first, then the jack thrower, and scores the end", () => {
    const engine = play([14, 11, 17, 20]);
    expect(bowlsThrowerOf(engine.state())).toBe(0);
    engine.record(dart(14));
    engine.record(dart(15));
    engine.record(dart(18));
    const state = engine.state();
    expect(state.seats.map((each) => each.score)).toEqual([2, 0]);
    expect(state.seats[0]).toMatchObject({ endsWon: 1, bestEnd: 2 });
    expect(state).toMatchObject({
      end: 2,
      jackSeat: 1,
      phase: "JACK",
      activeParticipantRef: "p2",
    });
    expect(engine.facts().turns.map((turn) => turn.darts.length)).toEqual([
      1, 3, 3,
    ]);
  });

  it("passes the jack after a scoreless end too", () => {
    const state = play([10, null, null, null, null, null, null]).state();
    expect(state).toMatchObject({ end: 2, jackSeat: 1, scorelessEnds: 1 });
    expect(state.seats.map((each) => each.score)).toEqual([0, 0]);
  });

  it("ends the game on the dart that closes the end reaching the target, overshoot allowed", () => {
    const engine = play([14, 1, 2, 3, 14, 14], 2);
    expect(engine.wouldComplete(dart(14))).toBe(true);
    engine.record(dart(14));
    expect(engine.state()).toMatchObject({
      status: "COMPLETE",
      winningSideKey: "A",
    });
    expect(engine.state().seats[0]).toMatchObject({ score: 3, won: true });
  });

  it("refolds the stored facts to the same state and refuses darts once over", () => {
    const engine = play([14, 1, 2, 3, 14, 14, 14], 2);
    expect(foldBowlsDartsState(engine.facts(), config(2))).toEqual(
      engine.state(),
    );
    expect(() => engine.record(miss)).toThrow();
  });

  it("registers its factory for BOWLS_DARTS_V1", () => {
    expect(bowlsDartsEngineFactory.rulesetVersionKey).toBe("BOWLS_DARTS_V1");
  });
});
