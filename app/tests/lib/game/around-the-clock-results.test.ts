import { describe, expect, it } from "vitest";
import {
  clockAccuracy,
  clockPreviewSegments,
  countDarts,
} from "@lib/game/around-the-clock-hits";
import { aroundTheClockHeader } from "@lib/game/around-the-clock-header";
import { aroundTheClockReadouts } from "@lib/game/around-the-clock-readouts";
import { clockSeatResult } from "@lib/game/around-the-clock-results";
import { clockResultsTitle } from "@lib/game/around-the-clock-results-title";
import {
  aroundTheClockTarget,
  clockBotTargetOf,
} from "@lib/game/around-the-clock-target";
import { initialAroundTheClockState } from "@modules/game/around-the-clock.engine.module";
import type {
  AroundTheClockEngineConfig,
  AroundTheClockResultsSnapshot,
  SeatFact,
} from "@lib/types";
import type { AroundTheClockSeatState, TurnFact } from "@modules/types";

const SEATS = [
  { participantRef: "p1", sideKey: "A", displayName: "Levi" },
  { participantRef: "p2", sideKey: "B", displayName: "Guest" },
] as SeatFact[];

const v5 = (over: object = {}) =>
  ({
    variant: "CLOCK",
    pathDirection: "LOW_TO_HIGH",
    oddsFirst: false,
    segmentRule: "ANY",
    difficulty: "EASY",
    onFail: "STEP_BACK",
    lives: null,
    durationType: "UNTIMED",
    durationValue: null,
    bedRule: null,
    course: null,
    seats: SEATS,
    ...over,
  }) as unknown as AroundTheClockEngineConfig;

const BED = v5({ variant: "THREE_IN_A_BED", bedRule: "WEDGE" });
const RALLY = v5({
  variant: "CAR_RALLY",
  course: Array.from({ length: 5 }, () => ({ number: 20, hits: 3 })),
});
const TIMED = v5({
  durationType: "MINUTES",
  durationValue: 5,
  seats: SEATS.slice(0, 1),
});

const seat = (over: Partial<AroundTheClockSeatState> = {}) => ({
  ...initialAroundTheClockState(v5()).seats[0],
  ...over,
});
const visit = (numbers: (number | null)[], participantRef = "p1") =>
  ({
    participantRef,
    clientKey: "t",
    darts: numbers.map((hitTargetNumber) => ({
      hitTargetNumber,
      hitZoneKey: hitTargetNumber === null ? "MISS" : "OUTER_SINGLE",
      locationX: null,
      locationY: null,
    })),
  }) as unknown as TurnFact;

describe("clock hits", () => {
  const turns = [visit([1, 1, 2]), visit([3, null, 5])];

  it("counts a dart as a hit only when it advanced the target", () => {
    expect(countDarts(turns)).toBe(6);
    expect(clockAccuracy(v5(), turns)).toBe("50.00%");
    expect(clockAccuracy(null, turns)).toBe("0.00%");
  });

  it("previews the last visit against the targets it was thrown at", () => {
    const statuses = clockPreviewSegments(v5(), turns, null).map(
      (segment) => segment.status,
    );
    expect(statuses).toEqual(["hit", "miss", "miss"]);
  });
});

describe("clockSeatResult", () => {
  it("shows no target for a run every seat finishes", () => {
    expect(clockSeatResult(seat(), [visit([1, null, null])], v5())).toEqual({
      laps: null,
      targetAtEnd: null,
      participantRef: "p1",
      sideKey: "A",
      turns: 1,
      accuracy: "33.33%",
      totalDarts: 3,
    });
  });

  it("shows laps and the target against the clock, the segment of a rally", () => {
    const result = clockSeatResult(
      seat({ laps: 2, targetIndex: 4 }),
      [],
      TIMED,
    );
    expect(result).toMatchObject({ laps: 2, targetAtEnd: "5" });
    expect(
      clockSeatResult(seat({ targetIndex: 5 }), [], RALLY).targetAtEnd,
    ).toBe("5 of 5");
  });

  it("says whether a seat with lives is out", () => {
    const nineLives = v5({ lives: 3 });
    expect(clockSeatResult(seat({ lives: 2 }), [], nineLives)).toMatchObject({
      lives: 2,
      out: false,
    });
    expect(
      clockSeatResult(seat({ lives: 0, status: "OUT" }), [], nineLives).out,
    ).toBe(true);
  });
});

