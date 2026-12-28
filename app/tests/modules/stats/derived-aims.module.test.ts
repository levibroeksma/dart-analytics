import { describe, expect, it } from "vitest";
import { SECTOR_ORDER } from "@lib/game/board/board-geometry.module";
import {
  applySinglesTrainingDart,
  initialSinglesTrainingState,
} from "@modules/game/singles-training.engine.module";
import { aceTargetFor } from "@modules/game/ace.engine.module";
import { zoneBucketOf } from "@modules/game/shanghai.engine.module";
import { isClockHit } from "@modules/game/around-the-clock-dart.module";
import { rulesOf } from "@modules/game/around-the-clock-rules.module";
import { aimedDarts, aimPairFor } from "@modules/stats/derived-aims.module";
import { sessionSteps } from "@modules/stats/session-steps.module";
import type { DartFoldRow, DartObservation, DartZoneKey } from "@modules/types";

const SEATS = [
  {
    participantRef: "participant-1",
    displayName: "Levi",
    sideKey: "HOME",
    participantTypeKey: "PLAYER",
  },
];

/** A 21-length `target_order` (Singles' schema) starting with `first`, containing every other of 1..20 and 25 (BULL) exactly once. */
function targetOrderStartingWith(first: number): number[] {
  const rest = Array.from({ length: 20 }, (_, i) => i + 1).filter(
    (n) => n !== first,
  );
  return [first, ...rest, 25];
}

function singlesConfig(overrides: Record<string, unknown> = {}) {
  return {
    order_mode: "RANDOM",
    target_order: targetOrderStartingWith(7),
    difficulty: "EASY",
    points_single: 1,
    points_double: 2,
    points_treble: 3,
    seats: SEATS,
    ...overrides,
  };
}

function shanghaiV1Config() {
  return { seats: SEATS };
}

function atcV2Config(overrides: Record<string, unknown> = {}) {
  return {
    path_direction: "LOW_TO_HIGH",
    odds_first: false,
    segment_rule: "ANY",
    difficulty: "EASY",
    duration_type: "UNTIMED",
    duration_value: null,
    seats: SEATS,
    ...overrides,
  };
}

let rowSeq = 0;

/**
 * One `DartFoldRow`, defaulting `turnSequence` to a fresh, ever-increasing
 * value each call so a test can build a session's darts as a flat, ordered
 * list without modelling turns/visits at all -- `sessionSteps` sorts by
 * `(turnSequence, dartNumber)` alone, so a distinct `turnSequence` per row
 * with `dartNumber: 1` is exactly as valid an order as real turn boundaries.
 */
function row(overrides: Partial<DartFoldRow>): DartFoldRow {
  rowSeq += 1;
  return {
    sessionId: "session-1",
    gameTypeKey: "SINGLES_TRAINING",
    rulesetVersionKey: "SINGLES_V1",
    configuration: singlesConfig(),
    sessionDartCount: 3,
    bucketStart: "2026-09-01T00:00:00.000Z",
    bucketEnd: "2026-10-01T00:00:00.000Z",
    turnSequence: rowSeq,
    dartNumber: 1,
    hitTargetNumber: 7,
    hitZoneKey: "OUTER_SINGLE",
    intendedTargetNumber: null,
    intendedZoneKey: null,
    locationX: 0,
    locationY: 0,
    ...overrides,
  };
}

function rowsFor(
  meta: Partial<DartFoldRow>,
  darts: readonly DartObservation[],
): DartFoldRow[] {
  return darts.map((observation) =>
    row({
      ...meta,
      sessionDartCount: darts.length,
      hitTargetNumber: observation.hitTargetNumber,
      hitZoneKey: observation.hitZoneKey,
      locationX: observation.locationX,
      locationY: observation.locationY,
    }),
  );
}

function hit(number: number, zone: DartZoneKey): DartObservation {
  return {
    hitTargetNumber: number,
    hitZoneKey: zone,
    locationX: 0,
    locationY: 0,
  };
}

function miss(): DartObservation {
  return {
    hitTargetNumber: null,
    hitZoneKey: "MISS",
    locationX: 0,
    locationY: 0,
  };
}

