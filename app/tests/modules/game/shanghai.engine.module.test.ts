import { describe, it, expect } from "vitest";
import {
  activeNumberOf,
  activeTargetOf,
  numberAtVisit,
  roundCountOf,
  roundOf,
  applyShanghaiDart,
  foldShanghaiState,
  initialShanghaiState,
  ShanghaiEngine,
  shanghaiEngineFactory,
  shanghaiV2EngineFactory,
  shanghaiV3EngineFactory,
  shanghaiV4EngineFactory,
  zoneBucketOf,
} from "@modules/game/shanghai.engine.module";
import { getEngineFactory } from "@modules/game/engine.registry";
import { NO_INTENT } from "@modules/game/turn-log.module";
import type {
  DartObservation,
  DartZoneKey,
  EngineFacts,
  ShanghaiSeatState,
  TurnFact,
} from "@modules/types";
import type {
  ShanghaiSnapshot,
  ShanghaiV2Snapshot,
  ShanghaiV3Snapshot,
  ShanghaiV4Snapshot,
  Seated,
} from "@lib/types";

const SEATS = [
  {
    participantRef: "participant-1",
    displayName: "Levi",
    sideKey: "A",
    participantTypeKey: "PLAYER" as const,
  },
];

const config: Seated<ShanghaiSnapshot> = { seats: SEATS };

const FULL_BOARD = { rangeStart: 1, rangeEnd: 20, instantWin: true };

const targetNumberFor = activeNumberOf;

function hitObservationFor(
  seat: ShanghaiSeatState,
  zone: "SINGLE" | "DOUBLE" | "TREBLE",
): DartObservation {
  return {
    hitTargetNumber: targetNumberFor(seat),
    hitZoneKey: zone,
    locationX: null,
    locationY: null,
  };
}

function missObservation(): DartObservation {
  return {
    hitTargetNumber: null,
    hitZoneKey: "MISS",
    locationX: null,
    locationY: null,
  };
}

function offTargetObservationFor(seat: ShanghaiSeatState): DartObservation {
  const number = targetNumberFor(seat);
  const wrongNumber = number === 20 ? 1 : number + 1;
  return {
    hitTargetNumber: wrongNumber,
    hitZoneKey: "TREBLE",
    locationX: null,
    locationY: null,
  };
}

/** 19 completed all-SINGLE-hit rounds (1..19), so an engine created against
 * them rehydrates onto round 20 with no Shanghai triggered along the way. */
function facts19RoundsPlayed(): EngineFacts {
  const engine = shanghaiEngineFactory.create(config);
  for (let round = 0; round < 19; round++) {
    engine.record(hitObservationFor(engine.state().seats[0], "SINGLE"));
    engine.record(hitObservationFor(engine.state().seats[0], "SINGLE"));
    engine.record(hitObservationFor(engine.state().seats[0], "SINGLE"));
  }
  return engine.facts();
}

describe("range helpers on seat state", () => {
  const seatWith = (patch: Partial<ShanghaiSeatState>): ShanghaiSeatState => ({
    ...initialShanghaiState(config).seats[0],
    ...patch,
  });

  it("V1 and V2 configs seed range 1..20 with instant win on", () => {
    const v1 = initialShanghaiState(config).seats[0];
    const v2 = initialShanghaiState({ seats: SEATS, difficulty: "HARD" })
      .seats[0];
    for (const seat of [v1, v2]) {
      expect([seat.rangeStart, seat.rangeEnd, seat.instantWin]).toEqual([
        1,
        20,
        true,
      ]);
    }
  });

  it("a V3 config seeds its own range and win rule", () => {
    const seat = initialShanghaiState({
      seats: SEATS,
      difficulty: "NORMAL",
      rangeStart: 13,
      rangeEnd: 20,
      instantWin: false,
    }).seats[0];
    expect([seat.rangeStart, seat.rangeEnd, seat.instantWin]).toEqual([
      13,
      20,
      false,
    ]);
  });

  it("numberAtVisit offsets the range start by the visit index", () => {
    expect(numberAtVisit({ rangeStart: 1, rangeEnd: 20 }, 0)).toBe(1);
    expect(numberAtVisit({ rangeStart: 13, rangeEnd: 20 }, 7)).toBe(20);
  });

  it("numberAtVisit starts the range over for a timed game's next run", () => {
    expect(numberAtVisit({ rangeStart: 13, rangeEnd: 20 }, 8)).toBe(13);
    expect(numberAtVisit({ rangeStart: 1, rangeEnd: 10 }, 23)).toBe(4);
  });

  it("derives number, round and count from the seat", () => {
    const seat = seatWith({ rangeStart: 13, rangeEnd: 20, targetIndex: 2 });
    expect(activeNumberOf(seat)).toBe(15);
    expect(roundOf(seat)).toBe(3);
    expect(roundCountOf(seat)).toBe(8);
  });

  it("activeTargetOf follows the range start", () => {
    expect(
      activeTargetOf(
        seatWith({ rangeStart: 11, rangeEnd: 20, targetIndex: 0 }),
      ),
    ).toEqual({ kind: "NUMBER", number: 11 });
  });
});

const v3Config = (
  patch: Partial<ShanghaiV3Snapshot> = {},
): Seated<ShanghaiV3Snapshot> => ({
  seats: SEATS,
  difficulty: "NORMAL",
  rangeStart: 13,
  rangeEnd: 20,
  instantWin: true,
  ...patch,
});

function playVisit(
  seat: ShanghaiSeatState,
  zones: ("SINGLE" | "DOUBLE" | "TREBLE" | "MISS")[],
  difficulty?: "NORMAL" | "HARD",
): ShanghaiSeatState {
  return zones.reduce(
    (state, zone) =>
      applyShanghaiDart(
        state,
        zone === "MISS" ? missObservation() : hitObservationFor(state, zone),
        difficulty,
      ),
    seat,
  );
}

describe("shanghaiV3EngineFactory", () => {
  it("registers under SHANGHAI_V3 and folds the configured range", () => {
    expect(shanghaiV3EngineFactory.rulesetVersionKey).toBe("SHANGHAI_V3");
    expect(getEngineFactory("SHANGHAI_V3")).toBe(shanghaiV3EngineFactory);
    const engine = shanghaiV3EngineFactory.create(v3Config());
    expect(activeNumberOf(engine.state().seats[0])).toBe(13);
  });
});

describe("SHANGHAI_V3 range", () => {
  it("round 1 targets the range start and 8 rounds end the session", () => {
    let seat = initialShanghaiState(v3Config()).seats[0];
    expect(activeNumberOf(seat)).toBe(13);
    for (let round = 0; round < 8; round += 1) {
      seat = playVisit(seat, ["MISS", "MISS", "MISS"]);
    }
    expect(seat.status).toBe("COMPLETE");
    expect(seat.targetIndex).toBe(7);
  });

  it("refuses a dart after the range ends", () => {
    let seat = initialShanghaiState(v3Config({ rangeStart: 7, rangeEnd: 7 }))
      .seats[0];
    seat = playVisit(seat, ["MISS", "MISS", "MISS"]);
    expect(seat.status).toBe("COMPLETE");
    expect(() => applyShanghaiDart(seat, missObservation())).toThrow();
  });

  it("scores the range's own numbers", () => {
    const seat = initialShanghaiState(v3Config()).seats[0];
    expect(playVisit(seat, ["TREBLE"]).totalScore).toBe(39);
  });

  it("Hard halves a blank round in 11-20", () => {
    let seat = initialShanghaiState(
      v3Config({ rangeStart: 11, difficulty: "HARD" }),
    ).seats[0];
    seat = playVisit(seat, ["SINGLE", "SINGLE", "SINGLE"], "HARD");
    expect(seat.totalScore).toBe(33);
    seat = playVisit(seat, ["MISS", "MISS", "MISS"], "HARD");
    expect(seat.totalScore).toBe(17);
  });

  it("an engine over a 13-20 range targets 13 first and completes after 20", () => {
    const engine = new ShanghaiEngine(v3Config());
    expect(activeNumberOf(engine.state().seats[0])).toBe(13);
    for (let dart = 0; dart < 8 * 3; dart += 1) {
      engine.record(missObservation());
    }
    expect(engine.state().status).toBe("COMPLETE");
    expect(() => engine.record(missObservation())).toThrow();
  });
});

