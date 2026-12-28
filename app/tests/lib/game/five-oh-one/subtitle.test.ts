import { describe, expect, it } from "vitest";
import { fiveOhOneSubtitle } from "@lib/game/five-oh-one/subtitle";

const v1 = {
  startingScore: 501,
  legsToWin: 3,
  checkIn: "STRAIGHT_IN",
  checkOut: "DOUBLE_OUT",
  maxDartsPerTurn: 3,
  maxVisitScore: 180,
} as const;
const v2 = (patch = {}) =>
  ({
    startingScore: 501,
    checkIn: "STRAIGHT_IN",
    checkOut: "DOUBLE_OUT",
    maxDartsPerTurn: 3,
    maxVisitScore: 180,
    legs: { mode: "BEST_OF", count: 5 },
    sets: { mode: "FIRST_TO", count: 3 },
    winByTwo: null,
    ...patch,
  }) as any;
const rootLeg = (n: number) => ({
  clientKey: `leg-${n}`,
  stageTypeKey: "LEG" as const,
  parentClientKey: null,
  sequence: n,
});
const state = (patch = {}) =>
  ({
    activeParticipantRef: "a",
    status: "IN_PROGRESS" as const,
    winningSideKey: null,
    sides: [
      { sideKey: "A", legsWon: 0, setsWon: 2 },
      { sideKey: "B", legsWon: 0, setsWon: 1 },
    ],
    seats: [],
    sets: [],
    decidingSet: false,
    suddenDeath: false,
    ...patch,
  }) as any;

describe("fiveOhOneSubtitle", () => {
  it("V1 is unchanged", () => {
    expect(fiveOhOneSubtitle(v1, [rootLeg(1), rootLeg(2)], null)).toBe(
      "LEG 2 · FIRST TO 3",
    );
  });
  it("V2 legs only, best of", () => {
    expect(fiveOhOneSubtitle(v2({ sets: null }), [rootLeg(1)], null)).toBe(
      "LEG 1 · BEST OF 5",
    );
  });
  it("V2 sets with deciding set", () => {
    const stages = [
      {
        clientKey: "set-3",
        stageTypeKey: "SET" as const,
        parentClientKey: null,
        sequence: 3,
      },
      {
        clientKey: "set-3-leg-2",
        stageTypeKey: "LEG" as const,
        parentClientKey: "set-3",
        sequence: 2,
      },
    ] as any;
    expect(fiveOhOneSubtitle(v2(), stages, state({ decidingSet: true }))).toBe(
      "SET 3 · LEG 2 · FIRST TO 3 SETS · DECIDING SET",
    );
  });
  it("single-set format omits the deciding set flag", () => {
    const stages = [
      {
        clientKey: "set-1",
        stageTypeKey: "SET" as const,
        parentClientKey: null,
        sequence: 1,
      },
      {
        clientKey: "set-1-leg-1",
        stageTypeKey: "LEG" as const,
        parentClientKey: "set-1",
        sequence: 1,
      },
    ] as any;
    const config = v2({ sets: { mode: "FIRST_TO", count: 1 } });
    expect(
      fiveOhOneSubtitle(config, stages, state({ decidingSet: true })),
    ).toBe("SET 1 · LEG 1 · FIRST TO 1 SETS");
  });
  it("sudden death outranks deciding set", () => {
    expect(
      fiveOhOneSubtitle(
        v2({ sets: null }),
        Array.from({ length: 9 }, (_, index) => rootLeg(index + 1)),
        state({ suddenDeath: true, decidingSet: false }),
      ),
    ).toBe("LEG 9 · BEST OF 5 · SUDDEN DEATH");
  });
});

describe("fiveOhOneSubtitle for Speed 501", () => {
  const speed = v2({
    legs: null,
    sets: null,
    durationType: "MINUTES",
    durationValue: 10,
  });

  it("names the running leg and the minutes", () => {
    expect(fiveOhOneSubtitle(speed, [rootLeg(1), rootLeg(2)], state())).toBe(
      "LEG 2 · 10 MIN",
    );
  });

  it("names the race when a V3 session has no clock", () => {
    const config = v2({ durationType: null, durationValue: null });
    expect(fiveOhOneSubtitle(config, [rootLeg(1)], state())).toBe(
      "LEG 1 · FIRST TO 3 SETS",
    );
  });
});