describe("sessionSteps + aimedDarts — Singles Training", () => {
  it("aims the first three darts at the random target_order's first number", () => {
    const rows = rowsFor(
      { gameTypeKey: "SINGLES_TRAINING", rulesetVersionKey: "SINGLES_V1" },
      [hit(7, "OUTER_SINGLE"), miss(), hit(7, "TREBLE")],
    );

    const { sessions, skippedSessions } = sessionSteps(rows);
    expect(skippedSessions).toBe(0);
    expect(sessions).toHaveLength(1);

    const darts = aimedDarts(sessions[0]!);
    expect(darts.map((d) => d.aim)).toEqual([
      "NUMBER:7",
      "NUMBER:7",
      "NUMBER:7",
    ]);
  });
});

describe("sessionSteps + aimedDarts — Shanghai", () => {
  it("aims round 2's darts (4-6) at target index 1's number", () => {
    const rows = rowsFor(
      {
        sessionId: "session-shanghai",
        gameTypeKey: "SHANGHAI",
        rulesetVersionKey: "SHANGHAI_V1",
        configuration: shanghaiV1Config(),
      },
      [
        hit(1, "INNER_SINGLE"),
        miss(),
        miss(),
        hit(2, "INNER_SINGLE"),
        miss(),
        miss(),
      ],
    );

    const { sessions, skippedSessions } = sessionSteps(rows);
    expect(skippedSessions).toBe(0);

    const darts = aimedDarts(sessions[0]!);
    expect(darts.slice(3, 6).map((d) => d.aim)).toEqual([
      "NUMBER:2",
      "NUMBER:2",
      "NUMBER:2",
    ]);
  });
});

describe("sessionSteps + aimedDarts — Shanghai V3 range", () => {
  it("aims a 13-20 session's first visit at 13 and its second at 14", () => {
    const rows = rowsFor(
      {
        sessionId: "session-shanghai-v3",
        gameTypeKey: "SHANGHAI",
        rulesetVersionKey: "SHANGHAI_V3",
        configuration: {
          seats: SEATS,
          difficulty: "NORMAL",
          range_start: 13,
          range_end: 20,
          instant_win: true,
        },
      },
      [miss(), miss(), miss(), miss(), miss(), miss()],
    );

    const { sessions, skippedSessions } = sessionSteps(rows);
    expect(skippedSessions).toBe(0);

    expect(aimedDarts(sessions[0]!).map((d) => d.aim)).toEqual([
      "NUMBER:13",
      "NUMBER:13",
      "NUMBER:13",
      "NUMBER:14",
      "NUMBER:14",
      "NUMBER:14",
    ]);
  });
});

describe("sessionSteps + aimedDarts — Shanghai V4 timed", () => {
  it("aims the next run's first visit at the range start again", () => {
    const rows = rowsFor(
      {
        sessionId: "session-shanghai-v4",
        gameTypeKey: "SHANGHAI",
        rulesetVersionKey: "SHANGHAI_V4",
        configuration: {
          seats: SEATS,
          difficulty: "NORMAL",
          range_start: 19,
          range_end: 20,
          instant_win: false,
          duration_type: "MINUTES",
          duration_value: 10,
        },
      },
      Array.from({ length: 9 }, () => miss()),
    );

    const { sessions, skippedSessions } = sessionSteps(rows);
    expect(skippedSessions).toBe(0);
    expect(
      aimedDarts(sessions[0]!)
        .map((d) => d.aim)
        .filter((_aim, index) => index % 3 === 0),
    ).toEqual(["NUMBER:19", "NUMBER:20", "NUMBER:19"]);
  });
});