describe("SHANGHAI_V3 score-only", () => {
  const scoreOnly = (patch: Partial<ShanghaiV3Snapshot> = {}) =>
    v3Config({ rangeStart: 1, rangeEnd: 20, instantWin: false, ...patch });

  it("a S+D+T visit scores and advances without ending the seat", () => {
    const seat = playVisit(initialShanghaiState(scoreOnly()).seats[0], [
      "SINGLE",
      "DOUBLE",
      "TREBLE",
    ]);
    expect(seat.status).toBe("IN_PROGRESS");
    expect(seat.totalScore).toBe(6);
    expect(seat.targetIndex).toBe(1);
  });

  it("with instant win on the same visit is a Shanghai", () => {
    const seat = playVisit(
      initialShanghaiState(scoreOnly({ instantWin: true })).seats[0],
      ["SINGLE", "DOUBLE", "TREBLE"],
    );
    expect(seat.status).toBe("SHANGHAI");
  });

  const twoSeats = [
    { ...SEATS[0] },
    {
      participantRef: "participant-2",
      displayName: "Guest",
      sideKey: "B",
      participantTypeKey: "GUEST" as const,
    },
  ];

  type Zone = "SINGLE" | "DOUBLE" | "TREBLE" | "MISS";

  function playOut(engine: ShanghaiEngine, openers: Record<string, Zone[]>) {
    const used = new Set<string>();
    while (engine.state().status === "IN_PROGRESS") {
      const ref = engine.state().activeParticipantRef;
      const zones: Zone[] = used.has(ref)
        ? ["MISS", "MISS", "MISS"]
        : openers[ref];
      used.add(ref);
      for (const zone of zones) {
        const seat = engine
          .state()
          .seats.find((candidate) => candidate.participantRef === ref)!;
        engine.record(
          zone === "MISS" ? missObservation() : hitObservationFor(seat, zone),
        );
      }
    }
  }

  it("1v1 plays the whole range and the higher total wins", () => {
    const engine = new ShanghaiEngine({ ...scoreOnly(), seats: twoSeats });
    playOut(engine, {
      "participant-1": ["SINGLE", "DOUBLE", "TREBLE"],
      "participant-2": ["TREBLE", "TREBLE", "TREBLE"],
    });
    const state = engine.state();
    expect(state.seats.map((seat) => seat.status)).toEqual([
      "COMPLETE",
      "COMPLETE",
    ]);
    expect(state.status).toBe("COMPLETE");
    expect(state.winningSideKey).toBe("B");
  });

  it("1v1 with equal totals ends in a tie", () => {
    const engine = new ShanghaiEngine({ ...scoreOnly(), seats: twoSeats });
    playOut(engine, {
      "participant-1": ["SINGLE", "DOUBLE", "TREBLE"],
      "participant-2": ["DOUBLE", "DOUBLE", "DOUBLE"],
    });
    const state = engine.state();
    expect(state.status).toBe("TIE");
    expect(state.winningSideKey).toBeNull();
  });
});

const v4Config = (
  patch: Partial<ShanghaiV4Snapshot> = {},
): Seated<ShanghaiV4Snapshot> => ({
  seats: SEATS,
  difficulty: "NORMAL",
  rangeStart: 19,
  rangeEnd: 20,
  instantWin: false,
  durationType: "MINUTES",
  durationValue: 10,
  ...patch,
});

type Ring = "SINGLE" | "DOUBLE" | "TREBLE" | "MISS";

/** Records one visit on the engine, each dart at the number then in play. */
function recordVisit(engine: ShanghaiEngine, rings: Ring[]) {
  for (const ring of rings) {
    engine.record(
      ring === "MISS"
        ? missObservation()
        : hitObservationFor(engine.state().seats[0], ring),
    );
  }
}

/** The registered V4 engine, narrowed to the class so a test can expire its clock. */
function v4Engine(patch: Partial<ShanghaiV4Snapshot> = {}): ShanghaiEngine {
  return shanghaiV4EngineFactory.create(v4Config(patch)) as ShanghaiEngine;
}

const SINGLES: Ring[] = ["SINGLE", "SINGLE", "SINGLE"];
const BLANK: Ring[] = ["MISS", "MISS", "MISS"];

describe("SHANGHAI_V4 untimed", () => {
  it("registers under SHANGHAI_V4 and plays exactly like V3", () => {
    expect(getEngineFactory("SHANGHAI_V4")).toBe(shanghaiV4EngineFactory);
    const engine = v4Engine({ durationType: "UNTIMED", durationValue: null });
    recordVisit(engine, SINGLES);
    expect(engine.isComplete()).toBe(false);
    recordVisit(engine, SINGLES);
    expect(engine.isComplete()).toBe(true);
    expect(engine.state().seats[0]).toMatchObject({ totalScore: 117 });
    expect(engine.state().seats[0]).not.toHaveProperty("runs");
  });
});

describe("SHANGHAI_V4 untimed 1v1", () => {
  const duo = (): ShanghaiEngine =>
    shanghaiV4EngineFactory.create({
      ...v4Config({ durationType: "UNTIMED", durationValue: null }),
      seats: [
        ...SEATS,
        {
          participantRef: "participant-2",
          displayName: "Guest",
          sideKey: "B",
          participantTypeKey: "GUEST",
        },
      ],
    }) as ShanghaiEngine;

  /** Each entry is one visit at that round's number, seats alternating. */
  function playRounds(engine: ShanghaiEngine, visits: [number, number][]) {
    for (const [number, hits] of visits) {
      for (let dart = 0; dart < 3; dart += 1) {
        engine.record(
          dart < hits
            ? {
                hitTargetNumber: number,
                hitZoneKey: "SINGLE",
                locationX: null,
                locationY: null,
              }
            : missObservation(),
        );
      }
    }
  }

  it("names no winner while a seat still has a round to play", () => {
    const engine = duo();
    playRounds(engine, [
      [19, 3],
      [19, 1],
      [20, 3],
    ]);
    expect(engine.state()).toMatchObject({
      status: "IN_PROGRESS",
      winningSideKey: null,
    });
  });

  it("gives the match to the higher total, and a tie to nobody", () => {
    const won = duo();
    playRounds(won, [
      [19, 1],
      [19, 2],
      [20, 0],
      [20, 0],
    ]);
    expect(won.state()).toMatchObject({
      status: "COMPLETE",
      winningSideKey: "B",
    });
    const tied = duo();
    playRounds(tied, [
      [19, 1],
      [19, 1],
      [20, 0],
      [20, 0],
    ]);
    expect(tied.state()).toMatchObject({
      status: "TIE",
      winningSideKey: null,
    });
  });
});

