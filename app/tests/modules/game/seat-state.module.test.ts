import { describe, it, expect } from "vitest";
import {
  activeSeatState,
  completedByIndex,
  durationSeatComplete,
  foldEachSeat,
  foldSeatSteps,
  foldSeatStates,
  lastStandingOutcome,
  nextSeatIn,
  otherSeatsComplete,
  seatedRefusal,
  seatStateOf,
  toObservation,
  seatVisitOpen,
  perSeatRaceSpec,
} from "@modules/game/seat-state.module";
import type { SeatFact } from "@lib/types";
import type {
  DartFact,
  DartObservation,
  SeatState,
  TurnFact,
} from "@modules/types";

function seat(participantRef: string, sideKey: string): SeatFact {
  return {
    participantRef,
    displayName: participantRef,
    sideKey,
    participantTypeKey: "PLAYER",
  };
}

function dart(score: number): DartFact {
  return {
    sequence: 1,
    intendedTargetNumber: null,
    intendedZoneKey: null,
    hitTargetNumber: 20,
    hitZoneKey: "SINGLE",
    score,
    locationX: null,
    locationY: null,
  };
}

function turn(participantRef: string, darts: DartFact[]): TurnFact {
  return {
    clientKey: `turn-${participantRef}-${darts.length}`,
    stageClientKey: "block-1",
    participantRef,
    sequence: 1,
    completedAt: null,
    totalScore: 0,
    darts,
  };
}

type Progress = { participantRef: string; sideKey: string; total: number };

const seats = [seat("p1", "A"), seat("p2", "B")];

function initialProgress(from: SeatFact): Progress {
  return {
    participantRef: from.participantRef,
    sideKey: from.sideKey,
    total: 0,
  };
}

function addScore(state: Progress, observation: DartObservation): Progress {
  return {
    ...state,
    total: state.total + (observation.hitZoneKey === "MISS" ? 0 : 1),
  };
}

describe("foldSeatStates", () => {
  it("replays each seat through only its own turns", () => {
    const turns = [
      turn("p1", [dart(20), dart(20)]),
      turn("p2", [dart(20)]),
      turn("p1", [dart(20)]),
    ];

    expect(foldSeatStates(turns, seats, initialProgress, addScore)).toEqual([
      { participantRef: "p1", sideKey: "A", total: 3 },
      { participantRef: "p2", sideKey: "B", total: 1 },
    ]);
  });

  it("returns the starting shape for a seat that has thrown nothing", () => {
    expect(foldSeatStates([], seats, initialProgress, addScore)).toEqual([
      { participantRef: "p1", sideKey: "A", total: 0 },
      { participantRef: "p2", sideKey: "B", total: 0 },
    ]);
  });

  it("hands the reducer the dart's own observation fields", () => {
    const seen: DartObservation[] = [];
    const miss: DartFact = {
      sequence: 1,
      intendedTargetNumber: null,
      intendedZoneKey: null,
      hitTargetNumber: null,
      hitZoneKey: "MISS",
      score: 0,
      locationX: 1,
      locationY: 2,
    };

    foldSeatStates(
      [turn("p1", [miss])],
      [seats[0]],
      initialProgress,
      (state, observation) => {
        seen.push(observation);
        return state;
      },
    );

    expect(seen).toEqual([
      {
        hitTargetNumber: null,
        hitZoneKey: "MISS",
        locationX: 1,
        locationY: 2,
      },
    ]);
  });
});