describe("sessionSteps + aimedDarts — Around the Clock", () => {
  it("V1: a hit on dart 1 moves dart 2's aim from NUMBER:1 to NUMBER:2 mid-visit", () => {
    const rows = rowsFor(
      {
        sessionId: "session-atc-v1",
        gameTypeKey: "AROUND_THE_CLOCK",
        rulesetVersionKey: "AROUND_THE_CLOCK_V1",
        configuration: {},
      },
      [hit(1, "OUTER_SINGLE"), hit(2, "OUTER_SINGLE")],
    );

    const { sessions, skippedSessions } = sessionSteps(rows);
    expect(skippedSessions).toBe(0);

    const darts = aimedDarts(sessions[0]!);
    expect(darts.map((d) => d.aim)).toEqual(["NUMBER:1", "NUMBER:2"]);
  });

  it("V2 OUTER_SINGLE: aims OUTER_SINGLE:1, and an inner single on 1 is not a hit", () => {
    const rows = rowsFor(
      {
        sessionId: "session-atc-outer",
        gameTypeKey: "AROUND_THE_CLOCK",
        rulesetVersionKey: "AROUND_THE_CLOCK_V2",
        configuration: atcV2Config({ segment_rule: "OUTER_SINGLE" }),
      },
      [hit(1, "INNER_SINGLE")],
    );

    const { sessions } = sessionSteps(rows);
    const darts = aimedDarts(sessions[0]!);

    expect(darts[0]!.aim).toBe("OUTER_SINGLE:1");
    expect(darts[0]!.hit).toBe(false);
  });

  it("aims at BULL:25 once every number on the path has cleared", () => {
    const clears = Array.from({ length: 20 }, (_, i) =>
      hit(i + 1, "OUTER_SINGLE"),
    );
    const rows = rowsFor(
      {
        sessionId: "session-atc-end",
        gameTypeKey: "AROUND_THE_CLOCK",
        rulesetVersionKey: "AROUND_THE_CLOCK_V1",
        configuration: {},
      },
      [...clears, hit(25, "OUTER_BULL")],
    );

    const { sessions, skippedSessions } = sessionSteps(rows);
    expect(skippedSessions).toBe(0);

    const darts = aimedDarts(sessions[0]!);
    expect(darts[20]!.aim).toBe("BULL:25");
  });
});

/** Every ring/neighbour/bull/miss observation `isAimHit` parity is checked against, for an active number of 1. */
function parityObservations(activeNumber: number): DartObservation[] {
  const index = SECTOR_ORDER.indexOf(activeNumber);
  const n = SECTOR_ORDER.length;
  const neighbours = [
    SECTOR_ORDER[(index - 1 + n) % n]!,
    SECTOR_ORDER[(index + 1) % n]!,
  ];
  return [
    hit(activeNumber, "INNER_SINGLE"),
    hit(activeNumber, "OUTER_SINGLE"),
    hit(activeNumber, "DOUBLE"),
    hit(activeNumber, "TREBLE"),
    hit(neighbours[0]!, "OUTER_SINGLE"),
    hit(neighbours[1]!, "OUTER_SINGLE"),
    hit(25, "OUTER_BULL"),
    hit(25, "INNER_BULL"),
    miss(),
  ];
}

