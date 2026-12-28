import { describe, expect, it } from "vitest";
import {
  activeTargetOf,
  rulesOf,
  targetsCleared,
} from "@modules/game/around-the-clock-rules.module";
import {
  AroundTheClockEngine,
  aroundTheClockV5EngineFactory,
} from "@modules/game/around-the-clock.engine.module";
import {
  BOARD_ORDER,
  boardTargetLabel,
} from "@modules/game/board-progression.module";
import { getEngineFactory } from "@modules/game/engine.registry";
import type { DartObservation, DartZoneKey } from "@modules/types";
import type {
  AroundTheClockV2Snapshot,
  AroundTheClockV5Snapshot,
  Seated,
} from "@lib/types";
import { goldenTrace } from "./support/engine-oracle";
import { aimedClockObservation } from "./support/clock-observations";

type Config = Seated<AroundTheClockV5Snapshot>;

const seats = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    participantRef: `participant-${index + 1}`,
    displayName: `P${index + 1}`,
    sideKey: "AB"[index],
    participantTypeKey: "PLAYER" as const,
  }));

const CLOCK = {
  pathDirection: "LOW_TO_HIGH",
  oddsFirst: false,
  segmentRule: "ANY",
  difficulty: "EASY",
  durationType: "UNTIMED",
  durationValue: null,
} as const;

function v5(
  over: Partial<AroundTheClockV5Snapshot> = {},
  seatCount = 1,
): Config {
  return {
    variant: "CLOCK",
    ...CLOCK,
    onFail: "STEP_BACK",
    lives: null,
    bedRule: null,
    course: null,
    ...over,
    seats: seats(seatCount),
  } as Config;
}

const dart = (
  hitTargetNumber: number | null,
  hitZoneKey: DartZoneKey,
): DartObservation => ({
  hitTargetNumber,
  hitZoneKey,
  locationX: null,
  locationY: null,
});
const MISS = dart(null, "MISS");
const single = (number: number) => dart(number, "SINGLE");
const double = (number: number) => dart(number, "DOUBLE");
const treble = (number: number) => dart(number, "TREBLE");
const OUTER_BULL = dart(25, "OUTER_BULL");
const INNER_BULL = dart(25, "INNER_BULL");
const three = (observation: DartObservation) => [
  observation,
  observation,
  observation,
];
const BLANK = three(MISS);

function play(
  engine: AroundTheClockEngine,
  ...visits: DartObservation[][]
): AroundTheClockEngine {
  visits.flat().forEach((observation) => engine.record(observation));
  return engine;
}

const engineOf = (config: Config) => new AroundTheClockEngine(config);
const labels = (config: Config) => rulesOf(config).path.map(boardTargetLabel);

describe("Around the Clock V5 — factory", () => {
  it("registers under its own key and stamps it on the engine", () => {
    expect(getEngineFactory("AROUND_THE_CLOCK_V5")).toBe(
      aroundTheClockV5EngineFactory,
    );
    expect(engineOf(v5()).rulesetVersionKey).toBe("AROUND_THE_CLOCK_V5");
  });
});

describe("Around the Clock V5 — defaults", () => {
  const v2 = (
    over: Partial<AroundTheClockV2Snapshot>,
    seatCount: number,
  ): Seated<AroundTheClockV2Snapshot> => ({
    ...CLOCK,
    ...over,
    seats: seats(seatCount),
  });

  it.each([
    ["Easy solo", {}, 1],
    ["Easy duo", {}, 2],
    [
      "Hard high to low, odds first",
      { difficulty: "HARD", pathDirection: "HIGH_TO_LOW", oddsFirst: true },
      2,
    ],
    ["timed solo", { durationType: "MINUTES", durationValue: 10 }, 1],
  ] as const)("%s plays dart for dart like V2", (_, over, seatCount) => {
    const old = v2(over, seatCount);
    const trace = (config: Config | typeof old) =>
      goldenTrace({
        build: (prior) => new AroundTheClockEngine(config, prior),
        seed: 7,
        steps: 260,
        undoRate: 0.1,
        rehydrateEvery: 17,
        expireAt: over && "durationType" in over ? 200 : undefined,
        resumeExpired: true,
        observe: aimedClockObservation(old),
      });
    const strip = (value: unknown) =>
      JSON.stringify(value)
        .replaceAll("AROUND_THE_CLOCK_V5", "KEY")
        .replaceAll("AROUND_THE_CLOCK_V2", "KEY");
    expect(strip(trace(v5(over, seatCount)))).toBe(strip(trace(old)));
  });
});

