import { describe, it, expect } from "vitest";
import {
  isKeypadVisitTotal,
  keypadVisitInput,
  keypadVisitRaceSpec,
  foldLastStanding,
  passToNextSeatIn,
  placedVisitSeatFields,
  stepClosesVisit,
  visitTotalSeatFields,
  VISIT_TOTAL_RULES,
  applyVisitPointsTurn,
  closingVisitDarts,
  targetRaceOutcome,
  foldPlayoffGame,
  extraRoundsOutcome,
  inExtraRounds,
  playoffStanding,
  roundsOutcome,
  roundsVisitSpec,
  visitRaceVisitOpen,
  foldVisitPoints,
} from "@modules/game/visit-points-kernel.module";
import type { VisitPointsRules } from "@modules/interfaces";
import type { TurnFact } from "@modules/types";

const dartsTurn = (scores: number[]): TurnFact =>
  ({
    completedAt: scores.length === 3 ? "t" : null,
    totalScore: scores.reduce((a, b) => a + b, 0),
    darts: scores.map((score) => ({ score })),
  }) as unknown as TurnFact;
const keypadTurn = (total: number): TurnFact =>
  ({ completedAt: "t", totalScore: total, darts: [] }) as unknown as TurnFact;

const RULES: VisitPointsRules = { dartsPerVisit: 3, points: (t) => t };
const BEATS: VisitPointsRules = {
  dartsPerVisit: 3,
  points: (t) => (t >= 65 ? 1 : 0),
};

