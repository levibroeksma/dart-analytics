import { describe, expect, it } from "vitest";
import {
  NEIGHBOURS_TARGETS,
  NeighboursEngine,
  foldNeighboursState,
  needsPick,
  neighboursEngineFactory,
  neighboursMarkingDarts,
  neighboursOf,
  openNumbers,
  pickChoice,
  targetsMarked,
} from "@modules/game/neighbours.engine.module";
import type { NeighboursV2Snapshot } from "@lib/types";
import { getEngineFactory } from "@modules/game/engine.registry";
import type {
  DartObservation,
  DartZoneKey,
  NeighboursSeatState,
} from "@modules/types";

const seat = (n: number) => ({
  participantRef: `p${n}`,
  displayName: `P${n}`,
  sideKey: "ABCD"[n - 1],
  participantTypeKey: n === 1 ? ("PLAYER" as const) : ("GUEST" as const),
});
const SOLO = { seats: [seat(1)] };
const TRIO = { seats: [seat(1), seat(2), seat(3)] };

const dart = (
  hitTargetNumber: number | null,
  hitZoneKey: DartZoneKey = "INNER_SINGLE",
  picks?: number[],
): DartObservation => ({
  hitTargetNumber,
  hitZoneKey,
  locationX: null,
  locationY: null,
  ...(picks && { picks }),
});
const miss = dart(null, "MISS");
const redBull = (picks?: number[]) => dart(25, "INNER_BULL", picks);
const greenBull = (picks?: number[]) => dart(25, "OUTER_BULL", picks);

function play(darts: DartObservation[], config = SOLO) {
  const engine = new NeighboursEngine(config);
  for (const each of darts) engine.record(each);
  return engine;
}

const card = (numbers: number[] = []): NeighboursSeatState => ({
  participantRef: "p1",
  sideKey: "A",
  won: false,
  numbers,
  specials: [],
  darts: 0,
});

/** Fills a solo card: trebles on every third number around the board, then the bulls and Triple 20. */
const fillTheCard = (): DartObservation[] => [
  dart(20, "TREBLE"),
  dart(4, "TREBLE"),
  dart(10, "TREBLE"),
  dart(17, "TREBLE"),
  dart(7, "TREBLE"),
  dart(11, "TREBLE"),
  dart(12, "TREBLE"),
  redBull(),
  greenBull(),
];

describe("the Neighbours card", () => {
  it("reads neighbours off the board, 20 between 5 and 1", () => {
    expect(neighboursOf(20)).toEqual([5, 1]);
    expect(neighboursOf(5)).toEqual([12, 20]);
    expect(neighboursOf(6)).toEqual([13, 10]);
  });

  it("offers a Double one open neighbour, and a bull its open numbers", () => {
    expect(pickChoice(card(), dart(6, "DOUBLE"))).toEqual({
      options: [13, 10],
      count: 1,
    });
    expect(pickChoice(card([13]), dart(6, "DOUBLE"))).toEqual({
      options: [10],
      count: 1,
    });
    expect(pickChoice(card([6]), dart(6, "DOUBLE"))).toBeNull();
    expect(pickChoice(card(), dart(6, "TREBLE"))).toBeNull();
    expect(pickChoice(card([1, 2, 3]), redBull())?.options).toEqual(
      openNumbers(card([1, 2, 3])),
    );
    expect(pickChoice(card(), greenBull())?.count).toBe(1);
  });

  it("asks for a pick only when the options outnumber the picks", () => {
    expect(needsPick(pickChoice(card(), dart(6, "DOUBLE")))).toBe(true);
    expect(needsPick(pickChoice(card([13]), dart(6, "DOUBLE")))).toBe(false);
    expect(needsPick(null)).toBe(false);
  });

  it("judges which of a visit's darts marked a target", () => {
    expect(
      neighboursMarkingDarts(card([6]), [dart(6), dart(13), miss]),
    ).toEqual([false, true, false]);
  });
});