describe("foldSeatSteps", () => {
  const darts: DartObservation[] = [
    {
      hitTargetNumber: 20,
      hitZoneKey: "SINGLE",
      locationX: null,
      locationY: null,
    },
    {
      hitTargetNumber: 20,
      hitZoneKey: "SINGLE",
      locationX: null,
      locationY: null,
    },
    {
      hitTargetNumber: 20,
      hitZoneKey: "SINGLE",
      locationX: null,
      locationY: null,
    },
  ];

  it("returns exactly one step per dart", () => {
    const steps = foldSeatSteps(darts, initialProgress(seats[0]), addScore);
    expect(steps).toHaveLength(3);
  });

  it("chains each step's after into the next step's before", () => {
    const steps = foldSeatSteps(darts, initialProgress(seats[0]), addScore);
    expect(steps[0].after).toEqual(steps[1].before);
    expect(steps[1].after).toEqual(steps[2].before);
  });

  it("carries the dart's own observation on each step", () => {
    const steps = foldSeatSteps(darts, initialProgress(seats[0]), addScore);
    expect(steps.map((step) => step.observation)).toEqual(darts);
  });

  it("returns an empty array for no darts", () => {
    expect(foldSeatSteps([], initialProgress(seats[0]), addScore)).toEqual([]);
  });

  it("the last step's after equals foldSeatStates' own single-seat result over an equivalent turn", () => {
    const steps = foldSeatSteps(darts, initialProgress(seats[0]), addScore);
    const [folded] = foldSeatStates(
      [turn("p1", [dart(20), dart(20), dart(20)])],
      [seats[0]],
      initialProgress,
      addScore,
    );
    expect(steps.at(-1)!.after).toEqual(folded);
  });
});

describe("activeSeatState", () => {
  it("returns the seat the state names as active", () => {
    const state = {
      activeParticipantRef: "p2",
      seats: [
        { participantRef: "p1", sideKey: "A" },
        { participantRef: "p2", sideKey: "B" },
      ],
    };

    expect(activeSeatState(state).participantRef).toBe("p2");
  });

  it("returns the only seat of a solo session", () => {
    const state = {
      activeParticipantRef: "p1",
      seats: [{ participantRef: "p1", sideKey: "A" }],
    };

    expect(activeSeatState(state).sideKey).toBe("A");
  });
});

describe("durationSeatComplete", () => {
  it("ends a ROUNDS seat once it reaches its budget", () => {
    const rounds = { durationType: "ROUNDS", durationValue: 5 };

    expect(durationSeatComplete(rounds, 4, false)).toBe(false);
    expect(durationSeatComplete(rounds, 5, false)).toBe(true);
    expect(durationSeatComplete(rounds, 6, false)).toBe(true);
  });

  it("ends a MINUTES seat only once the timer expired AND it has played", () => {
    const minutes = { durationType: "MINUTES", durationValue: 5 };

    expect(durationSeatComplete(minutes, 3, false)).toBe(false);
    expect(durationSeatComplete(minutes, 0, true)).toBe(false);
    expect(durationSeatComplete(minutes, 1, true)).toBe(true);
  });
});

describe("completedByIndex", () => {
  const progress = [
    { participantRef: "p1", sideKey: "A" },
    { participantRef: "p2", sideKey: "B" },
  ];

  it("reads the flag at the candidate's own position", () => {
    const isComplete = completedByIndex(progress, [true, false]);

    expect(isComplete(seat("p1", "A"))).toBe(true);
    expect(isComplete(seat("p2", "B"))).toBe(false);
  });

  it("reports a candidate that is not in the fold as incomplete", () => {
    expect(completedByIndex(progress, [true, true])(seat("p9", "C"))).toBe(
      false,
    );
  });
});

describe("otherSeatsComplete", () => {
  const progress = [
    { participantRef: "p1", sideKey: "A", status: "IN_PROGRESS" },
    { participantRef: "p2", sideKey: "B", status: "COMPLETE" },
  ];
  const isComplete = (seat: (typeof progress)[number]) =>
    seat.status === "COMPLETE";

  it("ignores the named seat's own status", () => {
    expect(otherSeatsComplete(progress, "p1", isComplete)).toBe(true);
    expect(otherSeatsComplete(progress, "p2", isComplete)).toBe(false);
  });

  it("is vacuously true for a solo session", () => {
    expect(otherSeatsComplete([progress[0]], "p1", isComplete)).toBe(true);
  });

  it("uses the caller's own predicate instead of assuming a status field", () => {
    const budget = [
      { participantRef: "p1", sideKey: "A", attempts: 2 },
      { participantRef: "p2", sideKey: "B", attempts: 5 },
    ];
    const budgetComplete = (seat: (typeof budget)[number]) =>
      seat.attempts >= 5;

    expect(otherSeatsComplete(budget, "p1", budgetComplete)).toBe(true);
    expect(otherSeatsComplete(budget, "p2", budgetComplete)).toBe(false);
  });
});