describe("visit points kernel", () => {
  it("closes a turn that carries completedAt before its dart count (a stopped visit)", () => {
    const stopped = {
      completedAt: "t",
      totalScore: 20,
      darts: [{ score: 20 }],
    } as unknown as TurnFact;
    expect(foldVisitPoints([stopped], RULES)).toMatchObject({
      visits: 1,
      points: 20,
      dartsInVisit: 0,
    });
    expect(foldVisitPoints([dartsTurn([20])], RULES)).toMatchObject({
      visits: 0,
      dartsInVisit: 1,
    });
  });

  it("empty log is the initial seat", () => {
    expect(foldVisitPoints([], RULES)).toEqual({
      visits: 0,
      points: 0,
      lastVisitTotal: null,
      openTotal: 0,
      dartsInVisit: 0,
      dartsThrown: 0,
      voids: 0,
      busts: 0,
      scoringVisits: 0,
    });
  });

  it("the initial seat cannot be mutated through an empty fold", () => {
    expect(Object.isFrozen(foldVisitPoints([], RULES))).toBe(true);
  });

  it("a three-dart turn closes and scores its dart sum", () => {
    expect(foldVisitPoints([dartsTurn([60, 20, 5])], RULES)).toEqual({
      visits: 1,
      points: 85,
      lastVisitTotal: 85,
      openTotal: 0,
      dartsInVisit: 0,
      dartsThrown: 3,
      voids: 0,
      busts: 0,
      scoringVisits: 1,
    });
  });

  it("a short turn stays open and scores nothing yet", () => {
    expect(
      foldVisitPoints([dartsTurn([60, 20, 5]), dartsTurn([57, 3])], RULES),
    ).toEqual({
      visits: 1,
      points: 85,
      lastVisitTotal: 85,
      openTotal: 60,
      dartsInVisit: 2,
      dartsThrown: 5,
      voids: 0,
      busts: 0,
      scoringVisits: 1,
    });
  });

  it("a dartless turn closes on its stored totalScore", () => {
    expect(foldVisitPoints([keypadTurn(100)], RULES)).toMatchObject({
      visits: 1,
      points: 100,
      lastVisitTotal: 100,
      dartsThrown: 0,
    });
  });

  it("points come from the rules", () => {
    expect(
      foldVisitPoints(
        [dartsTurn([20, 20, 25]), dartsTurn([20, 20, 24])],
        BEATS,
      ),
    ).toMatchObject({ visits: 2, points: 1, lastVisitTotal: 64 });
  });

  it("open turn after close is reopened", () => {
    const seat = foldVisitPoints([dartsTurn([60, 20, 5])], RULES);
    expect(applyVisitPointsTurn(seat, dartsTurn([60, 1]), RULES)).toMatchObject(
      { visits: 1, openTotal: 61, dartsInVisit: 2 },
    );
  });

  describe("voids and goal", () => {
    const FIVES: VisitPointsRules = {
      dartsPerVisit: 3,
      points: (t) => (t % 5 === 0 ? t / 5 : 0),
      voids: (darts) => darts.some((dart) => dart.score === 0),
      goal: 51,
    };
    const visit = (scores: number[]) => dartsTurn(scores);
    const atPoints = (points: number) =>
      Array.from({ length: points }, () => visit([1, 2, 2]));

    it("a void visit books nothing but keeps its total", () => {
      expect(foldVisitPoints([visit([20, 25, 0])], FIVES)).toMatchObject({
        visits: 1,
        points: 0,
        lastVisitTotal: 45,
        voids: 1,
        busts: 0,
        scoringVisits: 0,
      });
    });

    it("the same total on the board scores its points", () => {
      expect(foldVisitPoints([visit([20, 20, 5])], FIVES)).toMatchObject({
        points: 9,
        voids: 0,
        scoringVisits: 1,
      });
    });

    it("a visit past the goal busts and the points stay", () => {
      const seat = foldVisitPoints(
        [...atPoints(50), visit([5, 10, 10])],
        FIVES,
      );
      expect(seat).toMatchObject({ points: 50, busts: 1, voids: 0 });
      expect(seat.scoringVisits).toBe(50);
    });

    it("a visit that reaches the goal exactly scores", () => {
      expect(
        foldVisitPoints([...atPoints(50), visit([1, 2, 2])], FIVES),
      ).toMatchObject({ points: 51, busts: 0, scoringVisits: 51 });
    });

    it("a non-divisible total is a plain zero, neither void nor bust", () => {
      expect(foldVisitPoints([visit([20, 20, 3])], FIVES)).toMatchObject({
        visits: 1,
        points: 0,
        voids: 0,
        busts: 0,
        scoringVisits: 0,
      });
    });

    it("an open visit moves no counter", () => {
      expect(foldVisitPoints([visit([0, 0])], FIVES)).toMatchObject({
        visits: 0,
        voids: 0,
        busts: 0,
        scoringVisits: 0,
        dartsInVisit: 2,
      });
    });

    it("a keypad visit is never void", () => {
      expect(foldVisitPoints([keypadTurn(0)], FIVES)).toMatchObject({
        voids: 0,
      });
    });

    it("without voids or goal the counters stay zero", () => {
      expect(
        foldVisitPoints([visit([0, 0, 0]), visit([60, 60, 60])], RULES),
      ).toMatchObject({ points: 180, voids: 0, busts: 0 });
    });
  });
  describe("visitPoints", () => {
    const PER_VISIT: VisitPointsRules = {
      dartsPerVisit: 3,
      visitPoints: (darts, visitIndex) =>
        darts.filter((dart) => dart.hitTargetNumber === visitIndex + 1).length,
    };
    const hit = (numbers: (number | null)[]): TurnFact =>
      ({
        completedAt: numbers.length === 3 ? "t" : null,
        totalScore: 0,
        darts: numbers.map((hitTargetNumber) => ({
          score: 0,
          hitTargetNumber,
        })),
      }) as unknown as TurnFact;

    it("scores a closed visit from its darts and its zero-based index", () => {
      expect(
        foldVisitPoints([hit([1, 1, 5]), hit([2, 1, 2])], PER_VISIT),
      ).toMatchObject({ visits: 2, points: 4, scoringVisits: 2 });
    });

    it("a visit scoring zero is not a scoring visit", () => {
      expect(foldVisitPoints([hit([9, 9, 9])], PER_VISIT)).toMatchObject({
        visits: 1,
        points: 0,
        scoringVisits: 0,
      });
    });

    it("an open visit books nothing and does not advance the index", () => {
      expect(
        foldVisitPoints([hit([1, 1, 5]), hit([2, 2])], PER_VISIT),
      ).toMatchObject({ visits: 1, points: 2, dartsInVisit: 2 });
    });

    it("voids and goal still apply to the visit's points", () => {
      const rules: VisitPointsRules = {
        ...PER_VISIT,
        goal: 2,
        voids: (darts) => darts.some((dart) => dart.hitTargetNumber === null),
      };
      expect(
        foldVisitPoints([hit([1, 1, null]), hit([2, 2, 2])], rules),
      ).toMatchObject({ points: 0, voids: 1, busts: 1 });
    });
  });

  describe("closingVisitDarts", () => {
    const observation = {
      hitTargetNumber: 20,
      hitZoneKey: "TREBLE" as const,
      locationX: null,
      locationY: null,
    };

    it("is null without an open turn or when the turn is not one dart short", () => {
      expect(closingVisitDarts(null, observation, 3)).toBeNull();
      expect(closingVisitDarts(dartsTurn([5]), observation, 3)).toBeNull();
      expect(
        closingVisitDarts(dartsTurn([5, 5, 5]), observation, 3),
      ).toBeNull();
    });

    it("appends the observation, scored on the board, to the open darts", () => {
      const darts = closingVisitDarts(dartsTurn([5, 7]), observation, 3);
      expect(darts?.map((dart) => dart.score)).toEqual([5, 7, 60]);
      expect(darts?.[2]).toMatchObject({
        hitTargetNumber: 20,
        hitZoneKey: "TREBLE",
      });
    });
  });

  describe("visit race helpers", () => {
    const state = (status: string) => ({
      status,
      activeParticipantRef: "p2",
      seats: [
        { participantRef: "p1", total: 10 },
        { participantRef: "p2", total: 40 },
      ],
    });
    it("visitRaceVisitOpen closes at the dart count or when the game ends", () => {
      const open = visitRaceVisitOpen(3);
      expect(open(dartsTurn([1, 2]), state("IN_PROGRESS"))).toBe(true);
      expect(open(dartsTurn([1, 2, 3]), state("IN_PROGRESS"))).toBe(false);
      expect(open(dartsTurn([1]), state("COMPLETE"))).toBe(false);
    });
  });
});