describe("Around the Clock V5 — paths", () => {
  it("runs clockwise from 20 and ends on the bull", () => {
    expect(labels(v5({ pathDirection: "CLOCKWISE" }))).toEqual([
      ...BOARD_ORDER.map(String),
      "BULL",
    ]);
  });

  it("runs counter-clockwise from 20", () => {
    const path = labels(v5({ pathDirection: "COUNTER_CLOCKWISE" }));
    expect(path.slice(0, 4)).toEqual(["20", "5", "12", "9"]);
    expect(path.slice(-3)).toEqual(["18", "1", "BULL"]);
  });

  it.each([
    ["DOUBLES", double(1), [single(1), treble(1), double(2)], "D1"],
    ["TREBLES", treble(1), [single(1), double(1), treble(2)], "T1"],
  ] as const)(
    "%s counts only that ring of the number",
    (segmentRule, hit, others, label) => {
      const config = v5({ segmentRule });
      expect(labels(config)[0]).toBe(label);
      expect(
        play(engineOf(config), [...others]).state().seats[0],
      ).toMatchObject({ targetIndex: 0 });
      expect(play(engineOf(config), [hit]).state().seats[0]).toMatchObject({
        targetIndex: 1,
      });
    },
  );

  it.each([OUTER_BULL, INNER_BULL])(
    "a doubles path finishes on either bull",
    (bull) => {
      const engine = engineOf(v5({ segmentRule: "DOUBLES" }));
      for (let number = 1; number <= 20; number += 1)
        engine.record(double(number));
      engine.record(bull);
      expect(engine.isComplete()).toBe(true);
    },
  );
});

describe("Around the Clock V5 — game over on a missed visit", () => {
  const config = (seatCount: number) =>
    v5({ difficulty: "HARD", onFail: "GAME_OVER" }, seatCount);

  it("moves up when the visit reaches the bar", () => {
    const engine = play(engineOf(config(1)), [single(1), single(1), MISS]);
    expect(engine.state()).toMatchObject({
      status: "IN_PROGRESS",
      seats: [{ targetIndex: 1 }],
    });
  });

  it("ends a solo run on the first visit below the bar", () => {
    const engine = play(engineOf(config(1)), [single(1), MISS, MISS]);
    expect(engine.state()).toMatchObject({
      status: "COMPLETE",
      winningSideKey: null,
      seats: [{ status: "OUT", targetIndex: 0 }],
    });
    expect(() => engine.record(MISS)).toThrow(/session has ended/);
  });

  it("gives a 1v1 to the seat still in", () => {
    const engine = play(
      engineOf(config(2)),
      [single(1), single(1), MISS],
      BLANK,
    );
    expect(engine.state()).toMatchObject({
      status: "COMPLETE",
      winningSideKey: "A",
    });
  });

  it("undo brings the seat back in", () => {
    const engine = play(engineOf(config(1)), BLANK);
    engine.undo();
    expect(engine.state()).toMatchObject({
      status: "IN_PROGRESS",
      seats: [{ status: "IN_PROGRESS", dartsThisVisit: 2 }],
    });
  });
});

describe("Around the Clock V5 — timed 1v1", () => {
  const timed = () =>
    engineOf(v5({ durationType: "MINUTES", durationValue: 10 }, 2));

  it("plays the round out after time and the most targets win", () => {
    const engine = play(timed(), [single(1), single(2), MISS]);
    engine.expireTimer();
    expect(engine.state().status).toBe("IN_PROGRESS");
    play(engine, [single(1), MISS, MISS]);
    expect(engine.state()).toMatchObject({
      status: "COMPLETE",
      winningSideKey: "A",
    });
  });

  it("is a tie on equal targets", () => {
    const engine = play(timed(), [single(1), MISS, MISS]);
    engine.expireTimer();
    play(engine, [single(1), MISS, MISS]);
    expect(engine.state()).toMatchObject({
      status: "TIE",
      winningSideKey: null,
    });
  });

  it("ends at once when time runs out between rounds", () => {
    const engine = play(timed(), BLANK, [single(1), MISS, MISS]);
    engine.expireTimer();
    expect(engine.state()).toMatchObject({
      status: "COMPLETE",
      winningSideKey: "B",
    });
  });

  it("counts a whole lap as 21 targets", () => {
    const rules = rulesOf(v5({ durationType: "MINUTES", durationValue: 10 }));
    expect(targetsCleared(rules, { laps: 1, targetIndex: 2 })).toBe(23);
  });
});