describe("isAimHit parity with each engine's own hit rule", () => {
  const ACTIVE_NUMBER = 1;

  it("Singles Training agrees with applySinglesTrainingDart's own hitsThisVisit delta", () => {
    const targetOrder = targetOrderStartingWith(ACTIVE_NUMBER);
    const wireConfig = singlesConfig({ target_order: targetOrder });
    const decodedConfig = {
      orderMode: "RANDOM",
      targetOrder,
      difficulty: "EASY",
      pointsSingle: 1,
      pointsDouble: 2,
      pointsTreble: 3,
      seats: SEATS,
    };

    for (const observation of parityObservations(ACTIVE_NUMBER)) {
      const rows = rowsFor(
        {
          sessionId: `session-parity-singles-${observation.hitZoneKey}-${observation.hitTargetNumber}`,
          gameTypeKey: "SINGLES_TRAINING",
          rulesetVersionKey: "SINGLES_V1",
          configuration: wireConfig,
        },
        [observation],
      );
      const { sessions } = sessionSteps(rows);
      const [derived] = aimedDarts(sessions[0]!);

      const before = initialSinglesTrainingState(decodedConfig as never)
        .seats[0]!;
      const after = applySinglesTrainingDart(
        decodedConfig as never,
        before,
        observation,
      );
      const expectedHit = after.hitsThisVisit - before.hitsThisVisit === 1;

      expect(derived!.hit).toBe(expectedHit);
    }
  });

  it("Shanghai agrees with zoneBucketOf(zone) !== null on the active number", () => {
    for (const observation of parityObservations(ACTIVE_NUMBER)) {
      const rows = rowsFor(
        {
          sessionId: `session-parity-shanghai-${observation.hitZoneKey}-${observation.hitTargetNumber}`,
          gameTypeKey: "SHANGHAI",
          rulesetVersionKey: "SHANGHAI_V1",
          configuration: shanghaiV1Config(),
        },
        [observation],
      );
      const { sessions } = sessionSteps(rows);
      const [derived] = aimedDarts(sessions[0]!);

      const expectedHit =
        observation.hitTargetNumber === ACTIVE_NUMBER &&
        zoneBucketOf(observation.hitZoneKey) !== null;

      expect(derived!.hit).toBe(expectedHit);
    }
  });

  it("Around the Clock agrees with isClockHit under the ANY segment rule", () => {
    const wireConfig = atcV2Config({ segment_rule: "ANY" });
    const decodedConfig = {
      pathDirection: "LOW_TO_HIGH",
      oddsFirst: false,
      segmentRule: "ANY",
      difficulty: "EASY",
      durationType: "UNTIMED",
      durationValue: null,
      seats: SEATS,
    };

    for (const observation of parityObservations(ACTIVE_NUMBER)) {
      const rows = rowsFor(
        {
          sessionId: `session-parity-atc-${observation.hitZoneKey}-${observation.hitTargetNumber}`,
          gameTypeKey: "AROUND_THE_CLOCK",
          rulesetVersionKey: "AROUND_THE_CLOCK_V2",
          configuration: wireConfig,
        },
        [observation],
      );
      const { sessions } = sessionSteps(rows);
      const [derived] = aimedDarts(sessions[0]!);

      const rules = rulesOf(decodedConfig as never);
      const expectedHit = isClockHit(
        rules,
        { kind: "NUMBER", number: ACTIVE_NUMBER },
        observation,
      );

      expect(derived!.hit).toBe(expectedHit);
    }
  });
});

describe("sessionSteps — synthetic seat (phase-4 decision 3)", () => {
  const darts = [
    hit(7, "OUTER_SINGLE"),
    hit(7, "OUTER_SINGLE"),
    hit(7, "OUTER_SINGLE"),
  ];

  it("folds a session the same whatever side key its stored seat carries", () => {
    const storedSeat = (sideKey: string) => [
      {
        participantRef: "participant-1",
        displayName: "Levi",
        sideKey,
        participantTypeKey: "PLAYER",
      },
    ];
    const folded = (sideKey: string) =>
      sessionSteps(
        rowsFor(
          {
            sessionId: "session-seat",
            configuration: singlesConfig({ seats: storedSeat(sideKey) }),
          },
          darts,
        ),
      );

    const home = folded("HOME");
    const solo = folded("A");

    expect(home.skippedSessions).toBe(0);
    expect(home.sessions).toHaveLength(1);
    expect(solo.sessions[0].steps).toEqual(home.sessions[0].steps);
  });
});

describe("sessionSteps — skip rules (phase-4 decision 4)", () => {
  it("skips a session whose sessionDartCount is one greater than its actual rows", () => {
    const rows = rowsFor({ sessionId: "session-count-mismatch" }, [
      hit(7, "OUTER_SINGLE"),
      hit(7, "OUTER_SINGLE"),
      hit(7, "OUTER_SINGLE"),
    ]).map((r) => ({ ...r, sessionDartCount: 4 }));

    const { sessions, skippedSessions } = sessionSteps(rows);
    expect(sessions).toEqual([]);
    expect(skippedSessions).toBe(1);
  });

  it("skips a session with a null (undecodable) snapshot", () => {
    const rows = rowsFor(
      { sessionId: "session-no-config", configuration: null },
      [hit(7, "OUTER_SINGLE")],
    );

    const { sessions, skippedSessions } = sessionSteps(rows);
    expect(sessions).toEqual([]);
    expect(skippedSessions).toBe(1);
  });

  it("skips a session whose reducer would throw on a dart fed after a terminal state", () => {
    const clears = Array.from({ length: 20 }, (_, i) =>
      hit(i + 1, "OUTER_SINGLE"),
    );
    const darts = [...clears, hit(25, "OUTER_BULL"), miss()];
    const rows = rowsFor(
      {
        sessionId: "session-atc-overrun",
        gameTypeKey: "AROUND_THE_CLOCK",
        rulesetVersionKey: "AROUND_THE_CLOCK_V1",
        configuration: {},
      },
      darts,
    );

    const { sessions, skippedSessions } = sessionSteps(rows);
    expect(sessions).toEqual([]);
    expect(skippedSessions).toBe(1);
  });

  it("does not let one skipped session suppress the rest of the batch", () => {
    const goodRows = rowsFor({ sessionId: "session-good" }, [
      hit(7, "OUTER_SINGLE"),
      hit(7, "OUTER_SINGLE"),
      hit(7, "OUTER_SINGLE"),
    ]);
    const badRows = rowsFor({ sessionId: "session-bad", configuration: null }, [
      hit(7, "OUTER_SINGLE"),
    ]);

    const { sessions, skippedSessions } = sessionSteps([
      ...badRows,
      ...goodRows,
    ]);
    expect(sessions.map((s) => s.sessionId)).toEqual(["session-good"]);
    expect(skippedSessions).toBe(1);
  });
});