describe("targetRaceOutcome", () => {
  const seatFacts = [
    { participantRef: "p1", sideKey: "A" },
    { participantRef: "p2", sideKey: "B" },
  ] as never;
  const seat = (participantRef: string, sideKey: string, total: number) => ({
    participantRef,
    sideKey,
    total,
  });
  const noFacts = { stages: [], turns: [] };

  it("keeps the rota's seat up while no seat is on the target", () => {
    const seats = [seat("p1", "A", 40), seat("p2", "B", 50)];
    expect(targetRaceOutcome(seats, 51, noFacts, seatFacts)).toEqual({
      activeParticipantRef: "p1",
      status: "IN_PROGRESS",
      winningSideKey: null,
      seats,
    });
  });

  it("hands the win and the turn to the seat on or past the target", () => {
    const seats = [seat("p1", "A", 40), seat("p2", "B", 51)];
    expect(targetRaceOutcome(seats, 51, noFacts, seatFacts)).toMatchObject({
      activeParticipantRef: "p2",
      status: "COMPLETE",
      winningSideKey: "B",
    });
    expect(
      targetRaceOutcome([seats[0], seat("p2", "B", 60)], 51, noFacts, seatFacts)
        .winningSideKey,
    ).toBe("B");
  });
});

describe("roundsOutcome", () => {
  const seatFacts = [
    { participantRef: "p1", sideKey: "A" },
    { participantRef: "p2", sideKey: "B" },
  ] as never;
  const seat = (participantRef: string, sideKey: string, visits: number) => ({
    participantRef,
    sideKey,
    visits,
    points: participantRef === "p1" ? 6 : 3,
  });
  const noFacts = { stages: [], turns: [] };

  it("stays in progress until every seat has thrown its rounds", () => {
    expect(
      roundsOutcome(
        [seat("p1", "A", 5), seat("p2", "B", 4)],
        noFacts,
        seatFacts,
        5,
        (s) => s.points,
      ),
    ).toMatchObject({ status: "IN_PROGRESS", winningSideKey: null });
  });

  it("gives the highest metric the win, equal highest a TIE", () => {
    const done = [seat("p1", "A", 5), seat("p2", "B", 5)];
    expect(
      roundsOutcome(done, noFacts, seatFacts, 5, (s) => s.points),
    ).toMatchObject({ status: "COMPLETE", winningSideKey: "A" });
    expect(roundsOutcome(done, noFacts, seatFacts, 5, () => 0)).toMatchObject({
      status: "TIE",
      winningSideKey: null,
    });
  });
});