describe("SHANGHAI_V4 timed", () => {
  it("starts the next run at the range start, keeping the finished run as the best", () => {
    const engine = v4Engine();
    recordVisit(engine, SINGLES);
    recordVisit(engine, SINGLES);
    expect(engine.isComplete()).toBe(false);
    expect(engine.state().seats[0]).toMatchObject({
      targetIndex: 0,
      totalScore: 0,
      status: "IN_PROGRESS",
      runs: { ended: 1, completed: 1, best: 117 },
      banked: 117,
    });
  });

  it("keeps the highest finished run, not the latest", () => {
    const engine = v4Engine();
    for (const visit of [SINGLES, SINGLES, SINGLES, BLANK]) {
      recordVisit(engine, visit);
    }
    expect(engine.state().seats[0]).toMatchObject({
      runs: { ended: 2, completed: 2, best: 117 },
      banked: 174,
    });
  });

  it("counts a run of no points as the best until another beats it", () => {
    const engine = v4Engine();
    recordVisit(engine, BLANK);
    recordVisit(engine, BLANK);
    expect(engine.state().seats[0].runs).toMatchObject({
      completed: 1,
      best: 0,
    });
  });

  it("scores a single, double and treble without ending the game", () => {
    const engine = v4Engine();
    recordVisit(engine, ["SINGLE", "DOUBLE", "TREBLE"]);
    expect(engine.state().seats[0]).toMatchObject({
      totalScore: 114,
      targetIndex: 1,
      status: "IN_PROGRESS",
    });
  });

  it("persists each visit's own points across a restart, and a Hard halving as a loss", () => {
    const engine = v4Engine({ difficulty: "HARD" });
    for (const visit of [SINGLES, SINGLES, SINGLES, BLANK]) {
      recordVisit(engine, visit);
    }
    expect(engine.facts().turns.map((turn) => turn.totalScore)).toEqual([
      57, 60, 57, -28,
    ]);
    expect(engine.state().seats[0]).toMatchObject({
      runs: { ended: 2, completed: 2, best: 117 },
      banked: 146,
    });
  });

  it("undo steps back over a restart into the finished run's last visit", () => {
    const engine = v4Engine();
    recordVisit(engine, SINGLES);
    recordVisit(engine, SINGLES);
    engine.undo();
    expect(engine.state().seats[0]).toMatchObject({
      targetIndex: 1,
      totalScore: 97,
      runs: { ended: 0, completed: 0, best: 0 },
      banked: 0,
    });
  });

  it("rehydrates mid-run from its facts", () => {
    const engine = v4Engine();
    for (const visit of [SINGLES, SINGLES, SINGLES]) recordVisit(engine, visit);
    const resumed = shanghaiV4EngineFactory.create(v4Config(), engine.facts());
    expect(resumed.state()).toEqual(engine.state());
  });

  it("ends when the clock runs out between visits", () => {
    const engine = v4Engine();
    recordVisit(engine, SINGLES);
    engine.expireTimer();
    expect(engine.isComplete()).toBe(true);
    expect(engine.state()).toMatchObject({
      status: "COMPLETE",
      winningSideKey: null,
    });
    expect(() => engine.record(missObservation())).toThrow();
  });

  it("plays out the visit in hand when the clock runs out during it", () => {
    const engine = v4Engine();
    recordVisit(engine, ["SINGLE"]);
    engine.expireTimer();
    expect(engine.isComplete()).toBe(false);
    expect(engine.wouldComplete(missObservation())).toBe(false);
    recordVisit(engine, ["SINGLE"]);
    expect(engine.wouldComplete(missObservation())).toBe(true);
    recordVisit(engine, ["MISS"]);
    expect(engine.isComplete()).toBe(true);
    expect(engine.state().seats[0].totalScore).toBe(38);
  });

  it("allows the first visit when the clock ran out before any dart", () => {
    const engine = v4Engine();
    engine.expireTimer();
    expect(engine.isComplete()).toBe(false);
    recordVisit(engine, SINGLES);
    expect(engine.isComplete()).toBe(true);
  });

  it("no closing dart completes the game while the clock runs", () => {
    const engine = v4Engine();
    recordVisit(engine, SINGLES);
    recordVisit(engine, ["SINGLE", "SINGLE"]);
    expect(engine.wouldComplete(missObservation())).toBe(false);
  });
});

describe("shanghaiEngineFactory", () => {
  it("registers itself under SHANGHAI_V1", () => {
    expect(shanghaiEngineFactory.rulesetVersionKey).toBe("SHANGHAI_V1");
    expect(getEngineFactory("SHANGHAI_V1")).toBe(shanghaiEngineFactory);
  });

  it("builds a ShanghaiEngine bound to the ruleset version", () => {
    const engine = shanghaiEngineFactory.create(config);
    expect(engine).toBeInstanceOf(ShanghaiEngine);
    expect(engine.rulesetVersionKey).toBe("SHANGHAI_V1");
  });
});

describe("zoneBucketOf", () => {
  it("buckets every single-ring zone key as SINGLE", () => {
    expect(zoneBucketOf("SINGLE")).toBe("SINGLE");
    expect(zoneBucketOf("INNER_SINGLE")).toBe("SINGLE");
    expect(zoneBucketOf("OUTER_SINGLE")).toBe("SINGLE");
  });

  it("buckets DOUBLE and TREBLE as themselves", () => {
    expect(zoneBucketOf("DOUBLE")).toBe("DOUBLE");
    expect(zoneBucketOf("TREBLE")).toBe("TREBLE");
  });

  it("buckets both bull zones and MISS as null — none of the three", () => {
    expect(zoneBucketOf("OUTER_BULL")).toBeNull();
    expect(zoneBucketOf("INNER_BULL")).toBeNull();
    expect(zoneBucketOf("MISS")).toBeNull();
  });
});

describe("initialShanghaiState", () => {
  it("starts at round 1 (index 0), zero score, no darts thrown, in progress", () => {
    const state = initialShanghaiState(config);
    expect(state.activeParticipantRef).toBe("participant-1");
    expect(state.status).toBe("IN_PROGRESS");
    expect(state.winningSideKey).toBeNull();
    expect(state.seats[0]).toEqual({
      participantRef: "participant-1",
      sideKey: "A",
      targetIndex: 0,
      totalScore: 0,
      dartsThisVisit: [],
      status: "IN_PROGRESS",
      ...FULL_BOARD,
    });
  });
});

describe("applyShanghaiDart — scoring on the round's own number", () => {
  it("adds face value for a SINGLE hit and records the raw zone", () => {
    const state = initialShanghaiState(config).seats[0];
    const next = applyShanghaiDart(state, {
      hitTargetNumber: 1,
      hitZoneKey: "SINGLE",
      locationX: null,
      locationY: null,
    });
    expect(next.totalScore).toBe(1);
    expect(next.dartsThisVisit).toEqual(["SINGLE"]);
    expect(next.targetIndex).toBe(0);
    expect(next.status).toBe("IN_PROGRESS");
  });

  it("adds 2x face value for a DOUBLE hit", () => {
    const state = initialShanghaiState(config).seats[0];
    const next = applyShanghaiDart(state, {
      hitTargetNumber: 1,
      hitZoneKey: "DOUBLE",
      locationX: null,
      locationY: null,
    });
    expect(next.totalScore).toBe(2);
  });

  it("adds 3x face value for a TREBLE hit", () => {
    const state = initialShanghaiState(config).seats[0];
    const next = applyShanghaiDart(state, {
      hitTargetNumber: 1,
      hitZoneKey: "TREBLE",
      locationX: null,
      locationY: null,
    });
    expect(next.totalScore).toBe(3);
  });

  it("scores 0 and records null for a MISS, but still counts the dart", () => {
    const state = initialShanghaiState(config).seats[0];
    const next = applyShanghaiDart(state, missObservation());
    expect(next.totalScore).toBe(0);
    expect(next.dartsThisVisit).toEqual([null]);
  });

  it("scores 0 and records null for a hit on the wrong number, even though it is a genuine board hit", () => {
    const state = initialShanghaiState(config).seats[0];
    const next = applyShanghaiDart(state, offTargetObservationFor(state));
    expect(next.totalScore).toBe(0);
    expect(next.dartsThisVisit).toEqual([null]);
  });

  it("scores 0 for a BULL hit even at round 20's own number 20 (BULL is never the active number)", () => {
    const roundTwenty: ShanghaiSeatState = {
      participantRef: "participant-1",
      sideKey: "A",
      targetIndex: 19,
      totalScore: 0,
      dartsThisVisit: [],
      status: "IN_PROGRESS",
      ...FULL_BOARD,
    };
    const next = applyShanghaiDart(roundTwenty, {
      hitTargetNumber: 25,
      hitZoneKey: "INNER_BULL",
      locationX: null,
      locationY: null,
    });
    expect(next.totalScore).toBe(0);
    expect(next.dartsThisVisit).toEqual([null]);
  });
});