describe("toObservation", () => {
  it("keeps the hit facts and drops intent and score", () => {
    expect(
      toObservation({
        sequence: 1,
        intendedTargetNumber: 20,
        intendedZoneKey: "TREBLE",
        hitTargetNumber: 19,
        hitZoneKey: "SINGLE",
        score: 19,
        locationX: 0.1,
        locationY: 0.2,
      }),
    ).toEqual({
      hitTargetNumber: 19,
      hitZoneKey: "SINGLE",
      locationX: 0.1,
      locationY: 0.2,
    });
  });
});

describe("seatedRefusal", () => {
  type Status = "IN_PROGRESS" | "WON" | "COMPLETE";
  type State = {
    status: Status;
    activeParticipantRef: string;
    seats: { participantRef: string; sideKey: string; status: Status }[];
  };
  const refusal = seatedRefusal<State>("match over", "seat over");

  function state(match: Status, active: Status, other: Status): State {
    return {
      status: match,
      activeParticipantRef: "p1",
      seats: [
        { participantRef: "p1", sideKey: "A", status: active },
        { participantRef: "p2", sideKey: "B", status: other },
      ],
    };
  }

  it("accepts while the match and the active seat are in progress", () => {
    expect(refusal(state("IN_PROGRESS", "IN_PROGRESS", "WON"))).toBeNull();
  });

  it("refuses with the seat message once only the active seat is done", () => {
    expect(refusal(state("IN_PROGRESS", "WON", "IN_PROGRESS"))).toBe(
      "seat over",
    );
  });

  it("refuses with the match message first once the match has ended", () => {
    expect(refusal(state("COMPLETE", "IN_PROGRESS", "WON"))).toBe("match over");
    expect(refusal(state("COMPLETE", "WON", "WON"))).toBe("match over");
  });
});

describe("seatStateOf", () => {
  it("finds the folded seat of a participant", () => {
    const seats = [
      { participantRef: "p1", sideKey: "A", n: 1 },
      { participantRef: "p2", sideKey: "B", n: 2 },
    ];
    expect(seatStateOf({ seats }, "p2").n).toBe(2);
  });
});

describe("foldEachSeat", () => {
  it("folds each seat from its own turns only, stamped with its seat facts", () => {
    const turn = (participantRef: string) => ({ participantRef }) as TurnFact;
    const seatFacts = [seat("p1", "A"), seat("p2", "B")];
    const seats = foldEachSeat<SeatState & { turns: number }>(
      { stages: [], turns: [turn("p1"), turn("p2"), turn("p1")] },
      seatFacts,
      (turns) => ({ turns: turns.length }),
    );
    expect(seats).toEqual([
      { participantRef: "p1", sideKey: "A", turns: 2 },
      { participantRef: "p2", sideKey: "B", turns: 1 },
    ]);
  });
});

describe("nextSeatIn", () => {
  const order = ["a", "b", "c"];

  it("skips seats that are out and says when the walk wraps", () => {
    expect(nextSeatIn(order, "a", () => true)).toEqual({
      ref: "b",
      wrapped: false,
    });
    expect(nextSeatIn(order, "a", (ref) => ref !== "b")).toEqual({
      ref: "c",
      wrapped: false,
    });
    expect(nextSeatIn(order, "c", () => true)).toEqual({
      ref: "a",
      wrapped: true,
    });
  });

  it("stays on the thrower when no other seat is in", () => {
    expect(nextSeatIn(order, "b", (ref) => ref === "b")).toEqual({
      ref: "b",
      wrapped: true,
    });
    expect(nextSeatIn(order, "b", () => false)).toEqual({
      ref: "b",
      wrapped: false,
    });
  });
});