describe("roundsVisitSpec", () => {
  const spec = roundsVisitSpec<
    { rounds: number },
    {
      status: string;
      activeParticipantRef: string;
      seats: { participantRef: string; sideKey: string; visits: number }[];
    }
  >(3);
  const state = (status: string, visits: [number, number]) => ({
    status,
    activeParticipantRef: "p2",
    seats: [
      { participantRef: "p1", sideKey: "A", visits: visits[0] },
      { participantRef: "p2", sideKey: "B", visits: visits[1] },
    ],
  });
  const open = (darts: number) =>
    ({ completedAt: null, darts: Array(darts).fill({}) }) as never;
  const config = { rounds: 5 };

  it("refuses darts once the game has ended", () => {
    expect(spec.refusal(state("IN_PROGRESS", [0, 0]), config)).toBeNull();
    expect(spec.refusal(state("TIE", [5, 5]), config)).toMatch(
      /game has ended/,
    );
  });

  it("keeps a visit open below its dart count while the game is live", () => {
    expect(
      spec.isVisitOpen(open(2), state("IN_PROGRESS", [0, 0]), config),
    ).toBe(true);
    expect(
      spec.isVisitOpen(open(3), state("IN_PROGRESS", [0, 0]), config),
    ).toBe(false);
  });
});

describe("playoffStanding", () => {
  const seats = (
    visits: number[],
    totals: number[],
    playoff: number[][] = [],
  ) => ({
    visits,
    totals,
    playoff: (seat: number, round: number) => playoff[seat][round],
  });

  it("waits until every seat has thrown its regular visits", () => {
    expect(playoffStanding(seats([3, 2], [9, 9]), 3, "HIGHEST")).toEqual({
      status: "IN_PROGRESS",
      winner: null,
      needs: [3, 3],
    });
  });

  it("names the single best total, in either direction", () => {
    expect(playoffStanding(seats([3, 3], [9, 12]), 3, "HIGHEST").winner).toBe(
      1,
    );
    expect(playoffStanding(seats([3, 3], [9, 12]), 3, "LOWEST").winner).toBe(0);
  });

  it("owes tied seats one more visit a round until one is best", () => {
    expect(
      playoffStanding(seats([3, 3, 3], [9, 9, 4]), 3, "HIGHEST").needs,
    ).toEqual([4, 4, 3]);
    expect(
      playoffStanding(seats([4, 4], [9, 9], [[5], [5]]), 3, "HIGHEST").needs,
    ).toEqual([5, 5]);
    expect(
      playoffStanding(
        seats(
          [5, 5],
          [9, 9],
          [
            [5, 2],
            [5, 8],
          ],
        ),
        3,
        "HIGHEST",
      ),
    ).toEqual({ status: "COMPLETE", winner: 1, needs: [3, 3] });
  });
});

