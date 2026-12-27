import { describe, expect, it } from "vitest";
import {
  BowlsDartsEngine,
  bowlsDartsEngineFactory,
  bowlsThrowerOf,
  endLead,
  foldBowlsDartsState,
  scoreEnd,
  segmentOf,
} from "@modules/game/bowls-darts.engine.module";
import { getEngineFactory } from "@modules/game/engine.registry";
import type { BowlsDartsEngineConfig, BowlsDartsV2Snapshot } from "@lib/types";
import type { DartObservation, DartZoneKey } from "@modules/types";

const seat = (n: number) => ({
  participantRef: `p${n}`,
  displayName: `P${n}`,
  sideKey: "AB"[n - 1],
  participantTypeKey: n === 1 ? ("PLAYER" as const) : ("GUEST" as const),
});
const SEATS = [seat(1), seat(2)];
const config = (target = 21) => ({ target, seats: SEATS });
const scored = (scoring: BowlsDartsV2Snapshot["scoring"], target = 21) => ({
  target,
  scoring,
  seats: SEATS,
});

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
function play(
  numbers: (number | null)[],
  target = 21,
  rules: BowlsDartsEngineConfig = config(target),
) {
  const engine = new BowlsDartsEngine(rules);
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
      scoreEnd(
        14,
        [
          [14, 15, 18],
          [11, 17, 20],
        ],
        config(),
      ),
    ).toEqual([2, 0]);
  });

  it("disregards tied closest darts in pairs (the ruleset's tie example)", () => {
    expect(
      scoreEnd(
        14,
        [
          [14, 12, 20],
          [14, 16, 3],
        ],
        config(),
      ),
    ).toEqual([1, 0]);
  });

  it("scores every remaining live dart when the other seat has none left", () => {
    expect(
      scoreEnd(
        10,
        [
          [null, null, null],
          [9, 13, null],
        ],
        config(),
      ),
    ).toEqual([0, 2]);
    expect(
      scoreEnd(
        10,
        [
          [10, 12, null],
          [10, null, null],
        ],
        config(),
      ),
    ).toEqual([1, 0]);
  });

  it("is scoreless when nothing is left to separate the seats", () => {
    expect(
      scoreEnd(
        10,
        [
          [null, null, null],
          [null, null, null],
        ],
        config(),
      ),
    ).toEqual([0, 0]);
    expect(
      scoreEnd(
        10,
        [
          [9, null, null],
          [11, null, null],
        ],
        config(),
      ),
    ).toEqual([0, 0]);
  });

  it("scores only darts on the jack under Exact, for both seats", () => {
    const hits = [
      [14, 11, 14],
      [14, null, 9],
    ];
    expect(scoreEnd(14, hits, scored("EXACT"))).toEqual([2, 1]);
  });

  it("scores 3 on the jack and 1 on either neighbour on the board under 3 and 1", () => {
    const hits = [
      [14, 11, 9],
      [12, null, 15],
    ];
    expect(scoreEnd(14, hits, scored("THREE_AND_ONE"))).toEqual([5, 0]);
    const wrapped = [
      [5, 1, 20],
      [null, 18, 12],
    ];
    expect(scoreEnd(20, wrapped, scored("THREE_AND_ONE"))).toEqual([5, 0]);
  });
});

describe("endLead", () => {
  it("names the seat ahead and by how much, or nobody when level", () => {
    expect(endLead([5, 2])).toEqual({ seat: 0, points: 3 });
    expect(endLead([1, 2])).toEqual({ seat: 1, points: 1 });
    expect(endLead([2, 2])).toBeNull();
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

describe("BowlsDartsEngine under BOWLS_DARTS_V2", () => {
  it("credits both seats in one end", () => {
    const state = play([14, 14, 1, 2, 14, 14, 3], 21, scored("EXACT")).state();
    expect(state.seats.map((each) => each.score)).toEqual([2, 1]);
    expect(state.seats.map((each) => each.endsWon)).toEqual([1, 0]);
    expect(state.scorelessEnds).toBe(0);
  });

  it("plays another end when both seats reach the target level", () => {
    const level = [14, 14, 1, 2, 14, 1, 2];
    const engine = play(level, 1, scored("EXACT", 1));
    expect(engine.state()).toMatchObject({ status: "IN_PROGRESS", end: 2 });
    for (const each of [9, 9, 1, 2, 9, 9, 1]) engine.record(dart(each));
    expect(engine.state()).toMatchObject({
      status: "COMPLETE",
      winningSideKey: "B",
    });
  });

  it("registers the settings version", () => {
    expect(getEngineFactory("BOWLS_DARTS_V2")?.rulesetVersionKey).toBe(
      "BOWLS_DARTS_V2",
    );
  });
});
