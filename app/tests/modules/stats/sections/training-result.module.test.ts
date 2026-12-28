import { describe, expect, it } from "vitest";
import { sessionSteps } from "@modules/stats/session-steps.module";
import { trainingResultBuckets } from "@modules/stats/sections/training-result.module";
import type { DartFoldRow, DartObservation, DartZoneKey } from "@modules/types";

const CTX = {
  to: "2026-10-01T00:00:00.000Z",
  now: new Date("2026-11-01T00:00:00.000Z"),
};

const SEATS = [
  {
    participantRef: "participant-1",
    displayName: "Levi",
    sideKey: "HOME",
    participantTypeKey: "PLAYER",
  },
];

const LOW_TO_HIGH = [...Array.from({ length: 20 }, (_, i) => i + 1), 25];

const SINGLES_CONFIG = {
  seats: SEATS,
  order_mode: "LOW_TO_HIGH",
  target_order: LOW_TO_HIGH,
  difficulty: "EASY",
  scoring_mode: "STANDARD",
};

const DOUBLES_CONFIG = {
  seats: SEATS,
  mode: "EASY",
  order_mode: "LOW_TO_HIGH",
  target_order: LOW_TO_HIGH,
};

let rowSeq = 0;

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

function rowsFor(
  meta: Partial<DartFoldRow>,
  darts: readonly DartObservation[],
): DartFoldRow[] {
  return darts.map((observation) => {
    rowSeq += 1;
    return {
      sessionId: "session-1",
      gameTypeKey: "SINGLES_TRAINING",
      rulesetVersionKey: "SINGLES_V3",
      configuration: SINGLES_CONFIG,
      bucketStart: "2026-09-01T00:00:00.000Z",
      bucketEnd: "2026-10-01T00:00:00.000Z",
      turnSequence: rowSeq,
      dartNumber: 1,
      intendedTargetNumber: null,
      intendedZoneKey: null,
      ...meta,
      sessionDartCount: darts.length,
      hitTargetNumber: observation.hitTargetNumber,
      hitZoneKey: observation.hitZoneKey,
      locationX: observation.locationX,
      locationY: observation.locationY,
    };
  });
}

describe("trainingResultBuckets", () => {
  it("sums a Singles session's training points (S1 + D1 + T1 = 6)", () => {
    const rows = rowsFor({}, [
      hit(1, "OUTER_SINGLE"),
      hit(1, "DOUBLE"),
      hit(1, "TREBLE"), // target 1: 1 + 2 + 3
      miss(),
      miss(),
      miss(), // target 2: nothing
    ]);

    const { sessions, skippedSessions } = sessionSteps(rows);
    expect(skippedSessions).toBe(0);

    const [bucket] = trainingResultBuckets(sessions, CTX);

    expect(bucket!.sampleSize).toBe(1);
    expect(bucket!.metrics).toEqual({
      "SINGLES_V3|difficulty=EASY|scoring_mode=STANDARD": {
        sessions: 1,
        total: 6,
        best: 6,
      },
    });
  });

  it("counts a Doubles session's hit visits, not its darts", () => {
    const rows = rowsFor(
      {
        gameTypeKey: "DOUBLES_TRAINING",
        rulesetVersionKey: "DOUBLES_TRAINING_V1",
        configuration: DOUBLES_CONFIG,
      },
      [
        hit(1, "DOUBLE"), // D1 hit on the first dart: visit ends
        miss(),
        miss(),
        miss(), // D2 missed
        miss(),
        hit(3, "DOUBLE"), // D3 hit on the second dart
      ],
    );

    const { sessions, skippedSessions } = sessionSteps(rows);
    expect(skippedSessions).toBe(0);

    const [bucket] = trainingResultBuckets(sessions, CTX);

    expect(bucket!.metrics).toEqual({
      "DOUBLES_TRAINING_V1|difficulty=|scoring_mode=": {
        sessions: 1,
        total: 2,
        best: 2,
      },
    });
  });

  it("keeps the best and the total per config group across sessions", () => {
    const low = rowsFor({ sessionId: "low" }, [hit(1, "OUTER_SINGLE")]);
    const high = rowsFor({ sessionId: "high" }, [hit(1, "TREBLE")]);
    const hard = rowsFor(
      {
        sessionId: "hard",
        configuration: { ...SINGLES_CONFIG, difficulty: "HARD" },
      },
      [hit(1, "TREBLE")],
    );

    const { sessions } = sessionSteps([...low, ...high, ...hard]);
    const [bucket] = trainingResultBuckets(sessions, CTX);

    expect(bucket!.sampleSize).toBe(3);
    expect(bucket!.metrics).toEqual({
      "SINGLES_V3|difficulty=EASY|scoring_mode=STANDARD": {
        sessions: 2,
        total: 4,
        best: 3,
      },
      "SINGLES_V3|difficulty=HARD|scoring_mode=STANDARD": {
        sessions: 1,
        total: 3,
        best: 3,
      },
    });
  });

  it("keeps a 1-20 run and a 1-20 plus bull run in separate groups", () => {
    const numbers = Array.from({ length: 20 }, (_, i) => i + 1);
    const v4Rows = (
      sessionId: string,
      targetSet: string,
      targetOrder: number[],
    ) =>
      rowsFor(
        {
          sessionId,
          rulesetVersionKey: "SINGLES_V4",
          configuration: {
            ...SINGLES_CONFIG,
            target_set: targetSet,
            target_order: targetOrder,
          },
        },
        [hit(1, "TREBLE")],
      );

    const { sessions } = sessionSteps([
      ...v4Rows("numbers", "NUMBERS_ONLY", numbers),
      ...v4Rows("bull", "NUMBERS_AND_BULL", [...numbers, 25]),
    ]);
    const [bucket] = trainingResultBuckets(sessions, CTX);
    const group = { sessions: 1, total: 3, best: 3 };

    expect(bucket!.metrics).toEqual({
      "SINGLES_V4|difficulty=EASY|scoring_mode=STANDARD|target_set=NUMBERS_ONLY":
        group,
      "SINGLES_V4|difficulty=EASY|scoring_mode=STANDARD|target_set=NUMBERS_AND_BULL":
        group,
    });
  });
});

