import { describe, it, expect } from "vitest";
import {
  activeTargetOf,
  applyBaseballDart,
  BASEBALL_INNINGS,
  BaseballEngine,
  baseballEngineFactory,
  baseballV2EngineFactory,
  foldBaseballState,
  initialBaseballState,
} from "@modules/game/baseball.engine.module";
import { getEngineFactory } from "@modules/game/engine.registry";
import type { DartObservation, DartZoneKey } from "@modules/types";
import type { BaseballSnapshot, BaseballV2Snapshot, Seated } from "@lib/types";

const config: Seated<BaseballSnapshot> = {
  seats: [
    {
      participantRef: "participant-1",
      displayName: "Levi",
      sideKey: "A",
      participantTypeKey: "PLAYER" as const,
    },
  ],
};

function dart(
  hitTargetNumber: number | null,
  hitZoneKey: DartZoneKey,
): DartObservation {
  return { hitTargetNumber, hitZoneKey, locationX: null, locationY: null };
}

const S = (n: number) => dart(n, "SINGLE");
const D = (n: number) => dart(n, "DOUBLE");
const T = (n: number) => dart(n, "TREBLE");
const MISS = dart(null, "MISS");

function engineAfter(observations: DartObservation[]) {
  const engine = new BaseballEngine(config);
  for (const observation of observations) engine.record(observation);
  return engine;
}

function seat(engine: BaseballEngine) {
  return engine.state().seats[0];
}

function perfectGame(): DartObservation[] {
  return Array.from({ length: BASEBALL_INNINGS }, (_, i) => [
    T(i + 1),
    T(i + 1),
    T(i + 1),
  ]).flat();
}