describe("applyShanghaiDart — visit resolution and round advance", () => {
  it("sums a 3-SINGLE visit and advances to the next round when it is not a Shanghai", () => {
    let state = initialShanghaiState(config).seats[0];
    state = applyShanghaiDart(state, hitObservationFor(state, "SINGLE"));
    state = applyShanghaiDart(state, hitObservationFor(state, "SINGLE"));
    state = applyShanghaiDart(state, hitObservationFor(state, "SINGLE"));
    expect(state.totalScore).toBe(3);
    expect(state.targetIndex).toBe(1);
    expect(state.dartsThisVisit).toEqual([]);
    expect(state.status).toBe("IN_PROGRESS");
  });

  it("does not trigger a Shanghai on two singles and a double (missing treble)", () => {
    let state = initialShanghaiState(config).seats[0];
    state = applyShanghaiDart(state, hitObservationFor(state, "SINGLE"));
    state = applyShanghaiDart(state, hitObservationFor(state, "SINGLE"));
    state = applyShanghaiDart(state, hitObservationFor(state, "DOUBLE"));
    expect(state.status).toBe("IN_PROGRESS");
    expect(state.targetIndex).toBe(1);
  });

  it("a miss or off-target dart in the visit still blocks a Shanghai even alongside single+double", () => {
    let state = initialShanghaiState(config).seats[0];
    state = applyShanghaiDart(state, hitObservationFor(state, "SINGLE"));
    state = applyShanghaiDart(state, hitObservationFor(state, "DOUBLE"));
    state = applyShanghaiDart(state, missObservation());
    expect(state.status).toBe("IN_PROGRESS");
    expect(state.targetIndex).toBe(1);
  });
});

describe("applyShanghaiDart — Shanghai instant win, any dart order", () => {
  it.each([
    ["SINGLE", "DOUBLE", "TREBLE"],
    ["DOUBLE", "TREBLE", "SINGLE"],
    ["TREBLE", "SINGLE", "DOUBLE"],
    ["TREBLE", "DOUBLE", "SINGLE"],
  ] as const)("triggers on order %s / %s / %s", (first, second, third) => {
    let state = initialShanghaiState(config).seats[0];
    state = applyShanghaiDart(state, hitObservationFor(state, first));
    state = applyShanghaiDart(state, hitObservationFor(state, second));
    state = applyShanghaiDart(state, hitObservationFor(state, third));
    expect(state.status).toBe("SHANGHAI");
    expect(state.totalScore).toBe(1 + 2 + 3);
    expect(state.dartsThisVisit).toEqual([]);
    expect(state.targetIndex).toBe(0);
  });
});

describe("applyShanghaiDart — completion at round 20", () => {
  it("completes without a Shanghai after round 20 resolves with no triggering combo", () => {
    let state: ShanghaiSeatState = {
      participantRef: "participant-1",
      sideKey: "A",
      targetIndex: 19,
      totalScore: 570,
      dartsThisVisit: [],
      status: "IN_PROGRESS",
      ...FULL_BOARD,
    };
    state = applyShanghaiDart(state, missObservation());
    state = applyShanghaiDart(state, missObservation());
    state = applyShanghaiDart(state, missObservation());
    expect(state.status).toBe("COMPLETE");
    expect(state.totalScore).toBe(570);
    expect(state.targetIndex).toBe(19);
  });

  it("reports SHANGHAI, not COMPLETE, when round 20 itself is a Shanghai", () => {
    let state: ShanghaiSeatState = {
      participantRef: "participant-1",
      sideKey: "A",
      targetIndex: 19,
      totalScore: 570,
      dartsThisVisit: [],
      status: "IN_PROGRESS",
      ...FULL_BOARD,
    };
    state = applyShanghaiDart(state, hitObservationFor(state, "SINGLE"));
    state = applyShanghaiDart(state, hitObservationFor(state, "DOUBLE"));
    state = applyShanghaiDart(state, hitObservationFor(state, "TREBLE"));
    expect(state.status).toBe("SHANGHAI");
    expect(state.totalScore).toBe(570 + 20 + 40 + 60);
  });
});

describe("applyShanghaiDart — Hard mode (Target Needed)", () => {
  function midGameState(totalScore: number): ShanghaiSeatState {
    return {
      participantRef: "participant-1",
      sideKey: "A",
      targetIndex: 1,
      totalScore,
      dartsThisVisit: [],
      status: "IN_PROGRESS",
      ...FULL_BOARD,
    };
  }

  it("halves the running total, round-half-up, when a round lands zero target hits", () => {
    let state = midGameState(15);
    state = applyShanghaiDart(state, missObservation(), "HARD");
    state = applyShanghaiDart(state, missObservation(), "HARD");
    state = applyShanghaiDart(state, missObservation(), "HARD");
    expect(state.totalScore).toBe(8);
    expect(state.targetIndex).toBe(2);
    expect(state.status).toBe("IN_PROGRESS");
  });

  it("never halves a round with at least one target hit, however little it scores", () => {
    let state = midGameState(15);
    state = applyShanghaiDart(
      state,
      hitObservationFor(state, "SINGLE"),
      "HARD",
    );
    state = applyShanghaiDart(state, missObservation(), "HARD");
    state = applyShanghaiDart(state, missObservation(), "HARD");
    expect(state.totalScore).toBe(17);
  });

  it("is a no-op under NORMAL difficulty — a zero-hit round just adds 0, same as today", () => {
    let state = midGameState(15);
    state = applyShanghaiDart(state, missObservation(), "NORMAL");
    state = applyShanghaiDart(state, missObservation(), "NORMAL");
    state = applyShanghaiDart(state, missObservation(), "NORMAL");
    expect(state.totalScore).toBe(15);
  });

  it("defaults to NORMAL when no difficulty argument is passed (every V1 call site unaffected)", () => {
    let state = midGameState(15);
    state = applyShanghaiDart(state, missObservation());
    state = applyShanghaiDart(state, missObservation());
    state = applyShanghaiDart(state, missObservation());
    expect(state.totalScore).toBe(15);
  });

  it("a Shanghai is unaffected by difficulty, since it can never coincide with a zero-hit visit", () => {
    let state = initialShanghaiState(config).seats[0];
    state = applyShanghaiDart(
      state,
      hitObservationFor(state, "SINGLE"),
      "HARD",
    );
    state = applyShanghaiDart(
      state,
      hitObservationFor(state, "DOUBLE"),
      "HARD",
    );
    state = applyShanghaiDart(
      state,
      hitObservationFor(state, "TREBLE"),
      "HARD",
    );
    expect(state.status).toBe("SHANGHAI");
    expect(state.totalScore).toBe(6);
  });
});

describe("activeTargetOf", () => {
  it("reads NUMBER 1 off round 1 (targetIndex 0)", () => {
    expect(activeTargetOf(initialShanghaiState(config).seats[0])).toEqual({
      kind: "NUMBER",
      number: 1,
    });
  });

  it("reads NUMBER 2 after three darts resolve round 1", () => {
    const engine = shanghaiEngineFactory.create(config);
    engine.record(hitObservationFor(engine.state().seats[0], "SINGLE"));
    engine.record(hitObservationFor(engine.state().seats[0], "SINGLE"));
    engine.record(hitObservationFor(engine.state().seats[0], "DOUBLE"));

    expect(activeTargetOf(engine.state().seats[0])).toEqual({
      kind: "NUMBER",
      number: 2,
    });
  });
});

describe("shanghaiV2EngineFactory", () => {
  it("registers itself under SHANGHAI_V2", () => {
    expect(shanghaiV2EngineFactory.rulesetVersionKey).toBe("SHANGHAI_V2");
    expect(getEngineFactory("SHANGHAI_V2")).toBe(shanghaiV2EngineFactory);
  });

  it("builds a ShanghaiEngine bound to SHANGHAI_V2, applying Hard-mode halving end to end", () => {
    const hardConfig: Seated<ShanghaiV2Snapshot> = {
      seats: SEATS,
      difficulty: "HARD",
    };
    const engine = shanghaiV2EngineFactory.create(hardConfig);
    expect(engine).toBeInstanceOf(ShanghaiEngine);
    expect(engine.rulesetVersionKey).toBe("SHANGHAI_V2");

    for (let round = 0; round < 2; round++) {
      engine.record(hitObservationFor(engine.state().seats[0], "SINGLE"));
      engine.record(hitObservationFor(engine.state().seats[0], "SINGLE"));
      engine.record(hitObservationFor(engine.state().seats[0], "SINGLE"));
    }
    expect(engine.state().seats[0].totalScore).toBe(9);

    engine.record(missObservation());
    engine.record(missObservation());
    engine.record(missObservation());
    expect(engine.state().seats[0].totalScore).toBe(5);
  });

  it("persists the counted visit total, so the turn totals sum to the seat total after a Hard halving", () => {
    const engine = shanghaiV2EngineFactory.create({
      seats: SEATS,
      difficulty: "HARD",
    });
    for (let round = 0; round < 2; round++) {
      for (let dart = 0; dart < 3; dart++) {
        engine.record(hitObservationFor(engine.state().seats[0], "SINGLE"));
      }
    }
    for (let dart = 0; dart < 3; dart++) engine.record(missObservation());

    const turns = engine.facts().turns;
    expect(turns.map((turn) => turn.totalScore)).toEqual([3, 6, -4]);
    expect(turns.reduce((sum, turn) => sum + turn.totalScore, 0)).toBe(
      engine.state().seats[0].totalScore,
    );
  });

  it("persists 0, not the raw board score, for a visit of off-target darts", () => {
    const engine = shanghaiEngineFactory.create(config);
    for (let dart = 0; dart < 3; dart++) {
      engine.record(offTargetObservationFor(engine.state().seats[0]));
    }
    expect(engine.facts().turns[0].totalScore).toBe(0);
  });

  it("a SHANGHAI_V2 engine with NORMAL difficulty behaves exactly like V1", () => {
    const normalConfig: Seated<ShanghaiV2Snapshot> = {
      seats: SEATS,
      difficulty: "NORMAL",
    };
    const engine = shanghaiV2EngineFactory.create(normalConfig);
    engine.record(missObservation());
    engine.record(missObservation());
    engine.record(missObservation());
    expect(engine.state().seats[0].totalScore).toBe(0);
    expect(engine.state().seats[0].targetIndex).toBe(1);
  });
});