describe("foldPlayoffGame", () => {
  const seats = [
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
  const turn = (participantRef: string) =>
    ({ participantRef, completedAt: "t", darts: [] }) as unknown as TurnFact;
  const fold = (turns: TurnFact[], totals: number[]) =>
    foldPlayoffGame<{
      participantRef: string;
      sideKey: string;
      visits: number;
    }>(
      { stages: [], turns },
      seats,
      (own) => ({ visits: own.length }),
      (folded) =>
        playoffStanding(
          {
            visits: folded.map((seat) => seat.visits),
            totals,
            playoff: () => 0,
          },
          1,
          "HIGHEST",
        ),
      1,
    );

  it("folds each seat's own turns and hands the turn to the seat still owed one", () => {
    expect(fold([turn("p1")], [5, 5])).toMatchObject({
      activeParticipantRef: "p2",
      status: "IN_PROGRESS",
      playoff: false,
      seats: [{ visits: 1 }, { visits: 0 }],
    });
  });

  it("stamps every folded seat with its own participant and side", () => {
    const { seats: folded } = fold([turn("p2")], [5, 5]);
    expect(
      folded.map(({ participantRef, sideKey }) => [participantRef, sideKey]),
    ).toEqual([
      ["p1", "A"],
      ["p2", "B"],
    ]);
  });

  it("names the winner's side, and flags a playoff once one is owed", () => {
    expect(fold([turn("p1"), turn("p2")], [5, 9]).winningSideKey).toBe("B");
    expect(fold([turn("p1"), turn("p2")], [5, 5]).playoff).toBe(true);
  });
});

describe("keypadVisitInput", () => {
  const { visitInput } = keypadVisitInput<
    unknown,
    {
      status: string;
      activeParticipantRef: string;
    }
  >(180);
  const live = { status: "IN_PROGRESS", activeParticipantRef: "p1" };

  it("takes a number as one whole visit of that total", () => {
    expect(visitInput!.isVisit(60)).toBe(true);
    expect(visitInput!.total(live as never, 60)).toBe(60);
    expect(visitInput!.refusal(live as never, 60, null, null)).toBeNull();
  });

  it("refuses once the game ends, during an open board visit, or out of range", () => {
    expect(
      visitInput!.refusal(
        { ...live, status: "COMPLETE" } as never,
        60,
        null,
        null,
      ),
    ).toMatch(/ended/);
    expect(
      visitInput!.refusal(live as never, 60, null, {} as TurnFact),
    ).toMatch(/open visit/);
    expect(visitInput!.refusal(live as never, 181, null, null)).toMatch(
      /between 0 and 180/,
    );
    expect(isKeypadVisitTotal(2.5, 180)).toBe(false);
  });
});

describe("keypadVisitRaceSpec", () => {
  type RaceState = {
    status: string;
    activeParticipantRef: string;
    seats: { participantRef: string; total: number }[];
  };
  const live: RaceState = {
    status: "IN_PROGRESS",
    activeParticipantRef: "p1",
    seats: [{ participantRef: "p1", total: 0 }],
  };
  const spec = keypadVisitRaceSpec({
    rulesetVersionKey: "KNOCKOUT_V1",
    fold: () => live,
    maxVisit: 180,
    visitEndsGame: (_state: RaceState, total: number) => total === 99,
  });
  const dart = (score: number) =>
    ({ score, hitZoneKey: "SINGLE", hitTargetNumber: score }) as never;
  const openTurn = (scores: number[]) =>
    ({ darts: scores.map((score) => ({ score })), completedAt: null }) as never;

  it("is a SHARED keypad-or-board race over three-dart visits", () => {
    expect(spec).toMatchObject({
      stageOwnership: "SHARED",
      coordinateCapture: true,
      liveTotal: true,
    });
    expect(spec.refusal(live, null as never)).toBeNull();
    expect(
      spec.refusal({ ...live, status: "COMPLETE" }, null as never),
    ).toMatch(/ended/);
  });

  it("asks visitEndsGame about a keypad total only while no board visit is open", () => {
    expect(spec.wouldComplete!(live, 99, null, null)).toBe(true);
    expect(spec.wouldComplete!(live, 98, null, null)).toBe(false);
    expect(spec.wouldComplete!(live, 181, null, null)).toBe(false);
    expect(spec.wouldComplete!(live, 99, null, openTurn([33]))).toBe(false);
  });

  it("asks it about the board visit's sum only on the closing dart", () => {
    expect(spec.wouldComplete!(live, dart(33), null, openTurn([33, 33]))).toBe(
      true,
    );
    expect(spec.wouldComplete!(live, dart(33), null, openTurn([33]))).toBe(
      false,
    );
  });
});

describe("stepClosesVisit and visitTotalSeatFields", () => {
  const keypad = (total: number) =>
    ({ darts: [], totalScore: total, completedAt: "now" }) as never;

  it("steps a tally's kernel seat and says when a visit closed", () => {
    const tally = { kernel: foldVisitPoints([], VISIT_TOTAL_RULES) };
    expect(stepClosesVisit(tally, keypad(60), VISIT_TOTAL_RULES)).toBe(true);
    expect(visitTotalSeatFields(tally.kernel)).toEqual({
      total: 60,
      visits: 1,
      openTotal: 0,
      dartsInVisit: 0,
    });
    const open = {
      darts: [{ score: 20 }],
      totalScore: 20,
      completedAt: null,
    } as never;
    expect(stepClosesVisit(tally, open, VISIT_TOTAL_RULES)).toBe(false);
    expect(visitTotalSeatFields(tally.kernel)).toMatchObject({
      openTotal: 20,
      dartsInVisit: 1,
    });
  });
});

describe("placedVisitSeatFields", () => {
  const keypad = (total: number) =>
    ({ darts: [], totalScore: total, completedAt: "now" }) as never;
  const seat = { participantRef: "b", sideKey: "B" };

  it("carries the kernel fields, highest and last judgement of a seat still in", () => {
    const tally = {
      kernel: foldVisitPoints([keypad(60), keypad(40)], VISIT_TOTAL_RULES),
      highest: 60,
      last: "MISS",
    };
    expect(placedVisitSeatFields(seat, tally, ["a", "b", "c"], [])).toEqual({
      participantRef: "b",
      sideKey: "B",
      total: 100,
      visits: 2,
      openTotal: 0,
      dartsInVisit: 0,
      lastVisitTotal: 40,
      highest: 60,
      last: "MISS",
      out: false,
      outPlace: null,
    });
  });

  it("places a seat out in reverse order of going out", () => {
    const tally = {
      kernel: foldVisitPoints([], VISIT_TOTAL_RULES),
      highest: 0,
      last: null,
    };
    const order = ["a", "b", "c"];
    expect(placedVisitSeatFields(seat, tally, order, ["b"])).toMatchObject({
      out: true,
      outPlace: 3,
    });
    expect(placedVisitSeatFields(seat, tally, order, ["a", "b"])).toMatchObject(
      { outPlace: 2 },
    );
  });
});

describe("passToNextSeatIn", () => {
  it("passes to the next seat still in and counts a round on the wrap", () => {
    const walk = { target: 60, active: "b", round: 1, outOrder: ["c"] };
    passToNextSeatIn(walk, "b", ["a", "b", "c"]);
    expect(walk).toMatchObject({ active: "a", round: 2 });
    passToNextSeatIn(walk, "a", ["a", "b", "c"]);
    expect(walk).toMatchObject({ active: "b", round: 2 });
  });
});

describe("foldLastStanding", () => {
  const seats = [
    { participantRef: "a", sideKey: "A" },
    { participantRef: "b", sideKey: "B" },
  ];
  const turn = (participantRef: string, total: number | null) =>
    ({
      participantRef,
      darts: total === null ? [{ score: 20 }] : [],
      totalScore: total ?? 20,
      completedAt: total === null ? null : "now",
    }) as never;
  type Tally = {
    kernel: ReturnType<typeof foldVisitPoints>;
    highest: number;
    last: string | null;
    fails: number;
  };
  type Walk = Parameters<typeof passToNextSeatIn>[0];
  const rules = {
    freshTally: (): Tally => ({
      kernel: foldVisitPoints([], VISIT_TOTAL_RULES),
      highest: 0,
      last: null as string | null,
      fails: 0,
    }),
    walk: {},
    step(walk: Walk, ref: string, tally: Tally, order: readonly string[]) {
      const total = tally.kernel.lastVisitTotal ?? 0;
      tally.highest = Math.max(tally.highest, total);
      tally.last = walk.target !== null && total < walk.target ? "FAIL" : "OK";
      if (tally.last === "FAIL") tally.fails += 1;
      else walk.target = total;
      if (tally.fails > 0) walk.outOrder.push(ref);
      passToNextSeatIn(walk, ref, order);
    },
    seatExtras: (tally: Tally) => ({ fails: tally.fails }),
  };

  it("walks closed visits through the step and keeps the game going", () => {
    const state = foldLastStanding(
      { turns: [turn("a", 60)] } as never,
      seats,
      rules,
    );
    expect(state).toMatchObject({
      status: "IN_PROGRESS",
      activeParticipantRef: "b",
      target: 60,
      round: 1,
      outOrder: [],
    });
    expect(state.seats[0]).toMatchObject({ highest: 60, last: "OK", fails: 0 });
    expect(state).not.toHaveProperty("active");
  });

  it("keeps an open turn's thrower active", () => {
    const state = foldLastStanding(
      { turns: [turn("a", 60), turn("b", null)] } as never,
      seats,
      rules,
    );
    expect(state.activeParticipantRef).toBe("b");
  });

  it("ends when one seat is left and places the seat out", () => {
    const state = foldLastStanding(
      { turns: [turn("a", 60), turn("b", 40)] } as never,
      seats,
      rules,
    );
    expect(state).toMatchObject({
      status: "COMPLETE",
      winningSideKey: "A",
      activeParticipantRef: "a",
    });
    expect(state.seats[1]).toMatchObject({ out: true, outPlace: 2, fails: 1 });
  });
});

describe("extraRoundsOutcome", () => {
  const seatFacts = [
    { participantRef: "p1", sideKey: "A" },
    { participantRef: "p2", sideKey: "B" },
  ] as never;
  const outcomeOf = (first: number[], second: number[]) => {
    const seats = [first, second].map((points, index) => ({
      participantRef: `p${index + 1}`,
      sideKey: "AB"[index],
      visits: points.length,
      points,
    }));
    const turns = Array.from(
      { length: first.length + second.length },
      (_, index) => ({
        participantRef: `p${(index % 2) + 1}`,
        completedAt: "x",
      }),
    ) as never;
    return extraRoundsOutcome(
      seats,
      { stages: [], turns },
      seatFacts,
      2,
      (seat) => seat.points,
    );
  };

  it("wins outright on the better regular total", () => {
    expect(outcomeOf([3, 1], [2, 1])).toEqual({
      activeParticipantRef: "p1",
      status: "COMPLETE",
      winningSideKey: "A",
    });
  });

  it("gives level seats one more visit each until one is best", () => {
    expect(outcomeOf([3, 0], [1, 2]).status).toBe("IN_PROGRESS");
    expect(outcomeOf([3, 0, 2], [1, 2])).toMatchObject({
      status: "IN_PROGRESS",
      activeParticipantRef: "p2",
    });
    expect(outcomeOf([3, 0, 2], [1, 2, 2]).status).toBe("IN_PROGRESS");
    expect(outcomeOf([3, 0, 2, 0], [1, 2, 2, 1])).toMatchObject({
      status: "COMPLETE",
      winningSideKey: "B",
    });
  });

  it("knows the extra rounds from the regular ones and from a finished game", () => {
    const at = (status: string, ...visits: number[]) =>
      inExtraRounds({ status, seats: visits.map((v) => ({ visits: v })) }, 2);
    expect(at("IN_PROGRESS", 2, 1)).toBe(false);
    expect(at("IN_PROGRESS", 2, 2)).toBe(true);
    expect(at("IN_PROGRESS", 3, 2)).toBe(true);
    expect(at("COMPLETE", 3, 3)).toBe(false);
  });
});

describe("a game's own bust", () => {
  it("books nothing and counts a bust when `busts` marks the visit", () => {
    const rules = {
      dartsPerVisit: 3,
      points: (total: number) => total,
      busts: (reached: number) => reached === 50,
    };
    const visitOf = (score: number) =>
      ({ darts: Array(3).fill({ score }), totalScore: score * 3 }) as never;
    const kernel = foldVisitPoints([visitOf(10), visitOf(20)], {
      ...rules,
      busts: (reached) => reached === 90,
    });
    expect(kernel).toMatchObject({ points: 30, busts: 1, visits: 2 });
    expect(foldVisitPoints([visitOf(10)], rules).busts).toBe(0);
  });
});