describe("Around the Clock V5 — Three in a Bed", () => {
  const bed = (bedRule: "WEDGE" | "STRICT", seatCount = 1) =>
    v5({ variant: "THREE_IN_A_BED", bedRule }, seatCount);
  const clearPath = (engine: AroundTheClockEngine, from = 1) => {
    for (let number = from; number <= 20; number += 1)
      play(engine, three(single(number)));
  };

  it("WEDGE advances on three darts anywhere in the number", () => {
    const engine = play(engineOf(bed("WEDGE")), [
      single(1),
      double(1),
      treble(1),
    ]);
    expect(engine.state().seats[0].targetIndex).toBe(1);
  });

  it("two in the bed do not advance", () => {
    const engine = play(engineOf(bed("WEDGE")), [single(1), single(1), MISS]);
    expect(engine.state().seats[0].targetIndex).toBe(0);
  });

  it("STRICT needs one ring, inner and outer single being the same bed", () => {
    expect(
      play(engineOf(bed("STRICT")), [single(1), double(1), single(1)]).state()
        .seats[0].targetIndex,
    ).toBe(0);
    expect(
      play(engineOf(bed("STRICT")), [
        dart(1, "INNER_SINGLE"),
        dart(1, "OUTER_SINGLE"),
        dart(1, "OUTER_SINGLE"),
      ]).state().seats[0].targetIndex,
    ).toBe(1);
  });

  it("a solo run ends after 20 with no tiebreak", () => {
    const engine = engineOf(bed("WEDGE"));
    clearPath(engine);
    expect(engine.isComplete()).toBe(true);
  });

  /** Both seats at 20, seat A to throw. */
  function duelAtTwenty(bedRule: "WEDGE" | "STRICT" = "WEDGE") {
    const engine = engineOf(bed(bedRule, 2));
    for (let number = 1; number < 20; number += 1)
      play(engine, three(single(number)), three(single(number)));
    return engine;
  }

  it("lets the second seat answer, then the only seat to clear 20 wins", () => {
    const engine = play(duelAtTwenty(), three(single(20)));
    expect(engine.state()).toMatchObject({
      status: "IN_PROGRESS",
      activeParticipantRef: "participant-2",
    });
    play(engine, BLANK);
    expect(engine.state()).toMatchObject({
      status: "COMPLETE",
      winningSideKey: "A",
    });
  });

  it.each([
    [
      "more in the bed wins",
      [OUTER_BULL, MISS, MISS],
      [OUTER_BULL, OUTER_BULL, MISS],
      "B",
    ],
    [
      "equal is a tie",
      [OUTER_BULL, MISS, MISS],
      [INNER_BULL, MISS, MISS],
      null,
    ],
  ] as const)("tiebreak at the bull: %s", (_, first, second, winner) => {
    const engine = play(duelAtTwenty(), three(single(20)), three(single(20)));
    const state = engine.state();
    expect(state.status).toBe("IN_PROGRESS");
    expect(
      boardTargetLabel(activeTargetOf(state.seats[0], bed("WEDGE", 2))),
    ).toBe("BULL");
    play(engine, [...first]);
    expect(engine.isComplete()).toBe(false);
    play(engine, [...second]);
    expect(engine.state()).toMatchObject({
      status: winner === null ? "TIE" : "COMPLETE",
      winningSideKey: winner,
    });
  });

  it("STRICT counts one bull ring in the tiebreak", () => {
    const engine = play(
      duelAtTwenty("STRICT"),
      three(single(20)),
      three(single(20)),
      [OUTER_BULL, INNER_BULL, OUTER_BULL],
      [INNER_BULL, INNER_BULL, INNER_BULL],
    );
    expect(engine.state().winningSideKey).toBe("B");
  });

  it("undo reopens a decided tiebreak", () => {
    const engine = play(
      duelAtTwenty(),
      three(single(20)),
      three(single(20)),
      BLANK,
      three(OUTER_BULL),
    );
    expect(engine.isComplete()).toBe(true);
    engine.undo();
    expect(engine.state()).toMatchObject({
      status: "IN_PROGRESS",
      activeParticipantRef: "participant-2",
    });
  });
});

