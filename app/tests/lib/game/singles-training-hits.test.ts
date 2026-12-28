import { describe, expect, it } from "vitest";
import {
  replayVisits,
  targetHitCategory,
  targetHitCounts,
} from "@lib/game/singles-training-hits";
import { singlesPreviewSegments } from "@lib/game/singles-training-preview";
import { ringCountReadouts } from "@lib/game/singles-training-ring-counts";
import {
  singlesSubtitle,
  singlesTargetLabel,
  singlesTrainingSeatResult,
} from "@lib/game/singles-training-results";
import type { SinglesConfigSnapshot } from "@lib/types";
import type {
  DartFact,
  SinglesTrainingSeatState,
  SinglesTrainingState,
  TurnFact,
} from "@modules/types";

const dart = (hitTargetNumber: number | null, hitZoneKey: string) =>
  ({ hitTargetNumber, hitZoneKey }) as DartFact;
const visit = (darts: DartFact[], participantRef = "p1") =>
  ({ participantRef, clientKey: "t", darts }) as TurnFact;
const config = (over: object = {}) =>
  ({
    orderMode: "LOW_TO_HIGH",
    targetOrder: [1, 2, 25],
    difficulty: "EASY",
    pointsSingle: 1,
    pointsDouble: 2,
    pointsTreble: 3,
    seats: [{ participantRef: "p1", sideKey: "A" }],
    ...over,
  }) as unknown as SinglesConfigSnapshot;
const MISS = dart(null, "MISS");
const TIMED = config({
  scoringMode: "STANDARD",
  targetSet: "WITH_BULL",
  durationType: "MINUTES",
  durationValue: 5,
});

describe("targetHitCategory", () => {
  const one = { kind: "NUMBER", number: 1 } as const;
  const bull = { kind: "BULL" } as const;
  it.each([
    [one, dart(1, "INNER_SINGLE"), "SINGLE"],
    [one, dart(1, "DOUBLE"), "DOUBLE"],
    [one, dart(1, "TREBLE"), "TREBLE"],
    [one, dart(2, "TREBLE"), null],
    [bull, dart(25, "OUTER_BULL"), "SINGLE"],
    [bull, dart(25, "INNER_BULL"), "DOUBLE"],
    [bull, MISS, null],
  ])("%o hit by %o is %s", (target, thrown, category) => {
    expect(targetHitCategory(target, thrown)).toBe(category);
  });
});

describe("targetHitCounts", () => {
  it("judges each visit against its own target", () => {
    const turns = [
      visit([dart(1, "SINGLE"), dart(2, "SINGLE"), MISS]),
      visit([dart(2, "TREBLE"), dart(2, "DOUBLE"), dart(1, "SINGLE")]),
    ];
    expect(targetHitCounts(turns, config())).toEqual({
      singles: 1,
      doubles: 1,
      trebles: 1,
      misses: 3,
    });
  });
});

describe("a timed run", () => {
  const cleared = [
    visit([dart(1, "SINGLE"), MISS, MISS]),
    visit([MISS, MISS, MISS]),
    visit([MISS, MISS, MISS]),
  ];

  it("starts over at the first target once a run ends", () => {
    const visits = replayVisits([...cleared, visit([MISS])], TIMED);
    expect(visits.map((each) => each.endsRun)).toEqual([
      false,
      false,
      true,
      false,
    ]);
    expect(visits[3].target).toEqual({ kind: "NUMBER", number: 1 });
  });

  it("counts only the run in progress", () => {
    const page = {
      $store: {
        game: {
          configSnapshot: TIMED as SinglesConfigSnapshot | null,
          turns: [...cleared, visit([dart(1, "SINGLE"), MISS])],
        },
      },
      ...ringCountReadouts({ missCount: "misses", singleCount: "singles" }),
    } as any;
    expect(page.missCount()).toBe("1");
    expect(page.singleCountFor("p1")).toBe("1");
    expect(page.singleCountFor("p2")).toBe("0");
    page.$store.game.configSnapshot = null;
    expect(page.missCount()).toBe("0");
  });
});

describe("singlesPreviewSegments", () => {
  const thrown = [visit([dart(1, "OUTER_SINGLE"), dart(1, "TREBLE"), MISS])];
  const hits = (over: object) =>
    singlesPreviewSegments(thrown, config(over), null).map(
      (segment) => segment.status,
    );

  it("marks a dart by what the scoring mode pays", () => {
    expect(hits({})).toEqual(["hit", "hit", "miss"]);
    expect(hits({ pointsTreble: 0 })).toEqual(["hit", "miss", "miss"]);
    expect(hits({ scoringMode: "ACCURACY" })).toEqual(["hit", "miss", "miss"]);
    expect(hits({ scoringMode: "ONE_EIGHTY", pointsTreble: 0 })).toEqual([
      "hit",
      "hit",
      "miss",
    ]);
  });

  it("is empty before the config loads", () => {
    expect(singlesPreviewSegments(thrown, null, null)).toEqual([
      { status: "empty" },
      { status: "empty" },
      { status: "empty" },
    ]);
  });
});

describe("singles results", () => {
  const seat = {
    participantRef: "p1",
    sideKey: "A",
    targetIndex: 2,
    totalPoints: 4,
    status: "COMPLETE",
  } as SinglesTrainingSeatState;
  const lost = { ...seat, participantRef: "p2", status: "LOST" as const };
  const ended = (seats: SinglesTrainingSeatState[], status = "COMPLETE") =>
    ({ seats, status }) as unknown as SinglesTrainingState;

  it("tallies the seat's own darts", () => {
    const turns = [
      visit([dart(1, "SINGLE"), dart(1, "DOUBLE"), MISS]),
      visit([MISS], "p2"),
    ];
    expect(
      singlesTrainingSeatResult(seat, ended([seat]), turns, config()),
    ).toMatchObject({
      points: 4,
      singles: 1,
      doubles: 1,
      trebles: 0,
      misses: 1,
      accuracy: "66.67%",
      timed: null,
      status: "COMPLETE",
    });
  });

  it("reads the survivor of an elimination as the winner", () => {
    const state = ended([seat, lost]);
    const status = (who: SinglesTrainingSeatState, from = state) =>
      singlesTrainingSeatResult(who, from, [], config()).status;
    expect(status(seat)).toBe("WON");
    expect(status(lost)).toBe("LOST");
    expect(status(seat, ended([seat], "TIE"))).toBe("TIE");
  });

  it("labels the target and the subtitle", () => {
    const run = { ended: 1, completed: 1, best: 3 };
    expect(singlesTargetLabel({ ...seat, targetIndex: 1 }, config())).toBe("2");
    expect(singlesSubtitle(config(), undefined)).toBe("LOW → HIGH");
    expect(
      singlesSubtitle(config({ orderMode: "RANDOM" }), { ...seat, runs: run }),
    ).toBe("RUN 2 · RANDOM ORDER");
  });
});