describe("aimPairFor", () => {
  it("maps a TREBLE target to the TREBLE zone on its own number", () => {
    expect(
      aimPairFor("SHANGHAI", { kind: "TREBLE", number: 19 }, {} as never),
    ).toEqual({ number: 19, zone: "TREBLE" });
  });
});

describe("sessionSteps — Bob's 27 Easy", () => {
  it("folds a session past zero without skipping it or ending the seat", () => {
    const rows = rowsFor(
      {
        sessionId: "session-bobs27-easy",
        gameTypeKey: "BOBS27",
        rulesetVersionKey: "BOBS27_V2",
        configuration: {
          mode: "EASY",
          start_score: 2,
          bull_hit_value: 50,
          miss_penalty_multiplier: 1,
          seats: SEATS,
        },
      },
      Array.from({ length: 7 }, () => miss()),
    );

    const { sessions, skippedSessions } = sessionSteps(rows);
    expect(skippedSessions).toBe(0);

    const last = sessions[0]!.steps.at(-1)!.after as {
      score: number;
      status: string;
    };
    expect(last.score).toBeLessThan(0);
    expect(last.status).toBe("IN_PROGRESS");
    expect(aimedDarts(sessions[0]!)).toEqual([]);
  });
});

describe("sessionSteps — Tactics 1v1", () => {
  const darts = [hit(20, "TREBLE"), hit(20, "OUTER_SINGLE"), miss()];
  const meta = {
    sessionId: "session-tactics",
    gameTypeKey: "TACTICS",
  } as const;

  it("skips a two-seat session as it skips a V1 one, without throwing", () => {
    const duel = sessionSteps(
      rowsFor(
        {
          ...meta,
          rulesetVersionKey: "TACTICS_V2",
          configuration: {
            seats: [
              ...SEATS,
              {
                participantRef: "participant-2",
                displayName: "Guest",
                sideKey: "AWAY",
                participantTypeKey: "GUEST",
              },
            ],
          },
        },
        darts,
      ),
    );
    const solo = sessionSteps(
      rowsFor(
        {
          ...meta,
          rulesetVersionKey: "TACTICS_V1",
          configuration: { seats: SEATS },
        },
        darts,
      ),
    );
    expect(duel).toEqual(solo);
    expect(duel.sessions).toEqual([]);
    expect(duel.skippedSessions).toBe(1);
  });
});

describe("sessionSteps — Cricket 1v1", () => {
  const darts = [hit(20, "TREBLE"), hit(20, "OUTER_SINGLE"), miss()];
  const meta = {
    sessionId: "session-cricket",
    gameTypeKey: "CRICKET",
  } as const;

  it("skips a two-seat session as it skips a V1 one, without throwing", () => {
    const duel = sessionSteps(
      rowsFor(
        {
          ...meta,
          rulesetVersionKey: "CRICKET_V2",
          configuration: {
            seats: [
              ...SEATS,
              {
                participantRef: "participant-2",
                displayName: "Guest",
                sideKey: "AWAY",
                participantTypeKey: "GUEST",
              },
            ],
          },
        },
        darts,
      ),
    );
    const solo = sessionSteps(
      rowsFor(
        {
          ...meta,
          rulesetVersionKey: "CRICKET_V1",
          configuration: { seats: SEATS },
        },
        darts,
      ),
    );
    expect(duel).toEqual(solo);
    expect(duel.sessions).toEqual([]);
    expect(duel.skippedSessions).toBe(1);
  });
});