describe("NeighboursEngine", () => {
  it("marks a Single's number, and nothing for a repeat", () => {
    const state = play([dart(6), dart(6)]).state();
    expect(state.seats[0]).toMatchObject({ numbers: [6], darts: 2 });
  });

  it("marks a Double's picked neighbour and stores the pick", () => {
    const engine = play([dart(6, "DOUBLE", [10])]);
    expect(engine.state().seats[0].numbers).toEqual([6, 10]);
    expect(engine.facts().turns[0].darts[0]).toMatchObject({
      picks: [10],
      intendedTargetNumber: null,
    });
  });

  it("marks a Double's only open neighbour without a pick", () => {
    expect(
      play([dart(13), dart(6, "DOUBLE")]).state().seats[0].numbers,
    ).toEqual([6, 10, 13]);
  });

  it("ignores a pick that is not an open neighbour", () => {
    expect(play([dart(6, "DOUBLE", [20])]).state().seats[0].numbers).toEqual([
      6,
    ]);
  });

  it("marks both open neighbours on a Treble, but nothing on a marked number", () => {
    expect(play([dart(6, "TREBLE")]).state().seats[0].numbers).toEqual([
      6, 10, 13,
    ]);
    expect(play([dart(6), dart(6, "TREBLE")]).state().seats[0].numbers).toEqual(
      [6],
    );
  });

  it("satisfies Triple 20 on any Triple 20, 20 marked or not", () => {
    const seat1 = play([dart(20), dart(20, "TREBLE")]).state().seats[0];
    expect(seat1.specials).toEqual(["TRIPLE_20"]);
    expect(seat1.numbers).toEqual([20]);
  });

  it("pays a Red Bull two extra throws and two picks", () => {
    const engine = play([redBull([3, 17]), miss, miss, miss]);
    const state = engine.state();
    expect(state.seats[0]).toMatchObject({
      numbers: [3, 17],
      specials: ["RED_BULL"],
    });
    expect(state.visitThrows).toBe(5);
    expect(engine.facts().turns).toHaveLength(1);
    engine.record(miss);
    expect(engine.facts().turns[0].completedAt).not.toBeNull();
  });

  it("pays a Green Bull one extra throw, even when already marked", () => {
    const state = play([greenBull([1]), greenBull([2])]).state();
    expect(state.seats[0]).toMatchObject({
      numbers: [1, 2],
      specials: ["GREEN_BULL"],
    });
    expect(state.visitThrows).toBe(5);
  });

  it("passes the visit round every seat in setup order", () => {
    const engine = play([miss, miss, miss, dart(1), miss, miss], TRIO);
    expect(engine.state().thrower).toBe(2);
    expect(engine.state().seats[1].numbers).toEqual([1]);
  });

  it("ends the game on the 23rd target, and solo the card is darts thrown", () => {
    const engine = play(fillTheCard());
    const state = engine.state();
    expect(state.status).toBe("COMPLETE");
    expect(state.winningSideKey).toBe("A");
    expect(targetsMarked(state.seats[0])).toBe(NEIGHBOURS_TARGETS);
    expect(state.seats[0]).toMatchObject({ won: true, darts: 9 });
    expect(() => engine.record(miss)).toThrow();
  });

  it("refolds the stored facts to the same state", () => {
    const engine = play(
      [dart(6, "DOUBLE", [13]), redBull([1, 2]), dart(5, "TREBLE")],
      TRIO,
    );
    expect(foldNeighboursState(engine.facts(), TRIO)).toEqual(engine.state());
  });

  it("registers its factory for NEIGHBOURS_V1", () => {
    expect(neighboursEngineFactory.rulesetVersionKey).toBe("NEIGHBOURS_V1");
  });
});

describe("neighbours V2, the bulls", () => {
  const throwsAfterRedBull = (bulls: NeighboursV2Snapshot["bulls"]) => {
    const engine = new NeighboursEngine({ ...TRIO, bulls });
    engine.record(redBull([1, 2]));
    return engine.state();
  };

  it("registers NEIGHBOURS_V2 beside V1", () => {
    expect(getEngineFactory("NEIGHBOURS_V2")?.rulesetVersionKey).toBe(
      "NEIGHBOURS_V2",
    );
  });

  it("gives extra throws with its picks, or the picks alone", () => {
    expect(throwsAfterRedBull("EXTRA_THROWS")).toMatchObject({
      visitThrows: 5,
      visitDarts: 1,
    });
    const picksOnly = throwsAfterRedBull("PICKS_ONLY");
    expect(picksOnly).toMatchObject({ visitThrows: 3, visitDarts: 1 });
    expect(picksOnly.seats[0]).toMatchObject({
      numbers: [1, 2],
      specials: ["RED_BULL"],
    });
  });
});