describe("applyShanghaiDart — terminal state guard", () => {
  it.each(["SHANGHAI", "COMPLETE"] as const)(
    "throws when called on a %s state",
    (status) => {
      const terminal: ShanghaiSeatState = {
        participantRef: "participant-1",
        sideKey: "A",
        targetIndex: 19,
        totalScore: 570,
        dartsThisVisit: [],
        status,
        ...FULL_BOARD,
      };
      expect(() => applyShanghaiDart(terminal, missObservation())).toThrow(
        "Cannot record a dart once the session has ended; undo first to correct it.",
      );
    },
  );
});

describe("ShanghaiEngine — fact log and derived state", () => {
  it("stores the real board score in the fact and derives the round-restricted total separately", () => {
    const engine = shanghaiEngineFactory.create(config);
    engine.record({
      hitTargetNumber: 1,
      hitZoneKey: "TREBLE",
      locationX: null,
      locationY: null,
    });

    const dart = engine.facts().turns[0].darts[0];
    expect(dart.score).toBe(3);
    expect(dart.intendedTargetNumber).toBeNull();
    expect(dart.intendedZoneKey).toBeNull();
    expect(engine.state().seats[0].totalScore).toBe(3);
  });

  it("keeps the board fact even when the hit scores 0 toward the round total", () => {
    const engine = shanghaiEngineFactory.create(config);
    engine.record({
      hitTargetNumber: 20,
      hitZoneKey: "TREBLE",
      locationX: null,
      locationY: null,
    });

    expect(engine.facts().turns[0].darts[0].score).toBe(60);
    expect(engine.state().seats[0].totalScore).toBe(0);
  });

  it("advances to round 2 after three non-Shanghai darts", () => {
    const engine = shanghaiEngineFactory.create(config);
    engine.record({
      hitTargetNumber: 1,
      hitZoneKey: "SINGLE",
      locationX: null,
      locationY: null,
    });
    engine.record({
      hitTargetNumber: 1,
      hitZoneKey: "SINGLE",
      locationX: null,
      locationY: null,
    });
    engine.record({
      hitTargetNumber: 1,
      hitZoneKey: "SINGLE",
      locationX: null,
      locationY: null,
    });

    expect(engine.state().seats[0].targetIndex).toBe(1);
    expect(engine.facts().turns).toHaveLength(1);
    expect(engine.facts().turns[0].totalScore).toBe(3);
  });

  it("rehydrates the derived total and round from persisted facts", () => {
    const first = shanghaiEngineFactory.create(config);
    first.record({
      hitTargetNumber: 1,
      hitZoneKey: "TREBLE",
      locationX: null,
      locationY: null,
    });
    first.record({
      hitTargetNumber: 1,
      hitZoneKey: "TREBLE",
      locationX: null,
      locationY: null,
    });
    first.record({
      hitTargetNumber: 1,
      hitZoneKey: "TREBLE",
      locationX: null,
      locationY: null,
    });

    const resumed = shanghaiEngineFactory.create(config, first.facts());
    expect(resumed.state().seats[0].totalScore).toBe(9);
    expect(resumed.state().seats[0].targetIndex).toBe(1);
  });

  it("completes after round 20 without a Shanghai", () => {
    const engine = shanghaiEngineFactory.create(config, facts19RoundsPlayed());
    engine.record(missObservation());
    engine.record(missObservation());
    engine.record(missObservation());
    expect(engine.isComplete()).toBe(true);
    expect(engine.state().seats[0].status).toBe("COMPLETE");
  });
});

describe("ShanghaiEngine.facts", () => {
  it("emits exactly one EXERCISE_BLOCK stage every turn belongs to", () => {
    const engine = new ShanghaiEngine(config);
    engine.record(hitObservationFor(engine.state().seats[0], "SINGLE"));

    const facts = engine.facts();
    expect(facts.stages).toEqual([
      {
        clientKey: "block-1",
        stageTypeKey: "EXERCISE_BLOCK",
        parentClientKey: null,
        sequence: 1,
      },
    ]);
    expect(facts.turns[0].stageClientKey).toBe("block-1");
  });

  it("mints a unique clientKey and an ISO completedAt per turn", () => {
    const engine = new ShanghaiEngine(config);
    engine.record(hitObservationFor(engine.state().seats[0], "SINGLE"));
    engine.record(hitObservationFor(engine.state().seats[0], "SINGLE"));
    engine.record(hitObservationFor(engine.state().seats[0], "SINGLE"));
    engine.record(hitObservationFor(engine.state().seats[0], "SINGLE"));

    const [first, second] = engine.facts().turns;
    expect(first.clientKey).not.toBe(second.clientKey);
    expect(first.completedAt).toMatch(/^\d{4}-\d{2}-\d{2}T.*Z$/);
  });

  it("leaves completedAt null until the visit's 3rd dart resolves it", () => {
    const engine = new ShanghaiEngine(config);

    engine.record(hitObservationFor(engine.state().seats[0], "SINGLE"));
    expect(engine.facts().turns[0].completedAt).toBeNull();

    engine.record(missObservation());
    expect(engine.facts().turns[0].completedAt).toBeNull();

    engine.record(hitObservationFor(engine.state().seats[0], "TREBLE"));
    expect(engine.facts().turns[0].completedAt).toMatch(
      /^\d{4}-\d{2}-\d{2}T.*Z$/,
    );
  });

  it("returns a detached copy so callers cannot mutate the engine's log", () => {
    const engine = new ShanghaiEngine(config);
    engine.record(hitObservationFor(engine.state().seats[0], "SINGLE"));

    engine.facts().turns[0].darts.push(engine.facts().turns[0].darts[0]);
    expect(engine.facts().turns[0].darts).toHaveLength(1);
  });
});