describe("sessionSteps — Nine Lives 1v1", () => {
  const darts = [
    hit(1, "OUTER_SINGLE"),
    miss(),
    miss(),
    miss(),
    miss(),
    miss(),
  ];
  const meta = {
    sessionId: "session-nine-lives",
    gameTypeKey: "AROUND_THE_CLOCK",
    rulesetVersionKey: "AROUND_THE_CLOCK_V3",
  } as const;

  it("folds the owner's darts alone, exactly as a solo session does", () => {
    const duel = sessionSteps(
      rowsFor(
        {
          ...meta,
          configuration: atcV2Config({
            lives: 3,
            seats: [
              ...SEATS,
              {
                participantRef: "participant-2",
                displayName: "Guest",
                sideKey: "AWAY",
                participantTypeKey: "GUEST",
              },
            ],
          }),
        },
        darts,
      ),
    );
    const solo = sessionSteps(
      rowsFor({ ...meta, configuration: atcV2Config({ lives: 3 }) }, darts),
    );
    expect(duel.skippedSessions).toBe(0);
    expect(duel.sessions[0]!.steps).toEqual(solo.sessions[0]!.steps);
    expect(duel.sessions[0]!.steps.length).toBe(darts.length);
  });
});

describe("sessionSteps + aimedDarts — Ace", () => {
  const meta = { gameTypeKey: "ACE" as const, rulesetVersionKey: "ACE_V1" };
  const aceConfig = (drawSeed: number) => ({
    rounds: 8,
    drawSeed,
    seats: SEATS,
  });
  const keyOf = (target: number) =>
    target === 25 ? "BULL:25" : `NUMBER:${target}`;
  const seedWithRoundZero = (wanted: (target: number) => boolean) =>
    Array.from({ length: 5000 }, (_, seed) => seed).find((seed) =>
      wanted(aceTargetFor(seed, 0)),
    )!;

  it("aims each owner visit of three darts at its round's drawn target, whatever the turnSequence gaps", () => {
    const seed = 4242;
    const turns = [1, 1, 1, 3, 3, 3, 5];
    const rows = turns.map((turnSequence, index) =>
      row({
        ...meta,
        configuration: aceConfig(seed),
        sessionDartCount: turns.length,
        turnSequence,
        dartNumber: (index % 3) + 1,
        hitTargetNumber: null,
        hitZoneKey: "MISS",
      }),
    );

    const { sessions, skippedSessions } = sessionSteps(rows);
    expect(skippedSessions).toBe(0);
    expect(aimedDarts(sessions[0]!).map((d) => d.aim)).toEqual([
      ...Array(3).fill(keyOf(aceTargetFor(seed, 0))),
      ...Array(3).fill(keyOf(aceTargetFor(seed, 1))),
      keyOf(aceTargetFor(seed, 2)),
    ]);
  });

  it("counts both bull rings as hits on a bull round", () => {
    const seed = seedWithRoundZero((target) => target === 25);
    const rows = rowsFor({ ...meta, configuration: aceConfig(seed) }, [
      hit(25, "OUTER_BULL"),
      hit(25, "INNER_BULL"),
      hit(20, "SINGLE"),
    ]);

    const darts = aimedDarts(sessionSteps(rows).sessions[0]!);
    expect(darts.map((d) => d.aim)).toEqual(["BULL:25", "BULL:25", "BULL:25"]);
    expect(darts.map((d) => d.hit)).toEqual([true, true, false]);
  });

  it("counts any ring of the round's number as a hit and a neighbour as a miss", () => {
    const seed = seedWithRoundZero((target) => target !== 25 && target < 20);
    const target = aceTargetFor(seed, 0);
    const rows = rowsFor({ ...meta, configuration: aceConfig(seed) }, [
      hit(target, "TREBLE"),
      hit(target, "DOUBLE"),
      hit(target + 1, "SINGLE"),
    ]);

    const darts = aimedDarts(sessionSteps(rows).sessions[0]!);
    expect(darts.map((d) => d.hit)).toEqual([true, true, false]);
  });

  it("skips a session whose snapshot has no draw seed", () => {
    const rows = rowsFor(
      { ...meta, configuration: { rounds: 8, seats: SEATS } },
      [miss(), miss(), miss()],
    );

    expect(sessionSteps(rows).skippedSessions).toBe(1);
  });
});