describe("Around the Clock V5 — Chase the Dragon", () => {
  const dragon = (seatCount = 1) =>
    v5({ variant: "CHASE_THE_DRAGON" }, seatCount);
  const TREBLES = Array.from({ length: 11 }, (_, index) => treble(index + 10));

  it("runs T10 to T20, the outer bull, then the inner bull", () => {
    expect(labels(dragon())).toEqual([
      ...Array.from({ length: 11 }, (_, index) => `T${index + 10}`),
      "Outer bull",
      "BULL",
    ]);
  });

  it("takes only the treble", () => {
    const engine = play(engineOf(dragon()), [single(10), double(10)]);
    expect(engine.state().seats[0].targetIndex).toBe(0);
  });

  it("takes each bull ring only in its turn", () => {
    const engine = play(engineOf(dragon()), TREBLES, [INNER_BULL]);
    expect(engine.state().seats[0].targetIndex).toBe(11);
    play(engine, [OUTER_BULL, OUTER_BULL]);
    expect(engine.state().seats[0].targetIndex).toBe(12);
    play(engine, [INNER_BULL]);
    expect(engine.isComplete()).toBe(true);
  });

  it("a 1v1 ends on the first inner bull, without an answering visit", () => {
    const engine = engineOf(dragon(2));
    for (let index = 0; index < 9; index += 3)
      play(engine, TREBLES.slice(index, index + 3), BLANK);
    play(engine, [...TREBLES.slice(9), OUTER_BULL], BLANK, [INNER_BULL]);
    expect(engine.state()).toMatchObject({
      status: "COMPLETE",
      winningSideKey: "A",
      seats: [{ status: "COMPLETE" }, { status: "IN_PROGRESS" }],
    });
  });
});

describe("Around the Clock V5 — Car Rally", () => {
  const rally = (seatCount = 1) =>
    v5(
      {
        variant: "CAR_RALLY",
        course: [
          { number: 20, hits: 1 },
          { number: 5, hits: 2 },
          { number: 20, hits: 1 },
          { number: 25, hits: 2 },
          { number: 3, hits: 1 },
        ],
      },
      seatCount,
    );

  it("follows the course, repeats included", () => {
    expect(labels(rally())).toEqual(["20", "5", "20", "BULL", "3"]);
  });

  it("keeps an obstacle's first hit for the next visit", () => {
    const engine = play(engineOf(rally()), [single(20), treble(5), MISS]);
    expect(engine.state().seats[0]).toMatchObject({
      targetIndex: 1,
      hitsOnTarget: 1,
    });
    play(engine, [single(5)]);
    expect(engine.state().seats[0]).toMatchObject({
      targetIndex: 2,
      hitsOnTarget: 0,
    });
  });

  it("the first seat home wins a 1v1 at once", () => {
    const engine = play(
      engineOf(rally(2)),
      [single(20), single(5), single(5)],
      BLANK,
      [single(20), OUTER_BULL, INNER_BULL],
      BLANK,
      [single(3)],
    );
    expect(engine.state()).toMatchObject({
      status: "COMPLETE",
      winningSideKey: "A",
    });
  });
});

describe("Around the Clock V5 — the stored facts carry every variant", () => {
  it.each([
    [
      "trebles clockwise",
      v5({ segmentRule: "TREBLES", pathDirection: "CLOCKWISE" }, 2),
    ],
    ["game over", v5({ difficulty: "INTERMEDIATE", onFail: "GAME_OVER" }, 2)],
    ["lives", v5({ lives: 3 }, 2)],
    ["timed duel", v5({ durationType: "MINUTES", durationValue: 10 }, 2)],
    ["bed wedge", v5({ variant: "THREE_IN_A_BED", bedRule: "WEDGE" }, 2)],
    ["bed strict", v5({ variant: "THREE_IN_A_BED", bedRule: "STRICT" }, 2)],
    ["dragon", v5({ variant: "CHASE_THE_DRAGON" }, 2)],
    [
      "rally",
      v5(
        {
          variant: "CAR_RALLY",
          course: Array.from({ length: 8 }, (_, i) => ({
            number: i + 13,
            hits: i % 2 ? 2 : 1,
          })),
        },
        2,
      ),
    ],
  ] as const)(
    "%s folds to the same state from a rehydrated log at every step",
    (_, config) => {
      const trace = (rehydrateEvery: number) =>
        goldenTrace({
          build: (prior) => new AroundTheClockEngine(config as Config, prior),
          seed: 11,
          steps: 260,
          undoRate: 0.1,
          rehydrateEvery,
          observe: aimedClockObservation(config as Config),
        });
      expect(trace(1)).toEqual(trace(1000));
    },
  );
});