describe("lastStandingOutcome", () => {
  const seat = (participantRef: string, out: boolean) => ({
    participantRef,
    sideKey: participantRef.toUpperCase(),
    out,
  });

  it("keeps the active seat throwing while two or more are in", () => {
    expect(
      lastStandingOutcome([seat("a", false), seat("b", false)], "b"),
    ).toEqual({
      activeParticipantRef: "b",
      status: "IN_PROGRESS",
      winningSideKey: null,
    });
  });

  it("names the one seat still in as the winner", () => {
    expect(
      lastStandingOutcome(
        [seat("a", true), seat("b", false), seat("c", true)],
        "c",
      ),
    ).toEqual({
      activeParticipantRef: "b",
      status: "COMPLETE",
      winningSideKey: "B",
    });
  });
});

describe("seatVisitOpen", () => {
  const open = seatVisitOpen(3);
  const state = (dartsInVisit: number) => ({
    activeParticipantRef: "p1",
    seats: [
      { participantRef: "p1", sideKey: "A", dartsInVisit },
      { participantRef: "p2", sideKey: "B", dartsInVisit: 0 },
    ],
  });
  const turn = (
    darts: number,
    completedAt: string | null = null,
    participantRef = "p1",
  ) =>
    ({
      participantRef,
      completedAt,
      darts: Array.from({ length: darts }, () => ({})),
    }) as unknown as TurnFact;

  it("keeps the active seat's unstamped visit open while it still counts darts", () => {
    expect(open(turn(1), state(1))).toBe(true);
    expect(open(turn(2), state(2))).toBe(true);
  });

  it("closes at the dart limit, on a stamp, for another seat, or once the seat's visit closed", () => {
    expect(open(turn(3), state(3))).toBe(false);
    expect(open(turn(1, "2026-12-18T00:00:00Z"), state(1))).toBe(false);
    expect(open(turn(1, null, "p2"), state(1))).toBe(false);
    expect(open(turn(1), state(0))).toBe(false);
  });
});

describe("perSeatRaceSpec", () => {
  type RaceState = {
    activeParticipantRef: string;
    status: "IN_PROGRESS" | "COMPLETE";
    seats: { participantRef: string; sideKey: string; dartsInVisit: number }[];
  };
  const state = (status: RaceState["status"]): RaceState => ({
    activeParticipantRef: "p1",
    status,
    seats: [{ participantRef: "p1", sideKey: "A", dartsInVisit: 1 }],
  });
  const spec = perSeatRaceSpec<unknown, RaceState>({
    rulesetVersionKey: "BINGO_DARTS_V1",
    fold: () => state("IN_PROGRESS"),
    wouldComplete: () => true,
  });
  const dart = {
    hitTargetNumber: 20,
    hitZoneKey: "TREBLE" as const,
    locationX: null,
    locationY: null,
  };
  const open = {
    participantRef: "p1",
    completedAt: null,
    darts: [{}],
  } as unknown as TurnFact;

  it("plays per-seat stages with three-dart visits for the active seat", () => {
    expect(spec.stageOwnership).toBe("PER_SEAT");
    expect(spec.isVisitOpen(open, state("IN_PROGRESS"), null)).toBe(true);
  });

  it("refuses darts and asks no completion once the game has ended", () => {
    expect(spec.refusal(state("IN_PROGRESS"), null)).toBeNull();
    expect(spec.refusal(state("COMPLETE"), null)).toMatch(/ended/);
    expect(spec.wouldComplete!(state("IN_PROGRESS"), dart, null, null)).toBe(
      true,
    );
    expect(spec.wouldComplete!(state("COMPLETE"), dart, null, null)).toBe(
      false,
    );
  });

  it("names a race's later versions, and leaves completion to the shell when it has no rule of its own", () => {
    const later = perSeatRaceSpec<unknown, RaceState>({
      rulesetVersionKey: "STEEPLECHASE_V1",
      rulesetVersionKeys: ["STEEPLECHASE_V2"],
      fold: () => state("IN_PROGRESS"),
    });
    expect(later.rulesetVersionKeys).toEqual(["STEEPLECHASE_V2"]);
    expect(later.wouldComplete).toBeUndefined();
  });
});