describe("trainingResultBuckets timed Singles", () => {
  it("reads the best run, not the run time stopped", () => {
    const { sessions } = sessionSteps(
      rowsFor(
        {
          rulesetVersionKey: "SINGLES_V5",
          configuration: {
            ...SINGLES_CONFIG,
            target_set: "NUMBERS_AND_BULL",
            difficulty: "HARD",
            duration_type: "MINUTES",
            duration_value: 10,
          },
        },
        [
          ...[hit(1, "TREBLE"), hit(1, "TREBLE"), miss()],
          ...[miss(), miss(), miss()],
          ...[hit(1, "SINGLE"), miss(), miss()],
        ],
      ),
    );
    const [bucket] = trainingResultBuckets(sessions, CTX);
    expect(bucket!.metrics).toEqual({
      "SINGLES_V5|difficulty=HARD|scoring_mode=STANDARD|target_set=NUMBERS_AND_BULL":
        { sessions: 1, total: 6, best: 6 },
    });
  });
});

describe("trainingResultBuckets bucket series", () => {
  it("returns an empty series for no sessions", () => {
    expect(trainingResultBuckets([], CTX)).toEqual([]);
  });

  it("orders buckets by start ascending and stamps closure", () => {
    const later = rowsFor(
      {
        sessionId: "later",
        bucketStart: "2026-10-01T00:00:00.000Z",
        bucketEnd: "2026-11-01T00:00:00.000Z",
      },
      [hit(1, "TREBLE")],
    );
    const earlier = rowsFor({ sessionId: "earlier" }, [hit(1, "TREBLE")]);

    const { sessions } = sessionSteps([...later, ...earlier]);
    const series = trainingResultBuckets(sessions, {
      to: "2026-11-01T00:00:00.000Z",
      now: new Date("2026-10-15T00:00:00.000Z"),
    });

    expect(
      series.map(({ start, closed, sampleSize }) => ({
        start,
        closed,
        sampleSize,
      })),
    ).toEqual([
      { start: "2026-09-01T00:00:00.000Z", closed: true, sampleSize: 1 },
      { start: "2026-10-01T00:00:00.000Z", closed: false, sampleSize: 1 },
    ]);
  });
});

describe("trainingResultBuckets — Doubles Training Hard and Challenge", () => {
  const rowsIn = (
    mode: "HARD" | "CHALLENGE",
    darts: Parameters<typeof rowsFor>[1],
  ) =>
    rowsFor(
      {
        sessionId: mode,
        gameTypeKey: "DOUBLES_TRAINING",
        rulesetVersionKey: "DOUBLES_TRAINING_V2",
        configuration: { ...DOUBLES_CONFIG, mode },
      },
      darts,
    );

  it("counts a target hit twice once, and groups by mode", () => {
    const challenge = rowsIn("CHALLENGE", [
      hit(1, "DOUBLE"),
      miss(),
      miss(),
      miss(), // D2 missed: back to D1
      hit(1, "DOUBLE"),
      hit(2, "DOUBLE"),
    ]);
    const hard = rowsIn("HARD", [
      miss(),
      miss(),
      miss(), // D1 missed: stays
      hit(1, "DOUBLE"),
    ]);

    const { sessions, skippedSessions } = sessionSteps([...challenge, ...hard]);
    expect(skippedSessions).toBe(0);
    const [bucket] = trainingResultBuckets(sessions, CTX);

    expect(bucket!.metrics).toEqual({
      "DOUBLES_TRAINING_V2|difficulty=|scoring_mode=|mode=CHALLENGE": {
        sessions: 1,
        total: 2,
        best: 2,
      },
      "DOUBLES_TRAINING_V2|difficulty=|scoring_mode=|mode=HARD": {
        sessions: 1,
        total: 1,
        best: 1,
      },
    });
  });
});

describe("trainingResultBuckets — timed Doubles Training", () => {
  it("counts every double hit, and groups by mode and minutes", () => {
    const rowsIn = (minutes: number, hits: number) =>
      rowsFor(
        {
          sessionId: `timed-${minutes}`,
          gameTypeKey: "DOUBLES_TRAINING",
          rulesetVersionKey: "DOUBLES_TRAINING_V3",
          configuration: {
            ...DOUBLES_CONFIG,
            mode: "HARD",
            duration_type: "MINUTES",
            duration_value: minutes,
          },
        },
        Array.from({ length: hits }, (_, index) =>
          index % 21 === 20
            ? hit(25, "INNER_BULL")
            : hit((index % 21) + 1, "DOUBLE"),
        ),
      );
    const { sessions, skippedSessions } = sessionSteps([
      ...rowsIn(10, 23),
      ...rowsIn(30, 5),
    ]);
    expect(skippedSessions).toBe(0);
    const [bucket] = trainingResultBuckets(sessions, CTX);
    const group = (minutes: number) =>
      `DOUBLES_TRAINING_V3|difficulty=|scoring_mode=|mode=HARD|duration_value=${minutes}`;
    expect(bucket!.metrics).toEqual({
      [group(10)]: { sessions: 1, total: 23, best: 23 },
      [group(30)]: { sessions: 1, total: 5, best: 5 },
    });
  });
});