describe("ShanghaiEngine.wouldComplete", () => {
  it("is false for the 1st and 2nd dart of a visit, regardless of outcome", () => {
    const engine = new ShanghaiEngine(config);
    expect(
      engine.wouldComplete(
        hitObservationFor(engine.state().seats[0], "SINGLE"),
      ),
    ).toBe(false);
    engine.record(hitObservationFor(engine.state().seats[0], "SINGLE"));
    expect(engine.wouldComplete(missObservation())).toBe(false);
  });

  it("is true for the 3rd dart when it completes a Shanghai", () => {
    const engine = new ShanghaiEngine(config);
    engine.record(hitObservationFor(engine.state().seats[0], "SINGLE"));
    engine.record(hitObservationFor(engine.state().seats[0], "DOUBLE"));
    expect(
      engine.wouldComplete(
        hitObservationFor(engine.state().seats[0], "TREBLE"),
      ),
    ).toBe(true);
    expect(engine.state().seats[0].status).toBe("IN_PROGRESS");
  });

  it("is false for the 3rd dart when the visit resolves but only advances to the next round", () => {
    const engine = new ShanghaiEngine(config);
    engine.record(hitObservationFor(engine.state().seats[0], "SINGLE"));
    engine.record(hitObservationFor(engine.state().seats[0], "SINGLE"));
    expect(
      engine.wouldComplete(
        hitObservationFor(engine.state().seats[0], "SINGLE"),
      ),
    ).toBe(false);
  });

  it("is true for round 20's 3rd dart when it completes the session without a Shanghai", () => {
    const engine = shanghaiEngineFactory.create(config, facts19RoundsPlayed());
    engine.record(missObservation());
    engine.record(missObservation());
    expect(engine.wouldComplete(missObservation())).toBe(true);
    expect(engine.state().seats[0].status).toBe("IN_PROGRESS");
  });

  it("is false once the session has already ended", () => {
    const engine = shanghaiEngineFactory.create(config, facts19RoundsPlayed());
    engine.record(missObservation());
    engine.record(missObservation());
    engine.record(missObservation());
    expect(engine.state().seats[0].status).toBe("COMPLETE");
    expect(
      engine.wouldComplete(
        hitObservationFor(engine.state().seats[0], "SINGLE"),
      ),
    ).toBe(false);
  });

  it("does not mutate the fact log or the derived state", () => {
    const engine = new ShanghaiEngine(config);
    engine.record(hitObservationFor(engine.state().seats[0], "SINGLE"));
    engine.record(hitObservationFor(engine.state().seats[0], "DOUBLE"));
    const factsBefore = engine.facts();
    const stateBefore = engine.state();

    expect(
      engine.wouldComplete(
        hitObservationFor(engine.state().seats[0], "TREBLE"),
      ),
    ).toBe(true);

    expect(engine.facts()).toEqual(factsBefore);
    expect(engine.state()).toEqual(stateBefore);
  });
});

describe("ShanghaiEngine.undo", () => {
  it("returns false when there is no history", () => {
    const engine = new ShanghaiEngine(config);
    expect(engine.undo()).toBe(false);
  });

  it("is an exact inverse of record over facts() when it opened a new turn", () => {
    const engine = new ShanghaiEngine(config);
    const before = engine.facts();
    engine.record(hitObservationFor(engine.state().seats[0], "SINGLE"));
    expect(engine.undo()).toBe(true);
    expect(engine.facts()).toEqual(before);
  });

  it("is an exact inverse of record over facts() when it extended the open turn", () => {
    const engine = new ShanghaiEngine(config);
    engine.record(hitObservationFor(engine.state().seats[0], "SINGLE"));
    const before = engine.facts();
    engine.record(hitObservationFor(engine.state().seats[0], "SINGLE"));
    expect(engine.undo()).toBe(true);
    expect(engine.facts()).toEqual(before);
  });

  it("reverts the completing dart of a Shanghai, allowing it to be recompleted on redo", () => {
    const engine = new ShanghaiEngine(config);
    engine.record(hitObservationFor(engine.state().seats[0], "SINGLE"));
    engine.record(hitObservationFor(engine.state().seats[0], "DOUBLE"));
    engine.record(hitObservationFor(engine.state().seats[0], "TREBLE"));
    expect(engine.state().seats[0].status).toBe("SHANGHAI");
    expect(engine.state().seats[0].totalScore).toBe(6);

    expect(engine.undo()).toBe(true);
    expect(engine.isComplete()).toBe(false);
    expect(engine.state().seats[0].totalScore).toBe(3);

    const resumed = engine.record(
      hitObservationFor(engine.state().seats[0], "TREBLE"),
    );
    expect(resumed.seats[0].status).toBe("SHANGHAI");
    expect(resumed.seats[0].totalScore).toBe(6);
  });

  it("does not push a phantom dart when record is rejected on a finished session", () => {
    const engine = shanghaiEngineFactory.create(config, facts19RoundsPlayed());
    engine.record(missObservation());
    engine.record(missObservation());
    engine.record(missObservation());
    expect(engine.isComplete()).toBe(true);

    expect(() => engine.record(missObservation())).toThrow();

    expect(engine.undo()).toBe(true);
    expect(engine.isComplete()).toBe(false);
  });

  it("walks back across multiple rounds with repeated undos", () => {
    const engine = new ShanghaiEngine(config);
    engine.record({
      hitTargetNumber: 1,
      hitZoneKey: "SINGLE",
      locationX: null,
      locationY: null,
    });
    engine.record({
      hitTargetNumber: 1,
      hitZoneKey: "SINGLE",
      locationX: null,
      locationY: null,
    });
    engine.record({
      hitTargetNumber: 1,
      hitZoneKey: "SINGLE",
      locationX: null,
      locationY: null,
    });
    engine.record({
      hitTargetNumber: 2,
      hitZoneKey: "SINGLE",
      locationX: null,
      locationY: null,
    });
    expect(engine.state().seats[0].totalScore).toBe(5);
    expect(engine.state().seats[0].targetIndex).toBe(1);

    expect(engine.undo()).toBe(true);
    expect(engine.undo()).toBe(true);
    expect(engine.undo()).toBe(true);
    expect(engine.undo()).toBe(true);
    expect(engine.state().seats[0].totalScore).toBe(0);
    expect(engine.state().seats[0].targetIndex).toBe(0);
    expect(engine.undo()).toBe(false);
  });

  it("rehydrates from persisted facts and continues to undo across the boundary", () => {
    const first = shanghaiEngineFactory.create(config);
    first.record({
      hitTargetNumber: 1,
      hitZoneKey: "SINGLE",
      locationX: null,
      locationY: null,
    });
    first.record({
      hitTargetNumber: 1,
      hitZoneKey: "SINGLE",
      locationX: null,
      locationY: null,
    });

    const resumed = shanghaiEngineFactory.create(config, first.facts());
    resumed.record({
      hitTargetNumber: 1,
      hitZoneKey: "SINGLE",
      locationX: null,
      locationY: null,
    });
    expect(resumed.state().seats[0].totalScore).toBe(3);

    expect(resumed.undo()).toBe(true);
    expect(resumed.facts().turns[0].darts).toHaveLength(2);
    expect(resumed.state().seats[0].totalScore).toBe(2);
  });
});