describe("baseball engine", () => {
  it("registers BASEBALL_V1 on a per-seat stage", () => {
    expect(getEngineFactory("BASEBALL_V1")).toBe(baseballEngineFactory);
    expect(baseballEngineFactory.stageOwnership).toBe("PER_SEAT");
  });

  it("starts at inning 1 with no runs and nine empty innings", () => {
    expect(initialBaseballState(config)).toEqual({
      activeParticipantRef: "participant-1",
      status: "IN_PROGRESS",
      winningSideKey: null,
      seats: [
        {
          participantRef: "participant-1",
          sideKey: "A",
          targetIndex: 0,
          runs: 0,
          runsPerInning: [0, 0, 0, 0, 0, 0, 0, 0, 0],
          dartsThisVisit: 0,
          hitsThisVisit: 0,
          status: "IN_PROGRESS",
        },
      ],
    });
  });

  it("scores single 1, double 2, treble 3 on the inning's number", () => {
    const after = seat(engineAfter([S(1), D(1), T(1)]));
    expect(after.runs).toBe(6);
    expect(after.runsPerInning[0]).toBe(6);
    expect(after.targetIndex).toBe(1);
  });

  it("scores an inner and an outer single 1 run each", () => {
    const after = seat(
      engineAfter([dart(1, "INNER_SINGLE"), dart(1, "OUTER_SINGLE"), MISS]),
    );
    expect(after.runs).toBe(2);
  });

  it("scores nothing on another number or the bull", () => {
    const after = seat(
      engineAfter([T(20), dart(25, "INNER_BULL"), dart(25, "OUTER_BULL")]),
    );
    expect(after.runs).toBe(0);
    expect(after.runsPerInning).toEqual([0, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(after.targetIndex).toBe(1);
  });

  it("counts inning 2's runs only on the 2", () => {
    const after = seat(engineAfter([MISS, MISS, MISS, T(1), D(2), S(2)]));
    expect(after.runsPerInning.slice(0, 2)).toEqual([0, 3]);
    expect(after.runs).toBe(3);
  });

  it("reaches 81 over a perfect game and completes after inning 9", () => {
    const engine = engineAfter(perfectGame());
    expect(seat(engine).runs).toBe(81);
    expect(seat(engine).runsPerInning).toEqual([9, 9, 9, 9, 9, 9, 9, 9, 9]);
    expect(engine.state().status).toBe("COMPLETE");
    expect(engine.isComplete()).toBe(true);
  });

  it("refuses a dart once inning 9 has closed", () => {
    const engine = engineAfter(perfectGame());
    expect(() => engine.record(T(9))).toThrow(
      "Cannot record a dart once the game has ended; undo first to correct it.",
    );
  });

  it("would complete only on inning 9's third dart", () => {
    const darts = perfectGame();
    const early = engineAfter(darts.slice(0, 25));
    expect(early.wouldComplete(T(9))).toBe(false);
    const last = engineAfter(darts.slice(0, 26));
    expect(last.wouldComplete(MISS)).toBe(true);
  });

  it("persists each inning's runs as the turn total", () => {
    const engine = engineAfter([T(1), MISS, S(1), D(2), MISS, MISS]);
    const totals = engine.facts().turns.map((turn) => turn.totalScore);
    expect(totals).toEqual([4, 2]);
    expect(engine.facts().stages[0].stageTypeKey).toBe("EXERCISE_BLOCK");
  });

  it("undoes across an inning boundary back to the open visit", () => {
    const engine = engineAfter([T(1), S(1), MISS, D(2)]);
    expect(engine.undo()).toBe(true);
    const after = seat(engine);
    expect(after.targetIndex).toBe(1);
    expect(after.runs).toBe(4);
    expect(after.runsPerInning.slice(0, 2)).toEqual([4, 0]);
    expect(engine.undo()).toBe(true);
    const reopened = seat(engine);
    expect(reopened.targetIndex).toBe(0);
    expect(reopened.dartsThisVisit).toBe(2);
    expect(reopened.runs).toBe(4);
  });

  it("folds the same state from facts as the live engine", () => {
    const engine = engineAfter([T(1), S(1), MISS, D(2)]);
    expect(foldBaseballState(engine.facts(), config)).toEqual(engine.state());
  });

  it("aims each inning at its own number, inning 1 at the 1", () => {
    const start = initialBaseballState(config).seats[0];
    expect(activeTargetOf(start)).toEqual({ kind: "NUMBER", number: 1 });
    const afterInning1 = [S(1), MISS, D(5)].reduce(applyBaseballDart, start);
    expect(activeTargetOf(afterInning1)).toEqual({ kind: "NUMBER", number: 2 });
    const lastInning = seat(engineAfter(perfectGame().slice(0, 24)));
    expect(activeTargetOf(lastInning)).toEqual({ kind: "NUMBER", number: 9 });
  });

  it("applies one dart to a seat", () => {
    const start = initialBaseballState(config).seats[0];
    expect(applyBaseballDart(start, D(1))).toMatchObject({
      runs: 2,
      dartsThisVisit: 1,
      hitsThisVisit: 1,
    });
  });
});

const duel: Seated<BaseballSnapshot> = {
  seats: [
    ...config.seats,
    {
      participantRef: "participant-2",
      displayName: "Guest",
      sideKey: "B",
      participantTypeKey: "GUEST" as const,
    },
  ],
};

function playInning(
  engine: BaseballEngine,
  darts: [DartObservation, DartObservation, DartObservation],
) {
  for (const observation of darts) engine.record(observation);
}

function playToInning9Seat1(engine: BaseballEngine) {
  for (let inning = 1; inning <= BASEBALL_INNINGS; inning += 1) {
    playInning(engine, [S(inning), MISS, MISS]);
    if (inning < BASEBALL_INNINGS) playInning(engine, [S(inning), MISS, MISS]);
  }
}

describe("baseball engine — 1v1", () => {
  it("the seat with more runs wins after inning 9", () => {
    const engine = new BaseballEngine(duel);
    for (let inning = 1; inning <= BASEBALL_INNINGS; inning += 1) {
      playInning(engine, [T(inning), MISS, MISS]);
      playInning(engine, [S(inning), MISS, MISS]);
    }
    const state = engine.state();
    expect(state.status).toBe("COMPLETE");
    expect(state.winningSideKey).toBe("A");
    expect(state.seats.map((seat) => seat.runs)).toEqual([27, 9]);
    expect(engine.isComplete()).toBe(true);
  });

  it("equal runs is a TIE with no winner", () => {
    const engine = new BaseballEngine(duel);
    for (let inning = 1; inning <= BASEBALL_INNINGS; inning += 1) {
      playInning(engine, [S(inning), MISS, MISS]);
      playInning(engine, [S(inning), MISS, MISS]);
    }
    expect(engine.state().status).toBe("TIE");
    expect(engine.state().winningSideKey).toBeNull();
    expect(() => engine.record(MISS)).toThrow(/game has ended/);
  });

  it("stays in progress until both seats close inning 9", () => {
    const engine = new BaseballEngine(duel);
    playToInning9Seat1(engine);
    expect(engine.state().status).toBe("IN_PROGRESS");
    expect(engine.state().activeParticipantRef).toBe("participant-2");
  });

  it("wouldComplete is false on the first seat's inning-9 third dart", () => {
    const engine = new BaseballEngine(duel);
    for (let inning = 1; inning < BASEBALL_INNINGS; inning += 1) {
      playInning(engine, [S(inning), MISS, MISS]);
      playInning(engine, [S(inning), MISS, MISS]);
    }
    engine.record(S(9));
    engine.record(MISS);
    expect(engine.wouldComplete(MISS)).toBe(false);
    engine.record(MISS);
    expect(engine.isComplete()).toBe(false);
  });

  it("wouldComplete is true on the last seat's inning-9 third dart", () => {
    const engine = new BaseballEngine(duel);
    playToInning9Seat1(engine);
    engine.record(S(9));
    engine.record(MISS);
    expect(engine.wouldComplete(MISS)).toBe(true);
    engine.record(MISS);
    expect(engine.isComplete()).toBe(true);
  });

  it("solo still reports no winner", () => {
    const engine = engineAfter(perfectGame());
    expect(engine.state().status).toBe("COMPLETE");
    expect(engine.state().winningSideKey).toBeNull();
  });
});

describe("BaseballEngine — three-dart visit boundary", () => {
  it("closes a visit on its third dart and opens a new turn on the fourth", () => {
    const engine = new BaseballEngine(config);
    for (let thrown = 0; thrown < 3; thrown++) engine.record(MISS);
    const closed = engine.facts().turns;
    expect(closed).toHaveLength(1);
    expect(closed[0].darts).toHaveLength(3);
    expect(closed[0].completedAt).not.toBeNull();
    engine.record(MISS);
    const reopened = engine.facts().turns;
    expect(reopened).toHaveLength(2);
    expect(reopened[1].darts).toHaveLength(1);
    expect(reopened[1].completedAt).toBeNull();
  });
});

const timedConfig: Seated<BaseballV2Snapshot> = {
  durationType: "MINUTES",
  durationValue: 10,
  seats: config.seats,
};

function timedEngineAfter(observations: DartObservation[]) {
  const engine = new BaseballEngine(timedConfig);
  for (const observation of observations) engine.record(observation);
  return engine;
}

function gameOf(score: (inning: number) => DartObservation) {
  return Array.from({ length: BASEBALL_INNINGS }, (_, i) => [
    score(i + 1),
    MISS,
    MISS,
  ]).flat();
}

describe("baseball engine — timed", () => {
  it("registers BASEBALL_V2 and tags its engine with that key", () => {
    expect(getEngineFactory("BASEBALL_V2")).toBe(baseballV2EngineFactory);
    const engine = baseballV2EngineFactory.create(timedConfig);
    expect(engine).toBeInstanceOf(BaseballEngine);
    expect(engine.rulesetVersionKey).toBe("BASEBALL_V2");
  });

  it("starts with no finished game", () => {
    expect(seat(timedEngineAfter([])).games).toEqual({
      ended: 0,
      completed: 0,
      best: 0,
    });
  });

  it("starts a new game on zero runs when inning 9 closes", () => {
    const engine = timedEngineAfter(perfectGame());
    expect(engine.isComplete()).toBe(false);
    expect(seat(engine)).toMatchObject({
      targetIndex: 0,
      runs: 0,
      status: "IN_PROGRESS",
      games: { ended: 1, completed: 1, best: 81 },
    });
  });

  it("keeps the best game and adds runs per inning over every game", () => {
    const engine = timedEngineAfter([
      ...gameOf(T),
      ...gameOf(S),
      D(1),
      MISS,
      MISS,
    ]);
    expect(seat(engine)).toMatchObject({
      targetIndex: 1,
      runs: 2,
      runsPerInning: [6, 4, 4, 4, 4, 4, 4, 4, 4],
      games: { ended: 2, completed: 2, best: 27 },
    });
  });

  it("persists inning 9's own runs as the turn total across the restart", () => {
    const totals = timedEngineAfter([...gameOf(D), T(1), S(1), MISS])
      .facts()
      .turns.map((turn) => turn.totalScore);
    expect(totals).toEqual([2, 2, 2, 2, 2, 2, 2, 2, 2, 4]);
  });

  it("ends at once on expiry between visits", () => {
    const engine = timedEngineAfter([S(1), MISS, MISS]);
    engine.expireTimer();
    expect(engine.isComplete()).toBe(true);
    expect(engine.state()).toMatchObject({
      status: "COMPLETE",
      winningSideKey: null,
      timerExpired: true,
    });
  });

  it("plays the open visit out after expiry", () => {
    const engine = timedEngineAfter([S(1), MISS]);
    expect(engine.wouldComplete(MISS)).toBe(false);
    engine.expireTimer();
    expect(engine.isComplete()).toBe(false);
    expect(engine.wouldComplete(MISS)).toBe(true);
    engine.record(MISS);
    expect(engine.isComplete()).toBe(true);
    expect(() => engine.record(MISS)).toThrow(/ended/);
  });

  it("gives one visit when time runs out before the first dart", () => {
    const engine = timedEngineAfter([]);
    engine.expireTimer();
    expect(engine.isComplete()).toBe(false);
    for (const dart of [S(1), MISS, MISS]) engine.record(dart);
    expect(engine.isComplete()).toBe(true);
  });

  it("counts a game that closes on the visit after expiry", () => {
    const darts = gameOf(S);
    const engine = timedEngineAfter(darts.slice(0, -1));
    engine.expireTimer();
    engine.record(MISS);
    expect(engine.isComplete()).toBe(true);
    expect(seat(engine).games).toEqual({ ended: 1, completed: 1, best: 9 });
  });

  it("undoes across a game boundary back into inning 9", () => {
    const engine = timedEngineAfter(gameOf(S));
    engine.undo();
    expect(seat(engine)).toMatchObject({
      targetIndex: 8,
      runs: 9,
      games: { ended: 0, completed: 0, best: 0 },
    });
  });

  it("wraps one dart at a time through the seat reducer", () => {
    const start = initialBaseballState(timedConfig).seats[0];
    const end = [...gameOf(S), S(1)].reduce(applyBaseballDart, start);
    expect(end).toMatchObject({ targetIndex: 0, runs: 1 });
  });
});