describe("clockResultsTitle", () => {
  const title = (config: AroundTheClockEngineConfig, over: object = {}) =>
    clockResultsTitle(
      {
        status: "COMPLETE",
        winningSideKey: "A",
        seats: [{}, {}],
        ...over,
      } as unknown as AroundTheClockResultsSnapshot,
      SEATS,
      config,
    );

  it("names what decided a match", () => {
    expect(title(v5())).toBe("Levi wins — fewest darts!");
    expect(title(v5({ lives: 3 }))).toBe("Levi wins!");
    expect(title(BED)).toBe("Levi wins!");
    expect(title(v5(), { status: "TIE" })).toBe("Tie — same darts!");
    expect(title(BED, { status: "TIE" })).toBe("Tie — same tiebreak!");
    expect(title(v5(), { winningSideKey: null })).toBe("Session complete");
  });

  it("names how a solo run ended", () => {
    const solo = (row: object) => title(v5(), { seats: [row] });
    expect(solo({ out: true, targetAtEnd: "7" })).toBe("Out on 7");
    expect(solo({ laps: 2, targetAtEnd: "7" })).toBe("Time — 2 laps, on 7");
  });
});

describe("the page's readouts", () => {
  const page = (
    config: AroundTheClockEngineConfig | null,
    over: Partial<AroundTheClockSeatState> = {},
  ) =>
    ({
      ...aroundTheClockReadouts,
      ...aroundTheClockHeader,
      ...aroundTheClockTarget,
      state: () =>
        config && { activeParticipantRef: "p1", seats: [seat(over)] },
      $store: {
        game: {
          configSnapshot: config,
          turns: [visit([1, null, null]), visit([1], "p2")],
        },
      },
    }) as any;

  it("reads a seat's tiles", () => {
    const play = page(v5({ difficulty: "HARD" }), { targetIndex: 1, lives: 2 });
    expect(play.currentTargetLabel()).toBe("2");
    expect(play.turnsSoFar()).toBe("1");
    expect(play.accuracy()).toBe("33.33%");
    expect(play.livesLeft()).toBe("2");
    expect(play.hitsToGo()).toMatch(/^\d to hit$/);
    expect(play.hitsToClear()).toBe("");
  });

  it("counts a bed's darts and a rally segment's hits", () => {
    expect(page(BED).hitsToGo()).toBe("0 of 3 in bed");
    expect(page(RALLY, { hitsOnTarget: 1 }).hitsToClear()).toBe("2 to hit");
    expect(page(v5()).hitsToGo()).toBe("");
  });

  it("falls back before the config loads", () => {
    const play = page(null);
    expect(play.turnsSoFar()).toBe("0");
    expect(play.accuracy()).toBe("0.00%");
    expect(play.currentTargetNumber()).toBe("");
    expect(play.isBullVisit()).toBe(false);
    expect(play.title()).toBe("Around the Clock");
    expect(play.subtitle()).toBe("");
    expect(play.laps()).toBe(0);
  });

  it("knows a bull visit from a number", () => {
    const bull = page(v5(), { targetIndex: 20 });
    expect(bull.isBullVisit()).toBe(true);
    expect(bull.currentTargetNumber()).toBe("");
    expect(page(v5()).currentTargetNumber()).toBe("1");
    expect(page(v5()).isBullVisit()).toBe(false);
  });

  it("shows the lives or the reached row, never both", () => {
    expect(page(v5({ lives: 3 })).hasLives()).toBe(true);
    expect(page(v5({ lives: 3 })).showsReached()).toBe(false);
    expect(page(BED).showsReached()).toBe(true);
    expect(page(v5()).showsReached()).toBe(false);
  });
});

describe("clockBotTargetOf", () => {
  it("aims at the seat's target", () => {
    expect(clockBotTargetOf(seat({ targetIndex: 2 }), v5())).toEqual({
      kind: "NUMBER",
      number: 3,
    });
  });

  it("refuses a path with an outer bull", () => {
    const dragon = v5({ variant: "CHASE_THE_DRAGON" });
    const targets = Array.from({ length: 13 }, (_, targetIndex) => () => {
      return clockBotTargetOf(seat({ targetIndex }), dragon);
    });
    expect(
      targets.some((aim) => {
        try {
          aim();
          return false;
        } catch (error) {
          return String(error).includes("outer bull");
        }
      }),
    ).toBe(true);
  });
});