describe("ShanghaiEngine — 1v1", () => {
  const twoSeats = [
    {
      participantRef: "p1",
      displayName: "A",
      sideKey: "A",
      participantTypeKey: "PLAYER" as const,
    },
    {
      participantRef: "p2",
      displayName: "B",
      sideKey: "B",
      participantTypeKey: "GUEST" as const,
    },
  ];
  const twoSeatConfig: Seated<ShanghaiSnapshot> = { seats: twoSeats };

  function dart(number: number, zone: DartZoneKey): DartObservation {
    return {
      hitTargetNumber: number,
      hitZoneKey: zone,
      locationX: null,
      locationY: null,
    };
  }

  /**
   * `activeSeat`'s "the thrower keeps the turn until it resolves" rule (see
   * `seat-rota.module.ts`) means a seat's own visit always plays out in full
   * (3 darts) before the turn passes — a seat never sees the other seat's
   * dart land inside its own open visit. So the natural per-visit rotation
   * here is p1's round 1, then p2's round 1, then p1's round 2 (where the
   * Shanghai lands) — p2 is left "mid-round" in the sense that the match
   * ends before its own round 2 turn ever comes up, not mid-visit.
   */
  it("ends the whole match the instant one seat hits a Shanghai, even mid-round for the other seat", () => {
    const engine = new ShanghaiEngine(twoSeatConfig);
    engine.record(dart(1, "SINGLE")); // p1 round 1, dart 1
    engine.record(dart(1, "SINGLE")); // p1 round 1, dart 2
    engine.record(dart(1, "SINGLE")); // p1 round 1, dart 3: not a Shanghai, advances p1 to round 2
    engine.record(dart(1, "MISS")); // p2 round 1, dart 1
    engine.record(dart(1, "MISS")); // p2 round 1, dart 2
    engine.record(dart(1, "MISS")); // p2 round 1, dart 3: not a Shanghai, advances p2 to round 2
    engine.record(dart(2, "SINGLE")); // p1 round 2, dart 1
    engine.record(dart(2, "DOUBLE")); // p1 round 2, dart 2
    const state = engine.record(dart(2, "TREBLE")); // p1 round 2, dart 3: single+double+treble on 2 = Shanghai
    expect(state.seats[0].status).toBe("SHANGHAI");
    expect(state.seats[1].status).toBe("IN_PROGRESS");
    expect(state.seats[1].targetIndex).toBe(1);
    expect(state.status).toBe("SHANGHAI");
    expect(state.winningSideKey).toBe("A");
  });

  it("resolves by total score once both seats finish all 20 rounds without a Shanghai", () => {
    const engine = new ShanghaiEngine(twoSeatConfig);
    // Every visit for both seats misses every dart at every round — both finish at score 0, a tie.
    for (let round = 0; round < 20; round++) {
      for (let dartNum = 0; dartNum < 3; dartNum++)
        engine.record(dart(round + 1, "MISS"));
      for (let dartNum = 0; dartNum < 3; dartNum++)
        engine.record(dart(round + 1, "MISS"));
    }
    const state = engine.state();
    expect(state.status).toBe("TIE");
    expect(state.winningSideKey).toBeNull();
  });

  it("resolves by total score in favor of the higher scorer once both finish without a Shanghai", () => {
    const engine = new ShanghaiEngine(twoSeatConfig);
    for (let round = 0; round < 20; round++) {
      engine.record(dart(round + 1, "SINGLE"));
      engine.record(dart(round + 1, "MISS"));
      engine.record(dart(round + 1, "MISS"));
      engine.record(dart(round + 1, "MISS"));
      engine.record(dart(round + 1, "MISS"));
      engine.record(dart(round + 1, "MISS"));
    }
    const state = engine.state();
    expect(state.seats[0].status).toBe("COMPLETE");
    expect(state.seats[1].status).toBe("COMPLETE");
    expect(state.status).toBe("COMPLETE");
    expect(state.winningSideKey).toBe("A");
  });

  /**
   * The instant-Shanghai short circuit is exactly the gap Bob's 27 (Task 5)
   * and 121 (Task 7) had to guard against: it can end the WHOLE match on one
   * seat's own visit while the OTHER seat's own `status` still reads
   * `IN_PROGRESS` (that seat never got to finish the round the match ended
   * on). A guard that only checks the active seat's own status would miss
   * this — the trailing seat's own next turn would sail through record().
   */
  it("rejects recording another dart for the trailing seat once the match has ended via an instant Shanghai", () => {
    const engine = new ShanghaiEngine(twoSeatConfig);
    engine.record(dart(1, "SINGLE")); // p1 round 1, dart 1
    engine.record(dart(1, "SINGLE")); // p1 round 1, dart 2
    engine.record(dart(1, "SINGLE")); // p1 round 1, dart 3: advances p1 to round 2
    engine.record(dart(1, "MISS")); // p2 round 1, dart 1
    engine.record(dart(1, "MISS")); // p2 round 1, dart 2
    engine.record(dart(1, "MISS")); // p2 round 1, dart 3: advances p2 to round 2
    engine.record(dart(2, "SINGLE")); // p1 round 2, dart 1
    engine.record(dart(2, "DOUBLE")); // p1 round 2, dart 2
    const won = engine.record(dart(2, "TREBLE")); // p1's Shanghai ends the match
    expect(won.status).toBe("SHANGHAI");
    expect(won.activeParticipantRef).toBe("p2");
    expect(won.seats[1].status).toBe("IN_PROGRESS");

    expect(() => engine.record(dart(2, "SINGLE"))).toThrow(/ended/);

    const after = engine.state();
    expect(after.status).toBe("SHANGHAI");
    expect(after.winningSideKey).toBe("A");
  });

  /**
   * Isolates the same gap for `wouldComplete`, constructed directly
   * (bypassing `record()`'s own guard, mirroring
   * `one-twenty-one.engine.module.test.ts`'s equivalent case): p1 has
   * already won the match outright via a Shanghai on round 1, while p2 —
   * built independently the same way, one all-SINGLE round per turn — has
   * separately climbed all the way to round 20 with 2 darts already thrown
   * this visit. Evaluated in isolation, p2's next dart WOULD complete its
   * own path (round 20, 3rd dart, no Shanghai); this is the exact shape that
   * must NOT read as "would complete the match" once the match is already
   * decided.
   */
  it("wouldComplete is false for the trailing seat's own completing dart once the match has already ended via an instant Shanghai", () => {
    function soloFacts(participantRef: string, sideKey: string): TurnFact[] {
      const soloConfig: Seated<ShanghaiSnapshot> = {
        seats: [
          {
            participantRef,
            displayName: sideKey,
            sideKey,
            participantTypeKey: "GUEST" as const,
          },
        ],
      };
      const engine = shanghaiEngineFactory.create(soloConfig);
      engine.record(hitObservationFor(engine.state().seats[0], "SINGLE"));
      engine.record(hitObservationFor(engine.state().seats[0], "DOUBLE"));
      engine.record(hitObservationFor(engine.state().seats[0], "TREBLE")); // Shanghai on round 1
      return engine.facts().turns;
    }

    function soloFactsNearlyDone(
      participantRef: string,
      sideKey: string,
    ): TurnFact[] {
      const soloConfig: Seated<ShanghaiSnapshot> = {
        seats: [
          {
            participantRef,
            displayName: sideKey,
            sideKey,
            participantTypeKey: "GUEST" as const,
          },
        ],
      };
      const engine = shanghaiEngineFactory.create(soloConfig);
      for (let round = 0; round < 19; round++) {
        engine.record(hitObservationFor(engine.state().seats[0], "SINGLE"));
        engine.record(hitObservationFor(engine.state().seats[0], "SINGLE"));
        engine.record(hitObservationFor(engine.state().seats[0], "SINGLE"));
      }
      engine.record(hitObservationFor(engine.state().seats[0], "SINGLE")); // round 20, dart 1
      engine.record(hitObservationFor(engine.state().seats[0], "SINGLE")); // round 20, dart 2 (visit stays open)
      return engine.facts().turns;
    }

    const prior: EngineFacts = {
      stages: [],
      turns: [...soloFacts("p1", "A"), ...soloFactsNearlyDone("p2", "B")],
    };
    const engine = shanghaiEngineFactory.create(twoSeatConfig, prior);
    const before = engine.state();
    expect(before.status).toBe("SHANGHAI");
    expect(before.activeParticipantRef).toBe("p2");
    expect(before.seats[1].status).toBe("IN_PROGRESS");
    expect(before.seats[1].targetIndex).toBe(19);

    expect(
      engine.wouldComplete(hitObservationFor(before.seats[1], "SINGLE")),
    ).toBe(false);
  });

  it("stamps every turn's participantRef with a seat present in seats[]", () => {
    const engine = new ShanghaiEngine(twoSeatConfig);
    engine.record(dart(1, "MISS"));
    engine.record(dart(1, "MISS"));
    const facts = engine.facts();
    for (const turn of facts.turns) {
      expect(
        twoSeats.some((seat) => seat.participantRef === turn.participantRef),
      ).toBe(true);
    }
  });

  /**
   * `undo()` needs no 1v1-specific change — it always pops the tail of
   * `this.turns`, and `deriveState()` recomputes the active seat from facts
   * every time, so reverting a Shanghai's completing dart un-decides the
   * whole match exactly as popping any other dart un-resolves a visit.
   */
  it("undo reverts an instant-Shanghai match decision, un-deciding the whole match and restoring the winning seat's own turn", () => {
    const engine = new ShanghaiEngine(twoSeatConfig);
    engine.record(dart(1, "SINGLE")); // p1 round 1, dart 1
    engine.record(dart(1, "SINGLE")); // p1 round 1, dart 2
    engine.record(dart(1, "SINGLE")); // p1 round 1, dart 3: advances p1 to round 2
    engine.record(dart(1, "MISS")); // p2 round 1, dart 1
    engine.record(dart(1, "MISS")); // p2 round 1, dart 2
    engine.record(dart(1, "MISS")); // p2 round 1, dart 3: advances p2 to round 2
    engine.record(dart(2, "SINGLE")); // p1 round 2, dart 1
    engine.record(dart(2, "DOUBLE")); // p1 round 2, dart 2
    engine.record(dart(2, "TREBLE")); // p1's Shanghai ends the match
    expect(engine.state().status).toBe("SHANGHAI");

    expect(engine.undo()).toBe(true);

    const after = engine.state();
    expect(after.status).toBe("IN_PROGRESS");
    expect(after.winningSideKey).toBeNull();
    expect(after.activeParticipantRef).toBe("p1");
    expect(after.seats[0].status).toBe("IN_PROGRESS");
    expect(after.seats[0].dartsThisVisit).toEqual(["SINGLE", "DOUBLE"]);

    const resumed = engine.record(dart(2, "TREBLE"));
    expect(resumed.status).toBe("SHANGHAI");
    expect(resumed.winningSideKey).toBe("A");
  });
});

