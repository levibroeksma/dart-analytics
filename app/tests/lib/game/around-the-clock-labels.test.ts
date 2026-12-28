import { describe, expect, it } from "vitest";
import {
  clockProgressParts,
  clockTitle,
  hasClockLives,
  showsReachedRow,
} from "@lib/game/around-the-clock-labels";
import type { AroundTheClockEngineConfig, SeatFact } from "@lib/types";
import type { AroundTheClockSeatState } from "@modules/types";

const SEATS: SeatFact[] = [
  {
    participantRef: "p1",
    displayName: "Home",
    sideKey: "HOME",
    participantTypeKey: "PLAYER",
  },
  {
    participantRef: "p2",
    displayName: "Away",
    sideKey: "AWAY",
    participantTypeKey: "GUEST",
  },
];

function v5(over: Record<string, unknown> = {}): AroundTheClockEngineConfig {
  return {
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
  } as AroundTheClockEngineConfig;
}

const V1 = { seats: SEATS } as AroundTheClockEngineConfig;
const BED = v5({ variant: "THREE_IN_A_BED", bedRule: "WEDGE" });
const RALLY = v5({
  variant: "CAR_RALLY",
  course: Array.from({ length: 5 }, () => ({ number: 20, hits: 1 })),
});

const seat = (over: Partial<AroundTheClockSeatState>) =>
  ({
    targetIndex: 0,
    laps: 0,
    status: "IN_PROGRESS",
    ...over,
  }) as AroundTheClockSeatState;

describe("clockTitle", () => {
  it.each([
    [V1, "Around the Clock"],
    [v5(), "Around the Clock"],
    [v5({ lives: 3 }), "Nine Lives"],
    [BED, "Three in a Bed"],
    [v5({ variant: "CHASE_THE_DRAGON" }), "Chase the Dragon"],
    [RALLY, "Car Rally"],
  ])("names the game a snapshot plays (%#)", (config, title) => {
    expect(clockTitle(config)).toBe(title);
  });
});

describe("hasClockLives", () => {
  it("is false for a config without the lives field and for null lives", () => {
    expect(hasClockLives(V1)).toBe(false);
    expect(hasClockLives(v5())).toBe(false);
    expect(hasClockLives(v5({ lives: 3 }))).toBe(true);
  });
});

describe("clockProgressParts", () => {
  it("shows the lap and path ends of a clock", () => {
    expect(clockProgressParts(v5(), seat({ laps: 1 }))).toEqual([
      "Lap 2",
      "1 → 20",
    ]);
  });

  it("shows the current segment of a rally, and the last one when cleared", () => {
    expect(clockProgressParts(RALLY, null)).toEqual(["Segment 1 of 5"]);
    expect(clockProgressParts(RALLY, seat({ targetIndex: 5 }))).toEqual([
      "Segment 5 of 5",
    ]);
  });

  it("shows the ends of the dragon's path without its bulls", () => {
    expect(
      clockProgressParts(v5({ variant: "CHASE_THE_DRAGON" }), null),
    ).toEqual(["T10 → T20"]);
  });

  it("shows Tiebreak once a 1v1 seat has cleared Three in a Bed", () => {
    expect(clockProgressParts(BED, seat({}))).toEqual(["1 → 20"]);
    expect(clockProgressParts(BED, seat({ status: "COMPLETE" }))).toEqual([
      "Tiebreak",
    ]);
    expect(
      clockProgressParts(
        { ...BED, seats: SEATS.slice(0, 1) } as AroundTheClockEngineConfig,
        seat({ status: "COMPLETE" }),
      ),
    ).toEqual(["1 → 20"]);
  });
});

describe("showsReachedRow", () => {
  it("is for the variants a match can end short of the path's end", () => {
    expect(showsReachedRow(V1)).toBe(false);
    expect(showsReachedRow(v5())).toBe(false);
    expect(showsReachedRow(BED)).toBe(true);
  });
});