describe("sessionSteps + aimedDarts — Baseball", () => {
  const meta = {
    gameTypeKey: "BASEBALL" as const,
    rulesetVersionKey: "BASEBALL_V1",
    configuration: { seats: SEATS },
  };

  it("aims each three-dart inning at its own number", () => {
    const rows = rowsFor(meta, [
      hit(1, "SINGLE"),
      miss(),
      hit(1, "TREBLE"),
      hit(2, "DOUBLE"),
      hit(3, "SINGLE"),
      miss(),
      hit(3, "SINGLE"),
    ]);

    const { sessions, skippedSessions } = sessionSteps(rows);
    expect(skippedSessions).toBe(0);
    const darts = aimedDarts(sessions[0]!);
    expect(darts.map((d) => d.aim)).toEqual([
      ...Array(3).fill("NUMBER:1"),
      ...Array(3).fill("NUMBER:2"),
      "NUMBER:3",
    ]);
    expect(darts.map((d) => d.hit)).toEqual([
      true,
      false,
      true,
      true,
      false,
      false,
      true,
    ]);
  });

  it("counts the bull as a miss on the inning's number", () => {
    const darts = aimedDarts(
      sessionSteps(rowsFor(meta, [hit(25, "INNER_BULL")])).sessions[0]!,
    );
    expect(darts).toMatchObject([{ aim: "NUMBER:1", hit: false }]);
  });

  it("skips a session with a dart past inning 9", () => {
    const darts = Array.from({ length: 28 }, () => miss());
    expect(sessionSteps(rowsFor(meta, darts)).skippedSessions).toBe(1);
  });
});

describe("sessionSteps + aimedDarts — timed Baseball", () => {
  it("aims the second game's first inning at the 1 again", () => {
    const rows = rowsFor(
      {
        gameTypeKey: "BASEBALL",
        rulesetVersionKey: "BASEBALL_V2",
        configuration: {
          duration_type: "MINUTES",
          duration_value: 10,
          seats: SEATS,
        },
      },
      [...Array.from({ length: 27 }, () => miss()), hit(1, "SINGLE")],
    );

    const { sessions, skippedSessions } = sessionSteps(rows);
    expect(skippedSessions).toBe(0);
    expect(aimedDarts(sessions[0]!).slice(-2)).toMatchObject([
      { aim: "NUMBER:9", hit: false },
      { aim: "NUMBER:1", hit: true },
    ]);
  });
});

describe("sessionSteps — Doubles Training Hard and Challenge", () => {
  const targetsAfter = (
    mode: "HARD" | "CHALLENGE",
    darts: Parameters<typeof rowsFor>[1],
  ) => {
    const { sessions, skippedSessions } = sessionSteps(
      rowsFor(
        {
          sessionId: `session-doubles-${mode}`,
          gameTypeKey: "DOUBLES_TRAINING",
          rulesetVersionKey: "DOUBLES_TRAINING_V2",
          configuration: {
            mode,
            order_mode: "LOW_TO_HIGH",
            target_order: [
              1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19,
              20, 25,
            ],
            seats: SEATS,
          },
        },
        darts,
      ),
    );
    expect(skippedSessions).toBe(0);
    const { outcomes } = sessions[0]!.steps.at(-1)!.after as {
      outcomes: { targetIndex: number; hit: boolean }[];
    };
    return outcomes.map(({ targetIndex, hit }) => [targetIndex, hit]);
  };

  it("keeps every visit to a repeated Hard target", () => {
    expect(
      targetsAfter("HARD", [miss(), miss(), miss(), hit(1, "DOUBLE")]),
    ).toEqual([
      [0, false],
      [0, true],
    ]);
  });

  it("keeps the visit that steps a Challenge seat back", () => {
    expect(
      targetsAfter("CHALLENGE", [
        hit(1, "DOUBLE"),
        miss(),
        miss(),
        miss(),
        hit(1, "DOUBLE"),
      ]),
    ).toEqual([
      [0, true],
      [1, false],
      [0, true],
    ]);
  });
});