describe("foldShanghaiState — solo session", () => {
  it("reproduces initialShanghaiState for an empty fact log", () => {
    const facts: EngineFacts = { stages: [], turns: [] };
    expect(foldShanghaiState(facts, config)).toEqual(
      initialShanghaiState(config),
    );
  });

  it("reports winningSideKey: null for a solo session that ends on a Shanghai (F20)", () => {
    const engine = new ShanghaiEngine(config);
    engine.record({
      hitTargetNumber: 1,
      hitZoneKey: "SINGLE",
      locationX: null,
      locationY: null,
    });
    engine.record({
      hitTargetNumber: 1,
      hitZoneKey: "DOUBLE",
      locationX: null,
      locationY: null,
    });
    const state = engine.record({
      hitTargetNumber: 1,
      hitZoneKey: "TREBLE",
      locationX: null,
      locationY: null,
    });

    expect(state.seats[0].status).toBe("SHANGHAI");
    expect(state.winningSideKey).toBeNull();
  });
});

describe("Shanghai dart facts", () => {
  it("records no intention — the round's own number is derivable", () => {
    const engine = new ShanghaiEngine(config);
    engine.record({
      hitTargetNumber: 1,
      hitZoneKey: "TREBLE",
      locationX: null,
      locationY: null,
    });

    const dart = engine.facts().turns[0].darts[0];
    expect(dart.intendedTargetNumber).toBe(NO_INTENT.intendedTargetNumber);
    expect(dart.intendedZoneKey).toBe(NO_INTENT.intendedZoneKey);
    expect(dart.score).toBe(3);
    expect(engine.facts().turns[0].totalScore).toBe(3);
  });

  it("undo pops one dart, reopens the visit and restores its total", () => {
    const engine = new ShanghaiEngine(config);
    engine.record({
      hitTargetNumber: 1,
      hitZoneKey: "SINGLE",
      locationX: null,
      locationY: null,
    });
    engine.record({
      hitTargetNumber: 1,
      hitZoneKey: "DOUBLE",
      locationX: null,
      locationY: null,
    });

    expect(engine.undo()).toBe(true);
    const turn = engine.facts().turns[0];
    expect(turn.darts).toHaveLength(1);
    expect(turn.totalScore).toBe(1);
    expect(turn.completedAt).toBeNull();
  });
});

describe("ShanghaiEngine — exerciseBlockStage wiring (F40)", () => {
  it("still opens the log under the EXERCISE_BLOCK stage", () => {
    const engine = shanghaiEngineFactory.create(config);
    expect(engine.facts().stages).toEqual([
      {
        clientKey: "block-1",
        stageTypeKey: "EXERCISE_BLOCK",
        parentClientKey: null,
        sequence: 1,
      },
    ]);
  });
});

describe("Shanghai — kernel seams", () => {
  const on = (number: number | null, zone: DartZoneKey): DartObservation => ({
    hitTargetNumber: number,
    hitZoneKey: zone,
    locationX: null,
    locationY: null,
  });
  const hard: Seated<ShanghaiV2Snapshot> = {
    difficulty: "HARD",
    seats: SEATS,
  };
  const duo: Seated<ShanghaiSnapshot> = {
    seats: [
      ...SEATS,
      {
        participantRef: "participant-2",
        displayName: "B",
        sideKey: "B",
        participantTypeKey: "GUEST" as const,
      },
    ],
  };

  it("1: a Hard blank visit persists a negative total, and turn totals sum to the score", () => {
    const engine = shanghaiV2EngineFactory.create(hard);
    [on(1, "TREBLE"), on(1, "TREBLE"), on(1, "SINGLE")].forEach((o) =>
      engine.record(o),
    );
    [missObservation(), on(5, "TREBLE"), missObservation()].forEach((o) =>
      engine.record(o),
    );
    const turns = engine.facts().turns;
    expect(turns.map((t) => t.totalScore)).toEqual([7, -3]);
    expect(engine.state().seats[0].totalScore).toBe(4);
  });

  it("2: undo of a closing dart restores the board sum; re-closing rewrites the counted total", () => {
    const engine = new ShanghaiEngine(config);
    [on(1, "SINGLE"), on(20, "TREBLE"), on(1, "DOUBLE")].forEach((o) =>
      engine.record(o),
    );
    expect(engine.facts().turns[0].totalScore).toBe(3);
    engine.undo();
    expect(engine.facts().turns[0]).toMatchObject({
      completedAt: null,
      totalScore: 61,
    });
    engine.record(on(1, "DOUBLE"));
    expect(engine.facts().turns[0].totalScore).toBe(3);
  });

  it("3: after a Shanghai in a duo, the other seat is IN_PROGRESS but the match refuses", () => {
    const engine = new ShanghaiEngine(duo);
    [on(1, "SINGLE"), on(1, "DOUBLE"), on(1, "TREBLE")].forEach((o) =>
      engine.record(o),
    );
    expect(engine.state().status).toBe("SHANGHAI");
    expect(engine.state().seats[1].status).toBe("IN_PROGRESS");
    expect(engine.wouldComplete(on(1, "SINGLE"))).toBe(false);
    expect(() => engine.record(on(1, "SINGLE"))).toThrow(
      "Cannot record a dart once the match has ended; undo first to correct it.",
    );
  });

  it("4: a V2 engine rehydrated through its factory keeps its key and Hard halving", () => {
    const engine = shanghaiV2EngineFactory.create(hard);
    [on(1, "TREBLE"), on(1, "SINGLE"), on(1, "SINGLE")].forEach((o) =>
      engine.record(o),
    );
    const resumed = shanghaiV2EngineFactory.create(hard, engine.facts());
    expect(resumed.rulesetVersionKey).toBe("SHANGHAI_V2");
    [missObservation(), missObservation(), missObservation()].forEach((o) =>
      resumed.record(o),
    );
    expect(resumed.state().seats[0].totalScore).toBe(3);
  });

  it("5: mid-visit zones keep null for a miss and empty at close", () => {
    const seat = (darts: DartObservation[]): ShanghaiSeatState =>
      darts.reduce<ShanghaiSeatState>(
        (state, o) => applyShanghaiDart(state, o),
        {
          participantRef: "participant-1",
          sideKey: "A",
          targetIndex: 0,
          totalScore: 0,
          dartsThisVisit: [],
          status: "IN_PROGRESS",
          ...FULL_BOARD,
        },
      );
    expect(seat([on(1, "INNER_SINGLE"), on(2, "DOUBLE")])).toEqual({
      participantRef: "participant-1",
      sideKey: "A",
      targetIndex: 0,
      totalScore: 1,
      dartsThisVisit: ["INNER_SINGLE", null],
      status: "IN_PROGRESS",
      ...FULL_BOARD,
    });
    expect(
      seat([on(1, "INNER_SINGLE"), on(2, "DOUBLE"), on(1, "DOUBLE")]),
    ).toMatchObject({ targetIndex: 1, totalScore: 3, dartsThisVisit: [] });
  });
});

describe("ShanghaiEngine — three-dart visit boundary", () => {
  it("closes a visit on its third dart and opens a new turn on the fourth", () => {
    const engine = new ShanghaiEngine(config);
    for (let thrown = 0; thrown < 3; thrown++) engine.record(missObservation());
    const closed = engine.facts().turns;
    expect(closed).toHaveLength(1);
    expect(closed[0].darts).toHaveLength(3);
    expect(closed[0].completedAt).not.toBeNull();
    engine.record(missObservation());
    const reopened = engine.facts().turns;
    expect(reopened).toHaveLength(2);
    expect(reopened[1].darts).toHaveLength(1);
    expect(reopened[1].completedAt).toBeNull();
  });
});
