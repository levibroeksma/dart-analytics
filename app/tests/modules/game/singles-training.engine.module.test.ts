import { describe, it, expect } from "vitest";
import {
  activeTargetOf,
  bestRunOf,
  applySinglesTrainingDart,
  foldSinglesTrainingState,
  initialSinglesTrainingState,
  SinglesTrainingEngine,
  singlesTrainingEngineFactory,
  singlesTrainingV2EngineFactory,
  singlesTrainingV3EngineFactory,
  singlesTrainingV4EngineFactory,
  singlesTrainingV5EngineFactory,
} from "@modules/game/singles-training.engine.module";
import { numbersPath, targetAt } from "@modules/game/board-progression.module";
import { getEngineFactory } from "@modules/game/engine.registry";
import type {
  DartObservation,
  DartZoneKey,
  EngineFacts,
  SinglesTrainingSeatState,
} from "@modules/types";
import type {
  SinglesSnapshot,
  SinglesV2Snapshot,
  SinglesV3Snapshot,
  SinglesV4Snapshot,
  SinglesV5Snapshot,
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

const config: Seated<SinglesSnapshot> = {
  orderMode: "LOW_TO_HIGH",
  targetOrder: [
    1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 25,
  ],
  difficulty: "EASY",
  pointsSingle: 1,
  pointsDouble: 2,
  pointsTreble: 3,
  seats: SEATS,
};

function hitObservationFor(
  state: SinglesTrainingSeatState,
  zone: "SINGLE" | "DOUBLE" | "TREBLE",
): DartObservation {
  const target = targetAt(numbersPath(), state.targetIndex);
  if (target.kind === "BULL") {
    return {
      hitTargetNumber: 25,
      hitZoneKey: zone === "DOUBLE" ? "INNER_BULL" : "OUTER_BULL",
      locationX: null,
      locationY: null,
    };
  }
  return {
    hitTargetNumber: target.number,
    hitZoneKey: zone,
    locationX: null,
    locationY: null,
  };
}

function missObservationFor(state: SinglesTrainingSeatState): DartObservation {
  const target = targetAt(numbersPath(), state.targetIndex);
  return {
    hitTargetNumber: target.kind === "BULL" ? 25 : target.number,
    hitZoneKey: "MISS",
    locationX: null,
    locationY: null,
  };
}

/** The single configured seat's initial per-seat reducer state. */
function initialSeat(): SinglesTrainingSeatState {
  return initialSinglesTrainingState(config).seats[0];
}

/**
 * Builds `EngineFacts` for 20 completed all-MISS visits on targets 1..20, so
 * an engine created against them rehydrates onto the BULL target.
 */
function facts20TargetsPlayed(): EngineFacts {
  const engine = singlesTrainingEngineFactory.create(config);
  for (let visit = 0; visit < 20; visit++) {
    engine.record(missObservationFor(engine.state().seats[0]));
    engine.record(missObservationFor(engine.state().seats[0]));
    engine.record(missObservationFor(engine.state().seats[0]));
  }
  return engine.facts();
}

describe("singlesTrainingEngineFactory", () => {
  it("registers itself under SINGLES_V1", () => {
    expect(singlesTrainingEngineFactory.rulesetVersionKey).toBe("SINGLES_V1");
    expect(getEngineFactory("SINGLES_V1")).toBe(singlesTrainingEngineFactory);
  });

  it("builds a SinglesTrainingEngine bound to the ruleset version", () => {
    const engine = singlesTrainingEngineFactory.create(config);
    expect(engine).toBeInstanceOf(SinglesTrainingEngine);
    expect(engine.rulesetVersionKey).toBe("SINGLES_V1");
  });

  it("registers singlesTrainingV2EngineFactory under SINGLES_V2", () => {
    expect(singlesTrainingV2EngineFactory.rulesetVersionKey).toBe("SINGLES_V2");
    expect(getEngineFactory("SINGLES_V2")).toBe(singlesTrainingV2EngineFactory);
  });

  it("builds a SinglesTrainingEngine bound to SINGLES_V2, with EASY behaving exactly like V1", () => {
    const v2Config: Seated<SinglesV2Snapshot> = {
      ...config,
      difficulty: "EASY",
    };
    const engine = singlesTrainingV2EngineFactory.create(v2Config);
    expect(engine).toBeInstanceOf(SinglesTrainingEngine);
    expect(engine.rulesetVersionKey).toBe("SINGLES_V2");
    expect(engine.state()).toEqual(initialSinglesTrainingState(v2Config));
  });
});

describe("initialSinglesTrainingState", () => {
  it("starts at 0 points on target index 0, in progress, for every configured seat", () => {
    const state = initialSinglesTrainingState(config);
    expect(state.activeParticipantRef).toBe("participant-1");
    expect(state.status).toBe("IN_PROGRESS");
    expect(state.winningSideKey).toBeNull();
    expect(state.seats).toEqual([
      {
        participantRef: "participant-1",
        sideKey: "A",
        targetIndex: 0,
        totalPoints: 0,
        dartsThisVisit: 0,
        hitsThisVisit: 0,
        status: "IN_PROGRESS",
      },
    ]);
  });
});

describe("applySinglesTrainingDart — ring scoring on a NUMBER target", () => {
  it("scores pointsSingle for a SINGLE hit and keeps the same target", () => {
    const state = initialSeat();
    const next = applySinglesTrainingDart(config, state, {
      hitTargetNumber: 1,
      hitZoneKey: "SINGLE",
      locationX: null,
      locationY: null,
    });
    expect(next.totalPoints).toBe(1);
    expect(next.targetIndex).toBe(0);
    expect(next.dartsThisVisit).toBe(1);
    expect(next.status).toBe("IN_PROGRESS");
  });

  it("scores pointsDouble for a DOUBLE hit", () => {
    const state = initialSeat();
    const next = applySinglesTrainingDart(config, state, {
      hitTargetNumber: 1,
      hitZoneKey: "DOUBLE",
      locationX: null,
      locationY: null,
    });
    expect(next.totalPoints).toBe(2);
  });

  it("scores pointsTreble for a TREBLE hit", () => {
    const state = initialSeat();
    const next = applySinglesTrainingDart(config, state, {
      hitTargetNumber: 1,
      hitZoneKey: "TREBLE",
      locationX: null,
      locationY: null,
    });
    expect(next.totalPoints).toBe(3);
  });

  it("scores 0 points for a MISS but still counts the dart", () => {
    const state = initialSeat();
    const next = applySinglesTrainingDart(config, state, {
      hitTargetNumber: 1,
      hitZoneKey: "MISS",
      locationX: null,
      locationY: null,
    });
    expect(next.totalPoints).toBe(0);
    expect(next.dartsThisVisit).toBe(1);
  });

  it("scores 0 training points when the dart lands on a different number than the target, but the number is a genuine hit", () => {
    const state = initialSeat();
    const next = applySinglesTrainingDart(config, state, {
      hitTargetNumber: 20,
      hitZoneKey: "TREBLE",
      locationX: null,
      locationY: null,
    });
    expect(next.totalPoints).toBe(0);
    expect(next.dartsThisVisit).toBe(1);
  });

  it("sums a mixed 3-dart visit and advances the target on the 3rd dart", () => {
    let state = initialSeat();
    state = applySinglesTrainingDart(config, state, {
      hitTargetNumber: 1,
      hitZoneKey: "SINGLE",
      locationX: null,
      locationY: null,
    });
    state = applySinglesTrainingDart(config, state, {
      hitTargetNumber: 1,
      hitZoneKey: "DOUBLE",
      locationX: null,
      locationY: null,
    });
    state = applySinglesTrainingDart(config, state, {
      hitTargetNumber: 1,
      hitZoneKey: "TREBLE",
      locationX: null,
      locationY: null,
    });
    expect(state.totalPoints).toBe(6);
    expect(state.targetIndex).toBe(1);
    expect(state.dartsThisVisit).toBe(0);
    expect(state.status).toBe("IN_PROGRESS");
  });
});

describe("applySinglesTrainingDart — path completion", () => {
  it("completes after a full run of TREBLE on every NUMBER target and DOUBLE on BULL", () => {
    let state = initialSeat();
    for (let visit = 0; visit < 20; visit++) {
      state = applySinglesTrainingDart(
        config,
        state,
        hitObservationFor(state, "TREBLE"),
      );
      state = applySinglesTrainingDart(
        config,
        state,
        hitObservationFor(state, "TREBLE"),
      );
      state = applySinglesTrainingDart(
        config,
        state,
        hitObservationFor(state, "TREBLE"),
      );
    }
    state = applySinglesTrainingDart(
      config,
      state,
      hitObservationFor(state, "DOUBLE"),
    );
    state = applySinglesTrainingDart(
      config,
      state,
      hitObservationFor(state, "DOUBLE"),
    );
    state = applySinglesTrainingDart(
      config,
      state,
      hitObservationFor(state, "DOUBLE"),
    );
    expect(state.status).toBe("COMPLETE");
    expect(state.totalPoints).toBe(186);
  });
});

describe("applySinglesTrainingDart — BULL target scoring", () => {
  const bullState: SinglesTrainingSeatState = {
    participantRef: "participant-1",
    sideKey: "A",
    targetIndex: 20,
    totalPoints: 0,
    dartsThisVisit: 0,
    hitsThisVisit: 0,
    status: "IN_PROGRESS",
  };

  it("scores pointsSingle for an OUTER_BULL hit", () => {
    const next = applySinglesTrainingDart(config, bullState, {
      hitTargetNumber: 25,
      hitZoneKey: "OUTER_BULL",
      locationX: null,
      locationY: null,
    });
    expect(next.totalPoints).toBe(1);
  });

  it("scores pointsDouble for an INNER_BULL hit", () => {
    const next = applySinglesTrainingDart(config, bullState, {
      hitTargetNumber: 25,
      hitZoneKey: "INNER_BULL",
      locationX: null,
      locationY: null,
    });
    expect(next.totalPoints).toBe(2);
  });

  it("scores 0 points for a TREBLE hit on BULL (not a physically valid ring, defensive)", () => {
    const next = applySinglesTrainingDart(config, bullState, {
      hitTargetNumber: 25,
      hitZoneKey: "TREBLE",
      locationX: null,
      locationY: null,
    });
    expect(next.totalPoints).toBe(0);
  });

  it("sets status COMPLETE on the bull visit's 3rd dart, not just advancing", () => {
    const twoDartsIn: SinglesTrainingSeatState = {
      participantRef: "participant-1",
      sideKey: "A",
      targetIndex: 20,
      totalPoints: 10,
      dartsThisVisit: 2,
      hitsThisVisit: 0,
      status: "IN_PROGRESS",
    };
    const next = applySinglesTrainingDart(config, twoDartsIn, {
      hitTargetNumber: 25,
      hitZoneKey: "OUTER_BULL",
      locationX: null,
      locationY: null,
    });
    expect(next.status).toBe("COMPLETE");
    expect(next.dartsThisVisit).toBe(0);
  });

  it("scores 0 points for a MISS on BULL", () => {
    const next = applySinglesTrainingDart(config, bullState, {
      hitTargetNumber: 25,
      hitZoneKey: "MISS",
      locationX: null,
      locationY: null,
    });
    expect(next.totalPoints).toBe(0);
  });
});

describe("applySinglesTrainingDart — terminal state guard", () => {
  it("throws when called on a state that is already COMPLETE", () => {
    const completeState: SinglesTrainingSeatState = {
      participantRef: "participant-1",
      sideKey: "A",
      targetIndex: 20,
      totalPoints: 186,
      dartsThisVisit: 0,
      hitsThisVisit: 0,
      status: "COMPLETE",
    };
    expect(() =>
      applySinglesTrainingDart(config, completeState, {
        hitTargetNumber: 25,
        hitZoneKey: "OUTER_BULL",
        locationX: null,
        locationY: null,
      }),
    ).toThrow(
      "Cannot record a dart once the session is complete; undo first to correct it.",
    );
  });
});

describe("SinglesTrainingEngine — fact log and derived state (Task 7 acceptance)", () => {
  it("stores board score in the fact and derives training points", () => {
    const engine = singlesTrainingEngineFactory.create(config);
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
    expect(engine.state().seats[0].totalPoints).toBe(3);
  });

  it("scores a dart that missed the target as zero training points but keeps the board fact", () => {
    const engine = singlesTrainingEngineFactory.create(config);
    engine.record({
      hitTargetNumber: 20,
      hitZoneKey: "TREBLE",
      locationX: null,
      locationY: null,
    });

    expect(engine.facts().turns[0].darts[0].score).toBe(60);
    expect(engine.state().seats[0].totalPoints).toBe(0);
  });

  it("advances to the next target after three darts", () => {
    const engine = singlesTrainingEngineFactory.create(config);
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

  it("maps bull rings to the bull zones and their training points", () => {
    const engine = singlesTrainingEngineFactory.create(
      config,
      facts20TargetsPlayed(),
    );
    engine.record({
      hitTargetNumber: 25,
      hitZoneKey: "INNER_BULL",
      locationX: null,
      locationY: null,
    });

    const dart = engine.facts().turns.at(-1)!.darts.at(-1)!;
    expect(dart.hitZoneKey).toBe("INNER_BULL");
    expect(dart.score).toBe(50);
    expect(engine.state().seats[0].totalPoints).toBe(2);
  });

  it("completes after the bull visit", () => {
    const engine = singlesTrainingEngineFactory.create(
      config,
      facts20TargetsPlayed(),
    );
    engine.record({
      hitTargetNumber: 25,
      hitZoneKey: "MISS",
      locationX: null,
      locationY: null,
    });
    engine.record({
      hitTargetNumber: 25,
      hitZoneKey: "MISS",
      locationX: null,
      locationY: null,
    });
    engine.record({
      hitTargetNumber: 25,
      hitZoneKey: "MISS",
      locationX: null,
      locationY: null,
    });

    expect(engine.isComplete()).toBe(true);
  });

  it("records no intended target number and no intended zone on every dart — the target is derivable from the visit index instead", () => {
    const engine = singlesTrainingEngineFactory.create(config);
    engine.record({
      hitTargetNumber: 20,
      hitZoneKey: "TREBLE",
      locationX: null,
      locationY: null,
    });

    const dart = engine.facts().turns[0].darts[0];
    expect(dart.intendedTargetNumber).toBeNull();
    expect(dart.intendedZoneKey).toBeNull();
  });

  it("rehydrates the derived total points and target from persisted facts", () => {
    const first = singlesTrainingEngineFactory.create(config);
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

    const resumed = singlesTrainingEngineFactory.create(config, first.facts());
    expect(resumed.state().seats[0].totalPoints).toBe(9);
    expect(resumed.state().seats[0].targetIndex).toBe(1);
  });
});

describe("SinglesTrainingEngine.facts", () => {
  it("emits exactly one EXERCISE_BLOCK stage every turn belongs to", () => {
    const engine = new SinglesTrainingEngine(config);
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
    const engine = new SinglesTrainingEngine(config);
    engine.record(hitObservationFor(engine.state().seats[0], "SINGLE"));
    engine.record(hitObservationFor(engine.state().seats[0], "SINGLE"));
    engine.record(hitObservationFor(engine.state().seats[0], "SINGLE"));
    engine.record(hitObservationFor(engine.state().seats[0], "SINGLE"));

    const [first, second] = engine.facts().turns;
    expect(first.clientKey).not.toBe(second.clientKey);
    expect(first.completedAt).toMatch(/^\d{4}-\d{2}-\d{2}T.*Z$/);
  });

  it("leaves completedAt null until the visit's 3rd dart resolves it", () => {
    const engine = new SinglesTrainingEngine(config);

    engine.record(hitObservationFor(engine.state().seats[0], "SINGLE"));
    expect(engine.facts().turns[0].completedAt).toBeNull();

    engine.record(missObservationFor(engine.state().seats[0]));
    expect(engine.facts().turns[0].completedAt).toBeNull();

    engine.record(hitObservationFor(engine.state().seats[0], "TREBLE"));
    expect(engine.facts().turns[0].completedAt).toMatch(
      /^\d{4}-\d{2}-\d{2}T.*Z$/,
    );
  });

  it("is an exact inverse of record over facts() when undo reopens a closed visit", () => {
    const engine = new SinglesTrainingEngine(config);
    engine.record(hitObservationFor(engine.state().seats[0], "SINGLE"));
    engine.record(hitObservationFor(engine.state().seats[0], "SINGLE"));
    const before = engine.facts();

    engine.record(hitObservationFor(engine.state().seats[0], "SINGLE"));
    expect(engine.facts().turns[0].completedAt).not.toBeNull();

    expect(engine.undo()).toBe(true);
    expect(engine.facts()).toEqual(before);
  });

  it("numbers darts 1..3 within a turn and turns incrementing across visits", () => {
    const engine = new SinglesTrainingEngine(config);
    engine.record(hitObservationFor(engine.state().seats[0], "SINGLE"));
    engine.record(hitObservationFor(engine.state().seats[0], "SINGLE"));
    engine.record(hitObservationFor(engine.state().seats[0], "SINGLE"));
    engine.record(hitObservationFor(engine.state().seats[0], "SINGLE"));

    const [firstTurn, secondTurn] = engine.facts().turns;
    expect(firstTurn.sequence).toBe(1);
    expect(firstTurn.darts.map((dart) => dart.sequence)).toEqual([1, 2, 3]);
    expect(secondTurn.sequence).toBe(2);
    expect(secondTurn.darts.map((dart) => dart.sequence)).toEqual([1]);
  });

  it("returns a detached copy so callers cannot mutate the engine's log", () => {
    const engine = new SinglesTrainingEngine(config);
    engine.record(hitObservationFor(engine.state().seats[0], "SINGLE"));

    engine.facts().turns[0].darts.push(engine.facts().turns[0].darts[0]);
    expect(engine.facts().turns[0].darts).toHaveLength(1);
  });
});

describe("SinglesTrainingEngine — dart location facts", () => {
  it("carries the observation's locationX/locationY onto the dart fact", () => {
    const engine = new SinglesTrainingEngine(config);
    engine.record({
      hitTargetNumber: 1,
      hitZoneKey: "TREBLE",
      locationX: 12.5,
      locationY: -40.25,
    });

    const dart = engine.facts().turns[0].darts[0];
    expect(dart.locationX).toBe(12.5);
    expect(dart.locationY).toBe(-40.25);
  });

  it("keeps the dart's location null for a keypad-entered dart", () => {
    const engine = new SinglesTrainingEngine(config);
    engine.record({
      hitTargetNumber: 1,
      hitZoneKey: "SINGLE",
      locationX: null,
      locationY: null,
    });

    const dart = engine.facts().turns[0].darts[0];
    expect(dart.locationX).toBeNull();
    expect(dart.locationY).toBeNull();
  });
});

describe("SinglesTrainingEngine", () => {
  it("starts at 0 points on target NUMBER 1, not complete", () => {
    const engine = new SinglesTrainingEngine(config);
    expect(engine.state().seats[0].totalPoints).toBe(0);
    expect(
      targetAt(numbersPath(), engine.state().seats[0].targetIndex),
    ).toEqual({
      kind: "NUMBER",
      number: 1,
    });
    expect(engine.isComplete()).toBe(false);
  });

  it("delegates record to the reducer and exposes the updated state via state()", () => {
    const engine = new SinglesTrainingEngine(config);
    engine.record({
      hitTargetNumber: 1,
      hitZoneKey: "TREBLE",
      locationX: null,
      locationY: null,
    });
    expect(engine.state().seats[0].totalPoints).toBe(3);
    expect(
      targetAt(numbersPath(), engine.state().seats[0].targetIndex),
    ).toEqual({
      kind: "NUMBER",
      number: 1,
    });
    engine.record({
      hitTargetNumber: 1,
      hitZoneKey: "TREBLE",
      locationX: null,
      locationY: null,
    });
    engine.record({
      hitTargetNumber: 1,
      hitZoneKey: "TREBLE",
      locationX: null,
      locationY: null,
    });
    expect(engine.state().seats[0].totalPoints).toBe(9);
    expect(
      targetAt(numbersPath(), engine.state().seats[0].targetIndex),
    ).toEqual({
      kind: "NUMBER",
      number: 2,
    });
  });

  it("reports isComplete once the full path is finished", () => {
    const engine = new SinglesTrainingEngine(config);
    for (let visit = 0; visit < 20; visit++) {
      engine.record(hitObservationFor(engine.state().seats[0], "TREBLE"));
      engine.record(hitObservationFor(engine.state().seats[0], "TREBLE"));
      engine.record(hitObservationFor(engine.state().seats[0], "TREBLE"));
    }
    engine.record(hitObservationFor(engine.state().seats[0], "DOUBLE"));
    engine.record(hitObservationFor(engine.state().seats[0], "DOUBLE"));
    engine.record(hitObservationFor(engine.state().seats[0], "DOUBLE"));
    expect(engine.isComplete()).toBe(true);
    expect(engine.state().seats[0].totalPoints).toBe(186);
  });
});

describe("SinglesTrainingEngine.wouldComplete", () => {
  it("is false for the 1st and 2nd dart of a visit, regardless of outcome", () => {
    const engine = new SinglesTrainingEngine(config);
    expect(
      engine.wouldComplete(
        hitObservationFor(engine.state().seats[0], "SINGLE"),
      ),
    ).toBe(false);
    engine.record(hitObservationFor(engine.state().seats[0], "SINGLE"));
    expect(
      engine.wouldComplete(missObservationFor(engine.state().seats[0])),
    ).toBe(false);
  });

  it("is false for the 3rd dart when the visit resolves but advances to the next NUMBER target", () => {
    const engine = new SinglesTrainingEngine(config);
    engine.record(hitObservationFor(engine.state().seats[0], "SINGLE"));
    engine.record(hitObservationFor(engine.state().seats[0], "SINGLE"));
    expect(
      engine.wouldComplete(
        hitObservationFor(engine.state().seats[0], "SINGLE"),
      ),
    ).toBe(false);
    expect(engine.state().seats[0].status).toBe("IN_PROGRESS");
  });

  it("is true for the 3rd dart on BULL when the run completes the path", () => {
    const engine = singlesTrainingEngineFactory.create(
      config,
      facts20TargetsPlayed(),
    );
    engine.record(missObservationFor(engine.state().seats[0]));
    engine.record(missObservationFor(engine.state().seats[0]));
    expect(
      engine.wouldComplete(missObservationFor(engine.state().seats[0])),
    ).toBe(true);
    expect(engine.state().seats[0].status).toBe("IN_PROGRESS");
  });

  it("is false once the game has already ended", () => {
    const engine = singlesTrainingEngineFactory.create(
      config,
      facts20TargetsPlayed(),
    );
    engine.record({
      hitTargetNumber: 25,
      hitZoneKey: "MISS",
      locationX: null,
      locationY: null,
    });
    engine.record({
      hitTargetNumber: 25,
      hitZoneKey: "MISS",
      locationX: null,
      locationY: null,
    });
    engine.record({
      hitTargetNumber: 25,
      hitZoneKey: "MISS",
      locationX: null,
      locationY: null,
    });
    expect(engine.state().seats[0].status).toBe("COMPLETE");
    expect(
      engine.wouldComplete({
        hitTargetNumber: 25,
        hitZoneKey: "OUTER_BULL",
        locationX: null,
        locationY: null,
      }),
    ).toBe(false);
  });

  it("does not mutate the fact log or the derived state", () => {
    const engine = new SinglesTrainingEngine(config);
    engine.record(hitObservationFor(engine.state().seats[0], "SINGLE"));
    engine.record(hitObservationFor(engine.state().seats[0], "SINGLE"));
    const factsBefore = engine.facts();
    const stateBefore = engine.state();

    expect(
      engine.wouldComplete(
        hitObservationFor(engine.state().seats[0], "SINGLE"),
      ),
    ).toBe(false);

    expect(engine.facts()).toEqual(factsBefore);
    expect(engine.state()).toEqual(stateBefore);
  });
});

describe("SinglesTrainingEngine.undo", () => {
  it("returns false when there is no history", () => {
    const engine = new SinglesTrainingEngine(config);
    expect(engine.undo()).toBe(false);
  });

  it("is an exact inverse of record over facts() when it opened a new turn", () => {
    const engine = new SinglesTrainingEngine(config);
    const before = engine.facts();
    engine.record(hitObservationFor(engine.state().seats[0], "SINGLE"));
    expect(engine.undo()).toBe(true);
    expect(engine.facts()).toEqual(before);
  });

  it("is an exact inverse of record over facts() when it extended the open turn", () => {
    const engine = new SinglesTrainingEngine(config);
    engine.record(hitObservationFor(engine.state().seats[0], "SINGLE"));
    const before = engine.facts();
    engine.record(hitObservationFor(engine.state().seats[0], "SINGLE"));
    expect(engine.undo()).toBe(true);
    expect(engine.facts()).toEqual(before);
  });

  it("does not push a phantom dart when record is rejected on a finished session", () => {
    const engine = new SinglesTrainingEngine(config);
    for (let visit = 0; visit < 20; visit++) {
      engine.record(hitObservationFor(engine.state().seats[0], "TREBLE"));
      engine.record(hitObservationFor(engine.state().seats[0], "TREBLE"));
      engine.record(hitObservationFor(engine.state().seats[0], "TREBLE"));
    }
    engine.record(hitObservationFor(engine.state().seats[0], "DOUBLE"));
    engine.record(hitObservationFor(engine.state().seats[0], "DOUBLE"));
    engine.record(hitObservationFor(engine.state().seats[0], "DOUBLE"));
    expect(engine.isComplete()).toBe(true);

    expect(() =>
      engine.record(hitObservationFor(engine.state().seats[0], "DOUBLE")),
    ).toThrow();

    expect(engine.undo()).toBe(true);
    expect(engine.isComplete()).toBe(false);
    expect(engine.state().seats[0].totalPoints).toBe(184);
    expect(engine.undo()).toBe(true);
    expect(engine.state().seats[0].totalPoints).toBe(182);
  });

  it("reverts a single dart", () => {
    const engine = new SinglesTrainingEngine(config);
    engine.record({
      hitTargetNumber: 1,
      hitZoneKey: "SINGLE",
      locationX: null,
      locationY: null,
    });
    expect(engine.undo()).toBe(true);
    expect(engine.state().seats[0].totalPoints).toBe(0);
  });

  it("reverts the 3rd dart of a visit, restoring the mid-visit total, then can still resolve the visit", () => {
    const engine = new SinglesTrainingEngine(config);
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
    const afterThird = engine.record({
      hitTargetNumber: 1,
      hitZoneKey: "SINGLE",
      locationX: null,
      locationY: null,
    });
    expect(afterThird.seats[0].totalPoints).toBe(3);
    expect(afterThird.seats[0].targetIndex).toBe(1);

    expect(engine.undo()).toBe(true);
    expect(engine.state().seats[0].totalPoints).toBe(2);
    expect(
      targetAt(numbersPath(), engine.state().seats[0].targetIndex),
    ).toEqual({
      kind: "NUMBER",
      number: 1,
    });

    const resumed = engine.record({
      hitTargetNumber: 1,
      hitZoneKey: "MISS",
      locationX: null,
      locationY: null,
    });
    expect(resumed.seats[0].totalPoints).toBe(2);
    expect(resumed.seats[0].targetIndex).toBe(1);
    expect(resumed.seats[0].dartsThisVisit).toBe(0);
  });

  it("reverts the completing dart, allowing the engine to be marked complete again on redo", () => {
    const engine = new SinglesTrainingEngine(config);
    for (let visit = 0; visit < 20; visit++) {
      engine.record(hitObservationFor(engine.state().seats[0], "TREBLE"));
      engine.record(hitObservationFor(engine.state().seats[0], "TREBLE"));
      engine.record(hitObservationFor(engine.state().seats[0], "TREBLE"));
    }
    engine.record(hitObservationFor(engine.state().seats[0], "DOUBLE"));
    engine.record(hitObservationFor(engine.state().seats[0], "DOUBLE"));
    expect(engine.isComplete()).toBe(false);
    engine.record(hitObservationFor(engine.state().seats[0], "DOUBLE"));
    expect(engine.isComplete()).toBe(true);
    expect(engine.state().seats[0].totalPoints).toBe(186);

    expect(engine.undo()).toBe(true);
    expect(engine.isComplete()).toBe(false);
    expect(engine.state().seats[0].totalPoints).toBe(184);

    const resumed = engine.record(
      hitObservationFor(engine.state().seats[0], "DOUBLE"),
    );
    expect(engine.isComplete()).toBe(true);
    expect(resumed.seats[0].totalPoints).toBe(186);
  });

  it("walks back across multiple visits with repeated undos", () => {
    const engine = new SinglesTrainingEngine(config);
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
    expect(engine.state().seats[0].totalPoints).toBe(4);
    expect(
      targetAt(numbersPath(), engine.state().seats[0].targetIndex),
    ).toEqual({
      kind: "NUMBER",
      number: 2,
    });

    expect(engine.undo()).toBe(true);
    expect(engine.undo()).toBe(true);
    expect(engine.undo()).toBe(true);
    expect(engine.undo()).toBe(true);
    expect(engine.state().seats[0].totalPoints).toBe(0);
    expect(
      targetAt(numbersPath(), engine.state().seats[0].targetIndex),
    ).toEqual({
      kind: "NUMBER",
      number: 1,
    });
    expect(engine.undo()).toBe(false);
  });

  it("rehydrates from persisted facts and continues to undo across the boundary", () => {
    const first = singlesTrainingEngineFactory.create(config);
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

    const resumed = singlesTrainingEngineFactory.create(config, first.facts());
    resumed.record({
      hitTargetNumber: 1,
      hitZoneKey: "SINGLE",
      locationX: null,
      locationY: null,
    });
    expect(resumed.state().seats[0].totalPoints).toBe(3);

    expect(resumed.undo()).toBe(true);
    expect(resumed.facts().turns[0].darts).toHaveLength(2);
    expect(resumed.state().seats[0].totalPoints).toBe(2);
  });
});

describe("applySinglesTrainingDart — order-dependent completion", () => {
  it("does not complete on the first (bull) visit under a HIGH_TO_LOW order", () => {
    const highToLowConfig: Seated<SinglesSnapshot> = {
      ...config,
      orderMode: "HIGH_TO_LOW",
      targetOrder: [
        25, 20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2,
        1,
      ],
    };
    let state = initialSeat();
    for (let dart = 0; dart < 3; dart++) {
      state = applySinglesTrainingDart(highToLowConfig, state, {
        hitTargetNumber: 25,
        hitZoneKey: "OUTER_BULL",
        locationX: null,
        locationY: null,
      });
    }
    expect(state.status).toBe("IN_PROGRESS");
    expect(state.targetIndex).toBe(1);
  });

  it("completes on the last target of a RANDOM order even though it is not BULL", () => {
    const randomConfig: Seated<SinglesSnapshot> = {
      ...config,
      orderMode: "RANDOM",
      targetOrder: [
        25, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19,
        20,
      ],
    };
    const twoDartsIn: SinglesTrainingSeatState = {
      participantRef: "participant-1",
      sideKey: "A",
      targetIndex: 20,
      totalPoints: 0,
      dartsThisVisit: 2,
      hitsThisVisit: 0,
      status: "IN_PROGRESS",
    };
    const next = applySinglesTrainingDart(randomConfig, twoDartsIn, {
      hitTargetNumber: 20,
      hitZoneKey: "SINGLE",
      locationX: null,
      locationY: null,
    });
    expect(next.status).toBe("COMPLETE");
  });
});

describe("SinglesTrainingEngine — 1v1", () => {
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
  const twoSeatConfig: Seated<SinglesSnapshot> = {
    orderMode: "LOW_TO_HIGH",
    targetOrder: Array.from({ length: 20 }, (_, i) => i + 1).concat(25),
    difficulty: "EASY",
    pointsSingle: 1,
    pointsDouble: 2,
    pointsTreble: 3,
    seats: twoSeats,
  };

  function dart(number: number, zone: DartZoneKey): DartObservation {
    return {
      hitTargetNumber: number,
      hitZoneKey: zone,
      locationX: null,
      locationY: null,
    };
  }

  it("both seats play all 21 targets, higher training-point total wins", () => {
    const engine = new SinglesTrainingEngine(twoSeatConfig);
    for (let round = 0; round < 21; round++) {
      const number = round < 20 ? round + 1 : 25;
      for (let d = 0; d < 3; d++) engine.record(dart(number, "TREBLE")); // p1: max points every visit
      for (let d = 0; d < 3; d++) engine.record(dart(number, "MISS")); // p2: zero every visit
    }
    const state = engine.state();
    expect(state.status).toBe("COMPLETE");
    expect(state.winningSideKey).toBe("A");
  });

  it("alternates seats strictly A, B, A, B, ... across every visit, never skipping ahead", () => {
    const engine = new SinglesTrainingEngine(twoSeatConfig);
    expect(engine.state().activeParticipantRef).toBe("p1");
    for (let d = 0; d < 3; d++) engine.record(dart(1, "MISS"));
    expect(engine.state().activeParticipantRef).toBe("p2");
    for (let d = 0; d < 3; d++) engine.record(dart(1, "MISS"));
    expect(engine.state().activeParticipantRef).toBe("p1");
  });

  it("undo crossing the seat boundary restores the previous active seat, not the next one", () => {
    const engine = new SinglesTrainingEngine(twoSeatConfig);
    for (let d = 0; d < 3; d++) engine.record(dart(1, "MISS")); // p1's visit closes
    expect(engine.state().activeParticipantRef).toBe("p2");
    engine.record(dart(1, "MISS")); // p2's 1st dart of a new visit

    expect(engine.undo()).toBe(true); // pops p2's only dart, removing p2's open turn
    expect(engine.state().activeParticipantRef).toBe("p2"); // still p2's turn to play

    expect(engine.undo()).toBe(true); // pops p1's 3rd dart, reopening p1's visit
    expect(engine.state().activeParticipantRef).toBe("p1");
    expect(engine.state().seats[0].dartsThisVisit).toBe(2);
  });

  it("stays IN_PROGRESS once one seat finishes its 21st target while the other has not", () => {
    const engine = new SinglesTrainingEngine(twoSeatConfig);
    for (let round = 0; round < 21; round++) {
      const number = round < 20 ? round + 1 : 25;
      for (let d = 0; d < 3; d++) engine.record(dart(number, "MISS")); // p1
      if (round < 20) {
        for (let d = 0; d < 3; d++) engine.record(dart(number, "MISS")); // p2
      }
    }
    const state = engine.state();
    expect(state.seats[0].status).toBe("COMPLETE");
    expect(state.seats[1].status).toBe("IN_PROGRESS");
    expect(state.status).toBe("IN_PROGRESS");
    expect(state.winningSideKey).toBeNull();
    expect(state.activeParticipantRef).toBe("p2");
  });

  it("ties when both seats finish with an equal training-point total", () => {
    const engine = new SinglesTrainingEngine(twoSeatConfig);
    for (let round = 0; round < 21; round++) {
      const number = round < 20 ? round + 1 : 25;
      for (let d = 0; d < 3; d++) engine.record(dart(number, "MISS")); // p1
      for (let d = 0; d < 3; d++) engine.record(dart(number, "MISS")); // p2
    }
    const state = engine.state();
    expect(state.status).toBe("TIE");
    expect(state.winningSideKey).toBeNull();
  });

  it("wouldComplete becomes true only on the trailing seat's own final resolving dart", () => {
    const engine = new SinglesTrainingEngine(twoSeatConfig);
    for (let round = 0; round < 21; round++) {
      const number = round < 20 ? round + 1 : 25;
      for (let d = 0; d < 3; d++) engine.record(dart(number, "TREBLE")); // p1
      const dartsForP2 = round < 20 ? 3 : 2;
      for (let d = 0; d < dartsForP2; d++) engine.record(dart(number, "MISS")); // p2
    }

    expect(engine.state().seats[0].status).toBe("COMPLETE");
    expect(engine.state().seats[1].status).toBe("IN_PROGRESS");
    expect(engine.wouldComplete(dart(25, "MISS"))).toBe(true);

    const finished = engine.record(dart(25, "MISS"));
    expect(finished.status).toBe("COMPLETE");
  });
});

/**
 * Self-review regression (Task 17): confirms the per-seat `status` guard the
 * brief's `record()` already carries is sufficient to keep a decided 1v1
 * match's fact log immutable — no separate match-level guard (unlike
 * `ScoreTrainingEngine.isMatchDecided()` or `TuodEngine`'s `isComplete()`
 * check) is needed, because every seat carries its own genuine `status` and
 * both seats always take the identical, fixed number of visits (21) in
 * strict alternation with no race/instant-win shortcut. Once the match is
 * COMPLETE/TIE, EVERY seat is COMPLETE by the fold's own `allComplete`
 * definition, so whichever seat `activeSeat()` names next is necessarily
 * COMPLETE too, and `record()`'s existing per-seat check throws — this is
 * the mirror image of `AroundTheClockEngine`, which needs no separate guard
 * for the same reason, and the opposite of `ShanghaiEngine`, whose race
 * short-circuit needs one because a race can end the match while the OTHER
 * seat's own status still reads `IN_PROGRESS`. Singles Training composes no
 * `raceWinner` — score-compare only — so that gap does not apply to the
 * no-fail path exercised here. HARD/EXTREME's elimination reintroduces
 * exactly that gap once a seat fails, which is why `record()`/
 * `wouldComplete()` now also carry Bob's-27-style top-level match-status
 * guards (see `SinglesTrainingEngine — HARD/EXTREME 1v1 elimination`).
 */
describe("SinglesTrainingEngine — 1v1 completion guard", () => {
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
  const twoSeatConfig: Seated<SinglesSnapshot> = {
    orderMode: "LOW_TO_HIGH",
    targetOrder: Array.from({ length: 20 }, (_, i) => i + 1).concat(25),
    difficulty: "EASY",
    pointsSingle: 1,
    pointsDouble: 2,
    pointsTreble: 3,
    seats: twoSeats,
  };

  function dart(number: number, zone: DartZoneKey): DartObservation {
    return {
      hitTargetNumber: number,
      hitZoneKey: zone,
      locationX: null,
      locationY: null,
    };
  }

  it("throws on a stray record() once both seats have completed, leaving the fact log untouched", () => {
    const engine = new SinglesTrainingEngine(twoSeatConfig);
    for (let round = 0; round < 21; round++) {
      const number = round < 20 ? round + 1 : 25;
      for (let d = 0; d < 3; d++) engine.record(dart(number, "MISS"));
      for (let d = 0; d < 3; d++) engine.record(dart(number, "MISS"));
    }
    expect(engine.state().status).toBe("TIE");
    const factsBefore = engine.facts();

    expect(() => engine.record(dart(1, "MISS"))).toThrow(
      "Cannot record a dart once the match has ended; undo first to correct it.",
    );

    expect(engine.facts()).toEqual(factsBefore);
    expect(engine.state().status).toBe("TIE");
  });

  it("wouldComplete is false once the match has already been decided by score-compare", () => {
    const engine = new SinglesTrainingEngine(twoSeatConfig);
    for (let round = 0; round < 21; round++) {
      const number = round < 20 ? round + 1 : 25;
      for (let d = 0; d < 3; d++) engine.record(dart(number, "MISS"));
      for (let d = 0; d < 3; d++) engine.record(dart(number, "MISS"));
    }
    expect(engine.isComplete()).toBe(true);
    expect(engine.wouldComplete(dart(1, "MISS"))).toBe(false);
  });
});

describe("Singles Training dart facts", () => {
  it("records the board score, never the ruleset's training points", () => {
    const engine = new SinglesTrainingEngine(config);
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
    expect(engine.state().seats[0].totalPoints).toBe(config.pointsTreble);
  });

  it("undo removes the visit entirely once its only dart goes", () => {
    const engine = new SinglesTrainingEngine(config);
    engine.record({
      hitTargetNumber: 1,
      hitZoneKey: "SINGLE",
      locationX: null,
      locationY: null,
    });

    expect(engine.undo()).toBe(true);
    expect(engine.facts().turns).toEqual([]);
    expect(engine.undo()).toBe(false);
  });
});

describe("SinglesTrainingEngine — exerciseBlockStage wiring (F40)", () => {
  it("still opens the log under the EXERCISE_BLOCK stage", () => {
    const engine = singlesTrainingEngineFactory.create(config);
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

describe("applySinglesTrainingDart — HARD/EXTREME mandatory-hit failure", () => {
  const hardConfig: Seated<SinglesV2Snapshot> = {
    ...config,
    difficulty: "HARD",
  };
  const extremeConfig: Seated<SinglesV2Snapshot> = {
    ...config,
    difficulty: "EXTREME",
  };

  it("HARD: a visit with zero hits ends the seat as LOST", () => {
    let state = initialSeat();
    state = applySinglesTrainingDart(
      hardConfig,
      state,
      missObservationFor(state),
    );
    state = applySinglesTrainingDart(
      hardConfig,
      state,
      missObservationFor(state),
    );
    state = applySinglesTrainingDart(
      hardConfig,
      state,
      missObservationFor(state),
    );
    expect(state.status).toBe("LOST");
    expect(state.hitsThisVisit).toBe(0);
  });

  it("HARD: a visit with exactly one hit survives and advances", () => {
    let state = initialSeat();
    state = applySinglesTrainingDart(
      hardConfig,
      state,
      hitObservationFor(state, "SINGLE"),
    );
    state = applySinglesTrainingDart(
      hardConfig,
      state,
      missObservationFor(state),
    );
    state = applySinglesTrainingDart(
      hardConfig,
      state,
      missObservationFor(state),
    );
    expect(state.status).toBe("IN_PROGRESS");
    expect(state.targetIndex).toBe(1);
  });

  it("EXTREME: a visit with exactly one hit still ends the seat as LOST", () => {
    let state = initialSeat();
    state = applySinglesTrainingDart(
      extremeConfig,
      state,
      hitObservationFor(state, "SINGLE"),
    );
    state = applySinglesTrainingDart(
      extremeConfig,
      state,
      missObservationFor(state),
    );
    state = applySinglesTrainingDart(
      extremeConfig,
      state,
      missObservationFor(state),
    );
    expect(state.status).toBe("LOST");
  });

  it("EXTREME: a visit with two hits survives and advances", () => {
    let state = initialSeat();
    state = applySinglesTrainingDart(
      extremeConfig,
      state,
      hitObservationFor(state, "SINGLE"),
    );
    state = applySinglesTrainingDart(
      extremeConfig,
      state,
      hitObservationFor(state, "DOUBLE"),
    );
    state = applySinglesTrainingDart(
      extremeConfig,
      state,
      missObservationFor(state),
    );
    expect(state.status).toBe("IN_PROGRESS");
    expect(state.targetIndex).toBe(1);
  });

  it("HARD: failing on the final BULL visit ends LOST, not COMPLETE", () => {
    const bullTwoDartsIn: SinglesTrainingSeatState = {
      participantRef: "participant-1",
      sideKey: "A",
      targetIndex: 20,
      totalPoints: 100,
      dartsThisVisit: 2,
      hitsThisVisit: 0,
      status: "IN_PROGRESS",
    };
    const next = applySinglesTrainingDart(hardConfig, bullTwoDartsIn, {
      hitTargetNumber: 25,
      hitZoneKey: "MISS",
      locationX: null,
      locationY: null,
    });
    expect(next.status).toBe("LOST");
  });
});

describe("SinglesTrainingEngine — HARD/EXTREME solo elimination", () => {
  const hardConfig: Seated<SinglesV2Snapshot> = {
    ...config,
    difficulty: "HARD",
  };

  function missDart(number: number): DartObservation {
    return {
      hitTargetNumber: number,
      hitZoneKey: "MISS",
      locationX: null,
      locationY: null,
    };
  }

  it("ends the whole session as LOST when the solo seat fails a visit", () => {
    const engine = new SinglesTrainingEngine(hardConfig);
    engine.record(missDart(1));
    engine.record(missDart(1));
    const state = engine.record(missDart(1));

    expect(state.status).toBe("LOST");
    expect(state.winningSideKey).toBeNull();
    expect(state.seats[0].status).toBe("LOST");
    expect(engine.isComplete()).toBe(true);
  });

  it("rejects a stray record() once the solo seat has failed, leaving the fact log untouched", () => {
    const engine = new SinglesTrainingEngine(hardConfig);
    engine.record(missDart(1));
    engine.record(missDart(1));
    engine.record(missDart(1));
    const factsBefore = engine.facts();

    expect(() => engine.record(missDart(2))).toThrow();
    expect(engine.facts()).toEqual(factsBefore);
  });

  it("undo reverts a LOST solo session back to IN_PROGRESS", () => {
    const engine = new SinglesTrainingEngine(hardConfig);
    engine.record(missDart(1));
    engine.record(missDart(1));
    engine.record(missDart(1));
    expect(engine.isComplete()).toBe(true);

    expect(engine.undo()).toBe(true);
    expect(engine.isComplete()).toBe(false);
    expect(engine.state().seats[0].status).toBe("IN_PROGRESS");

    const resumed = engine.record({
      hitTargetNumber: 1,
      hitZoneKey: "SINGLE",
      locationX: null,
      locationY: null,
    });
    expect(resumed.seats[0].status).toBe("IN_PROGRESS");
  });

  it("wouldComplete reports true for the dart that would trigger elimination", () => {
    const engine = new SinglesTrainingEngine(hardConfig);
    engine.record(missDart(1));
    engine.record(missDart(1));
    expect(engine.wouldComplete(missDart(1))).toBe(true);
  });
});

describe("SinglesTrainingEngine — HARD/EXTREME 1v1 elimination", () => {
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
  const hardTwoSeatConfig: Seated<SinglesV2Snapshot> = {
    orderMode: "LOW_TO_HIGH",
    targetOrder: Array.from({ length: 20 }, (_, i) => i + 1).concat(25),
    difficulty: "HARD",
    pointsSingle: 1,
    pointsDouble: 2,
    pointsTreble: 3,
    seats: twoSeats,
  };

  function dart(number: number, zone: DartZoneKey): DartObservation {
    return {
      hitTargetNumber: number,
      hitZoneKey: zone,
      locationX: null,
      locationY: null,
    };
  }

  it("ends the match immediately when one seat fails, even though the other seat is still IN_PROGRESS", () => {
    const engine = new SinglesTrainingEngine(hardTwoSeatConfig);
    for (let d = 0; d < 3; d++) engine.record(dart(1, "SINGLE")); // p1 survives target 1
    for (let d = 0; d < 3; d++) engine.record(dart(1, "MISS")); // p2 fails target 1

    const state = engine.state();
    expect(state.seats[1].status).toBe("LOST");
    expect(state.seats[0].status).toBe("IN_PROGRESS");
    expect(state.status).toBe("COMPLETE");
    expect(state.winningSideKey).toBe("A");
  });

  it("rejects a stray record() from the surviving seat once the match has ended by elimination", () => {
    const engine = new SinglesTrainingEngine(hardTwoSeatConfig);
    for (let d = 0; d < 3; d++) engine.record(dart(1, "SINGLE"));
    for (let d = 0; d < 3; d++) engine.record(dart(1, "MISS"));
    const factsBefore = engine.facts();

    expect(() => engine.record(dart(2, "SINGLE"))).toThrow();
    expect(engine.facts()).toEqual(factsBefore);
  });

  it("normal score-compare behavior is unchanged when nobody fails under HARD", () => {
    const engine = new SinglesTrainingEngine(hardTwoSeatConfig);
    for (let round = 0; round < 21; round++) {
      const seatA = engine.state().seats[0];
      for (let d = 0; d < 3; d++) {
        engine.record(hitObservationFor(seatA, "DOUBLE"));
      }
      const seatB = engine.state().seats[1];
      for (let d = 0; d < 3; d++) {
        engine.record(hitObservationFor(seatB, "SINGLE"));
      }
    }
    const state = engine.state();
    expect(state.status).toBe("COMPLETE");
    expect(state.winningSideKey).toBe("A");
  });
});

describe("foldSinglesTrainingState", () => {
  it("reproduces the engine's own state() for an equivalent fact log", () => {
    const engine = singlesTrainingEngineFactory.create(config);
    engine.record(hitObservationFor(engine.state().seats[0], "SINGLE"));
    engine.record(hitObservationFor(engine.state().seats[0], "SINGLE"));
    engine.record(hitObservationFor(engine.state().seats[0], "SINGLE"));

    const expected = engine.state();
    const folded = foldSinglesTrainingState(engine.facts(), config);

    expect(folded).toEqual(expected);
  });
});

describe("singlesTrainingV3EngineFactory", () => {
  it("registers itself under SINGLES_V3", () => {
    expect(singlesTrainingV3EngineFactory.rulesetVersionKey).toBe("SINGLES_V3");
    expect(getEngineFactory("SINGLES_V3")).toBe(singlesTrainingV3EngineFactory);
  });

  it("builds a SinglesTrainingEngine bound to SINGLES_V3, with STANDARD behaving exactly like V2", () => {
    const v3Config: Seated<SinglesV3Snapshot> = {
      ...config,
      difficulty: "EASY",
      scoringMode: "STANDARD",
    };
    const engine = singlesTrainingV3EngineFactory.create(v3Config);
    expect(engine).toBeInstanceOf(SinglesTrainingEngine);
    expect(engine.rulesetVersionKey).toBe("SINGLES_V3");
    expect(engine.state()).toEqual(initialSinglesTrainingState(v3Config));
  });

  it("scores a TREBLE hit via standardPointsFor's dispatch, identically to V2's ring ladder", () => {
    const v3Config: Seated<SinglesV3Snapshot> = {
      ...config,
      scoringMode: "STANDARD",
    };
    const engine = singlesTrainingV3EngineFactory.create(v3Config);
    engine.record({
      hitTargetNumber: 1,
      hitZoneKey: "TREBLE",
      locationX: null,
      locationY: null,
    });
    expect(engine.state().seats[0].totalPoints).toBe(3);
  });
});

describe("applySinglesTrainingDart — ACCURACY scoring mode", () => {
  const accuracyConfig: Seated<SinglesV3Snapshot> = {
    ...config,
    scoringMode: "ACCURACY",
  };

  it("scores 1 point for an OUTER_SINGLE hit on the right number", () => {
    const state = initialSeat();
    const next = applySinglesTrainingDart(accuracyConfig, state, {
      hitTargetNumber: 1,
      hitZoneKey: "OUTER_SINGLE",
      locationX: 0,
      locationY: 0,
    });
    expect(next.totalPoints).toBe(1);
  });

  it("scores 0 for an INNER_SINGLE hit on the right number", () => {
    const state = initialSeat();
    const next = applySinglesTrainingDart(accuracyConfig, state, {
      hitTargetNumber: 1,
      hitZoneKey: "INNER_SINGLE",
      locationX: 0,
      locationY: 0,
    });
    expect(next.totalPoints).toBe(0);
  });

  it("scores 0 for a DOUBLE hit on the right number", () => {
    const state = initialSeat();
    const next = applySinglesTrainingDart(accuracyConfig, state, {
      hitTargetNumber: 1,
      hitZoneKey: "DOUBLE",
      locationX: 0,
      locationY: 0,
    });
    expect(next.totalPoints).toBe(0);
  });

  it("scores 0 for a TREBLE hit on the right number", () => {
    const state = initialSeat();
    const next = applySinglesTrainingDart(accuracyConfig, state, {
      hitTargetNumber: 1,
      hitZoneKey: "TREBLE",
      locationX: 0,
      locationY: 0,
    });
    expect(next.totalPoints).toBe(0);
  });

  it("scores 0 for a MISS", () => {
    const state = initialSeat();
    const next = applySinglesTrainingDart(accuracyConfig, state, {
      hitTargetNumber: 1,
      hitZoneKey: "MISS",
      locationX: null,
      locationY: null,
    });
    expect(next.totalPoints).toBe(0);
  });

  it("scores 0 for a genuine hit on the wrong number", () => {
    const state = initialSeat();
    const next = applySinglesTrainingDart(accuracyConfig, state, {
      hitTargetNumber: 20,
      hitZoneKey: "OUTER_SINGLE",
      locationX: 0,
      locationY: 0,
    });
    expect(next.totalPoints).toBe(0);
  });

  it("scores 1 point for an OUTER_BULL hit on the bull visit", () => {
    const bullState: SinglesTrainingSeatState = {
      participantRef: "participant-1",
      sideKey: "A",
      targetIndex: 20,
      totalPoints: 0,
      dartsThisVisit: 0,
      hitsThisVisit: 0,
      status: "IN_PROGRESS",
    };
    const next = applySinglesTrainingDart(accuracyConfig, bullState, {
      hitTargetNumber: 25,
      hitZoneKey: "OUTER_BULL",
      locationX: 0,
      locationY: 0,
    });
    expect(next.totalPoints).toBe(1);
  });

  it("scores 1 point for an INNER_BULL hit on the bull visit — bull always a point, no inner/outer distinction", () => {
    const bullState: SinglesTrainingSeatState = {
      participantRef: "participant-1",
      sideKey: "A",
      targetIndex: 20,
      totalPoints: 0,
      dartsThisVisit: 0,
      hitsThisVisit: 0,
      status: "IN_PROGRESS",
    };
    const next = applySinglesTrainingDart(accuracyConfig, bullState, {
      hitTargetNumber: 25,
      hitZoneKey: "INNER_BULL",
      locationX: 0,
      locationY: 0,
    });
    expect(next.totalPoints).toBe(1);
  });

  it("scores 0 for a MISS on the bull visit", () => {
    const bullState: SinglesTrainingSeatState = {
      participantRef: "participant-1",
      sideKey: "A",
      targetIndex: 20,
      totalPoints: 0,
      dartsThisVisit: 0,
      hitsThisVisit: 0,
      status: "IN_PROGRESS",
    };
    const next = applySinglesTrainingDart(accuracyConfig, bullState, {
      hitTargetNumber: 25,
      hitZoneKey: "MISS",
      locationX: null,
      locationY: null,
    });
    expect(next.totalPoints).toBe(0);
  });
});

describe("applySinglesTrainingDart — scoringMode absence defaults to STANDARD", () => {
  it("V1/V2 configs (no scoringMode key) score via the STANDARD ring ladder, not ACCURACY", () => {
    const state = initialSeat();
    const next = applySinglesTrainingDart(config, state, {
      hitTargetNumber: 1,
      hitZoneKey: "DOUBLE",
      locationX: null,
      locationY: null,
    });
    expect(next.totalPoints).toBe(2);
  });
});

describe("activeTargetOf", () => {
  it("reads NUMBER 1 off the default ascending path at the starting index", () => {
    expect(activeTargetOf(initialSeat(), config)).toEqual({
      kind: "NUMBER",
      number: 1,
    });
  });

  it("reads NUMBER 20 first under a High->Low target_order (V2)", () => {
    const highToLowV2Config: Seated<SinglesV2Snapshot> = {
      ...config,
      difficulty: "EASY",
      orderMode: "HIGH_TO_LOW",
      targetOrder: [
        20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1,
        25,
      ],
    };
    expect(activeTargetOf(initialSeat(), highToLowV2Config)).toEqual({
      kind: "NUMBER",
      number: 20,
    });
  });

  it("reads BULL at the path's last index", () => {
    const bullState: SinglesTrainingSeatState = {
      ...initialSeat(),
      targetIndex: 20,
    };
    expect(activeTargetOf(bullState, config)).toEqual({ kind: "BULL" });
  });

  it("agrees with applySinglesTrainingDart's own inline targeting after an advance", () => {
    let state = initialSeat();
    state = applySinglesTrainingDart(
      config,
      state,
      hitObservationFor(state, "SINGLE"),
    );
    state = applySinglesTrainingDart(
      config,
      state,
      hitObservationFor(state, "SINGLE"),
    );
    state = applySinglesTrainingDart(
      config,
      state,
      hitObservationFor(state, "SINGLE"),
    );
    expect(activeTargetOf(state, config)).toEqual({
      kind: "NUMBER",
      number: 2,
    });
  });
});

describe("applySinglesTrainingDart — HARD combined with ACCURACY", () => {
  const accuracyHardConfig: Seated<SinglesV3Snapshot> = {
    ...config,
    difficulty: "HARD",
    scoringMode: "ACCURACY",
  };

  it("a visit landing an INNER_SINGLE (0 accuracy points) still counts as a hit for the mandatory-hit bust check", () => {
    let state = initialSeat();
    state = applySinglesTrainingDart(accuracyHardConfig, state, {
      hitTargetNumber: 1,
      hitZoneKey: "INNER_SINGLE",
      locationX: 0,
      locationY: 0,
    });
    state = applySinglesTrainingDart(accuracyHardConfig, state, {
      hitTargetNumber: 1,
      hitZoneKey: "MISS",
      locationX: null,
      locationY: null,
    });
    state = applySinglesTrainingDart(accuracyHardConfig, state, {
      hitTargetNumber: 1,
      hitZoneKey: "MISS",
      locationX: null,
      locationY: null,
    });
    expect(state.status).toBe("IN_PROGRESS");
    expect(state.totalPoints).toBe(0);
    expect(state.targetIndex).toBe(1);
  });

  it("a visit with zero hits still ends the seat as LOST, independent of accuracy points", () => {
    let state = initialSeat();
    state = applySinglesTrainingDart(accuracyHardConfig, state, {
      hitTargetNumber: 1,
      hitZoneKey: "MISS",
      locationX: null,
      locationY: null,
    });
    state = applySinglesTrainingDart(accuracyHardConfig, state, {
      hitTargetNumber: 1,
      hitZoneKey: "MISS",
      locationX: null,
      locationY: null,
    });
    state = applySinglesTrainingDart(accuracyHardConfig, state, {
      hitTargetNumber: 1,
      hitZoneKey: "MISS",
      locationX: null,
      locationY: null,
    });
    expect(state.status).toBe("LOST");
  });
});

describe("Singles Training — Track kernel boundaries", () => {
  const at = (
    over: Partial<SinglesTrainingSeatState>,
  ): SinglesTrainingSeatState => ({
    participantRef: "participant-1",
    sideKey: "A",
    targetIndex: 4,
    totalPoints: 7,
    dartsThisVisit: 2,
    hitsThisVisit: 0,
    status: "IN_PROGRESS",
    ...over,
  });
  const dart = (
    hitTargetNumber: number | null,
    hitZoneKey: DartZoneKey,
  ): DartObservation => ({
    hitTargetNumber,
    hitZoneKey,
    locationX: null,
    locationY: null,
  });
  const v2 = (
    difficulty: SinglesV2Snapshot["difficulty"],
  ): Seated<SinglesV2Snapshot> => ({ ...config, difficulty });
  const v3 = (over: Partial<SinglesV3Snapshot>): Seated<SinglesV3Snapshot> => ({
    ...config,
    difficulty: "EASY",
    scoringMode: "STANDARD",
    ...over,
  });
  const SEATS_DUO = [
    SEATS[0],
    {
      ...SEATS[0],
      participantRef: "participant-2",
      displayName: "P2",
      sideKey: "B",
    },
  ];

  it("1: a blank BULL visit under HARD loses, not completes", () => {
    expect(
      applySinglesTrainingDart(
        v2("HARD"),
        at({ targetIndex: 20 }),
        dart(null, "MISS"),
      ),
    ).toEqual(at({ targetIndex: 20, dartsThisVisit: 0, status: "LOST" }));
  });

  it("2: EXTREME with one hit loses but keeps that hit's points", () => {
    expect(
      applySinglesTrainingDart(v2("EXTREME"), at({}), dart(5, "TREBLE")),
    ).toEqual(at({ totalPoints: 10, dartsThisVisit: 0, status: "LOST" }));
  });

  it("3: ACCURACY counts an inner single as a HARD hit but scores it 0", () => {
    const hard = v3({ difficulty: "HARD", scoringMode: "ACCURACY" });
    expect(
      applySinglesTrainingDart(hard, at({}), dart(5, "INNER_SINGLE")),
    ).toEqual(at({ targetIndex: 5, dartsThisVisit: 0 }));
    expect(
      applySinglesTrainingDart(
        hard,
        at({ dartsThisVisit: 0 }),
        dart(5, "OUTER_SINGLE"),
      ),
    ).toEqual(at({ totalPoints: 8, dartsThisVisit: 1, hitsThisVisit: 1 }));
    expect(
      applySinglesTrainingDart(
        hard,
        at({ dartsThisVisit: 0 }),
        dart(5, "SINGLE"),
      ),
    ).toEqual(at({ dartsThisVisit: 1, hitsThisVisit: 1 }));
  });

  it("4: a duo elimination ends the match mid-rotation with the match-ended refusal", () => {
    const engine = new SinglesTrainingEngine(
      { ...v2("HARD"), seats: SEATS_DUO },
      undefined,
      "SINGLES_V2",
    );
    expect(engine.wouldComplete(dart(null, "MISS"))).toBe(false);
    engine.record(dart(null, "MISS"));
    engine.record(dart(null, "MISS"));
    expect(engine.wouldComplete(dart(null, "MISS"))).toBe(true);
    const state = engine.record(dart(null, "MISS"));
    expect(state.status).toBe("COMPLETE");
    expect(state.winningSideKey).toBe("B");
    expect(state.seats[1].status).toBe("IN_PROGRESS");
    expect(() => engine.record(dart(1, "SINGLE"))).toThrow(
      "Cannot record a dart once the match has ended; undo first to correct it.",
    );
  });

  it("5: V2 and V3 factories rehydrate with their own key, as the one class", () => {
    for (const [factory, key] of [
      [singlesTrainingV2EngineFactory, "SINGLES_V2"],
      [singlesTrainingV3EngineFactory, "SINGLES_V3"],
    ] as const) {
      const cfg = v3({});
      const first = factory.create(cfg);
      first.record(dart(1, "SINGLE"));
      const resumed = factory.create(cfg, first.facts());
      expect(factory.rulesetVersionKey).toBe(key);
      expect(resumed.rulesetVersionKey).toBe(key);
      expect(resumed).toBeInstanceOf(SinglesTrainingEngine);
      expect(resumed.state()).toEqual(first.state());
    }
  });
});

describe("SinglesTrainingEngine — three-dart visit boundary", () => {
  it("closes a visit on its third dart and opens a new turn on the fourth", () => {
    const engine = new SinglesTrainingEngine(config);
    for (let thrown = 0; thrown < 3; thrown++)
      engine.record(missObservationFor(engine.state().seats[0]));
    const closed = engine.facts().turns;
    expect(closed).toHaveLength(1);
    expect(closed[0].darts).toHaveLength(3);
    expect(closed[0].completedAt).not.toBeNull();
    engine.record(missObservationFor(engine.state().seats[0]));
    const reopened = engine.facts().turns;
    expect(reopened).toHaveLength(2);
    expect(reopened[1].darts).toHaveLength(1);
    expect(reopened[1].completedAt).toBeNull();
  });
});

describe("Singles Training V4", () => {
  const NUMBERS = Array.from({ length: 20 }, (_, i) => i + 1);
  const DUO = [
    SEATS[0],
    {
      ...SEATS[0],
      participantRef: "participant-2",
      displayName: "P2",
      sideKey: "B",
    },
  ];
  const v4 = (
    over: Partial<Seated<SinglesV4Snapshot>> = {},
  ): Seated<SinglesV4Snapshot> => ({
    ...config,
    targetSet: "NUMBERS_AND_BULL",
    difficulty: "EASY",
    scoringMode: "STANDARD",
    ...over,
  });
  const numbersOnly = (
    over: Partial<Seated<SinglesV4Snapshot>> = {},
  ): Seated<SinglesV4Snapshot> =>
    v4({ targetSet: "NUMBERS_ONLY", targetOrder: NUMBERS, ...over });
  const dart = (
    hitTargetNumber: number | null,
    hitZoneKey: DartZoneKey,
  ): DartObservation => ({
    hitTargetNumber,
    hitZoneKey,
    locationX: null,
    locationY: null,
  });
  type Engine = ReturnType<typeof singlesTrainingV4EngineFactory.create>;
  /** Records one visit per target, all three darts in `zone`. */
  const throwVisits = (
    engine: Engine,
    targets: number[],
    zone: DartZoneKey,
  ) => {
    for (const target of targets)
      for (let thrown = 0; thrown < 3; thrown++)
        engine.record(dart(target, zone));
  };

  it("registers the shared engine class under SINGLES_V4", () => {
    expect(getEngineFactory("SINGLES_V4")).toBe(singlesTrainingV4EngineFactory);
    const engine = singlesTrainingV4EngineFactory.create(v4());
    expect(engine).toBeInstanceOf(SinglesTrainingEngine);
    expect(engine.rulesetVersionKey).toBe("SINGLES_V4");
  });

  it("folds one log under a default V4 exactly as V3 does", () => {
    const v3: Seated<SinglesV3Snapshot> = {
      ...config,
      difficulty: "EASY",
      scoringMode: "STANDARD",
    };
    const zones: DartZoneKey[] = ["SINGLE", "DOUBLE", "TREBLE", "MISS"];
    const engine = singlesTrainingV3EngineFactory.create(v3);
    config.targetOrder.forEach((target, index) => {
      for (let thrown = 0; thrown < 3; thrown++)
        engine.record(
          target === 25
            ? dart(25, "INNER_BULL")
            : dart(target, zones[(index + thrown) % 4]!),
        );
    });
    expect(engine.state().status).toBe("COMPLETE");
    expect(foldSinglesTrainingState(engine.facts(), v4())).toEqual(
      foldSinglesTrainingState(engine.facts(), v3),
    );
  });

  describe("PROFESSIONAL", () => {
    it("advances a visit whose three darts all hit, in any ring", () => {
      const engine = singlesTrainingV4EngineFactory.create(
        v4({ difficulty: "PROFESSIONAL" }),
      );
      for (const zone of ["SINGLE", "DOUBLE", "TREBLE"] as const)
        engine.record(dart(1, zone));
      expect(engine.state().seats[0]).toMatchObject({
        status: "IN_PROGRESS",
        targetIndex: 1,
        totalPoints: 6,
      });
    });

    it("ends the run on two hits and a bounce-out, keeping the points", () => {
      const engine = singlesTrainingV4EngineFactory.create(
        v4({ difficulty: "PROFESSIONAL" }),
      );
      engine.record(dart(1, "SINGLE"));
      engine.record(dart(1, "SINGLE"));
      expect(engine.wouldComplete(dart(null, "MISS"))).toBe(true);
      expect(engine.record(dart(null, "MISS")).seats[0]).toMatchObject({
        status: "LOST",
        targetIndex: 0,
        totalPoints: 2,
      });
    });

    it("plays out all three darts of a visit that opened with a miss", () => {
      const engine = singlesTrainingV4EngineFactory.create(
        v4({ difficulty: "PROFESSIONAL" }),
      );
      engine.record(dart(null, "MISS"));
      engine.record(dart(1, "SINGLE"));
      expect(engine.state().status).toBe("IN_PROGRESS");
    });

    it("gives a duo match to the seat that is still in", () => {
      const engine = singlesTrainingV4EngineFactory.create(
        v4({ difficulty: "PROFESSIONAL", seats: DUO }),
      );
      throwVisits(engine, [1], "SINGLE");
      engine.record(dart(1, "TREBLE"));
      engine.record(dart(1, "TREBLE"));
      const state = engine.record(dart(20, "SINGLE"));
      expect(state.status).toBe("COMPLETE");
      expect(state.winningSideKey).toBe("A");
    });
  });

  describe("NUMBERS_ONLY", () => {
    it("ends after 20 visits, with a perfect standard run at 180", () => {
      const engine = singlesTrainingV4EngineFactory.create(numbersOnly());
      throwVisits(engine, NUMBERS.slice(0, 19), "TREBLE");
      expect(engine.state().status).toBe("IN_PROGRESS");
      throwVisits(engine, [20], "TREBLE");
      expect(engine.state().status).toBe("COMPLETE");
      expect(engine.state().seats[0].totalPoints).toBe(180);
    });

    it("scores a perfect accuracy run at 60", () => {
      const engine = singlesTrainingV4EngineFactory.create(
        numbersOnly({ scoringMode: "ACCURACY" }),
      );
      throwVisits(engine, NUMBERS, "OUTER_SINGLE");
      expect(engine.state().seats[0].totalPoints).toBe(60);
    });

    it("runs High to Low from 20 down to 1", () => {
      const descending = [...NUMBERS].reverse();
      const engine = singlesTrainingV4EngineFactory.create(
        numbersOnly({ orderMode: "HIGH_TO_LOW", targetOrder: descending }),
      );
      throwVisits(engine, descending, "SINGLE");
      expect(engine.state().status).toBe("COMPLETE");
      expect(engine.state().seats[0].totalPoints).toBe(60);
    });

    it("reopens number 20 when the last dart is undone, and rebuilds alike", () => {
      const cfg = numbersOnly({ difficulty: "PROFESSIONAL" });
      const engine = singlesTrainingV4EngineFactory.create(cfg);
      throwVisits(engine, NUMBERS, "SINGLE");
      engine.undo();
      const { seats, status } = engine.state();
      expect(status).toBe("IN_PROGRESS");
      expect(activeTargetOf(seats[0], cfg)).toEqual({
        kind: "NUMBER",
        number: 20,
      });
      const resumed = singlesTrainingV4EngineFactory.create(
        cfg,
        engine.facts(),
      );
      expect(resumed.state()).toEqual(engine.state());
    });

    it.each(["EASY", "HARD", "EXTREME", "PROFESSIONAL"] as const)(
      "completes under %s with every scoring value",
      (difficulty) => {
        for (const [scoringMode, total] of [
          ["STANDARD", 60],
          ["ACCURACY", 60],
          ["ONE_EIGHTY", 60],
        ] as const) {
          const engine = singlesTrainingV4EngineFactory.create(
            numbersOnly({ difficulty, scoringMode }),
          );
          throwVisits(engine, NUMBERS, "OUTER_SINGLE");
          expect(engine.state().status).toBe("COMPLETE");
          expect(engine.state().seats[0].totalPoints).toBe(total);
        }
      },
    );
  });

  describe("ONE_EIGHTY", () => {
    it.each([
      ["SINGLE", 1],
      ["INNER_SINGLE", 1],
      ["OUTER_SINGLE", 1],
      ["DOUBLE", 1],
      ["TREBLE", 3],
      ["MISS", 0],
    ] as const)("scores a %s on the target %i", (zone, points) => {
      const engine = singlesTrainingV4EngineFactory.create(
        numbersOnly({ scoringMode: "ONE_EIGHTY" }),
      );
      expect(engine.record(dart(1, zone)).seats[0].totalPoints).toBe(points);
    });

    it("scores nothing for another number", () => {
      const engine = singlesTrainingV4EngineFactory.create(
        numbersOnly({ scoringMode: "ONE_EIGHTY" }),
      );
      expect(engine.record(dart(20, "TREBLE")).seats[0].totalPoints).toBe(0);
    });

    it("keeps its fixed values whatever ring points the config holds", () => {
      const engine = singlesTrainingV4EngineFactory.create(
        numbersOnly({ scoringMode: "ONE_EIGHTY", pointsDouble: 9 }),
      );
      expect(engine.record(dart(1, "DOUBLE")).seats[0].totalPoints).toBe(1);
    });

    it("totals 180 for a perfect run", () => {
      const engine = singlesTrainingV4EngineFactory.create(
        numbersOnly({ scoringMode: "ONE_EIGHTY" }),
      );
      throwVisits(engine, NUMBERS, "TREBLE");
      expect(engine.state().status).toBe("COMPLETE");
      expect(engine.state().seats[0].totalPoints).toBe(180);
    });

    it("reports equal duo totals as a tie", () => {
      const engine = singlesTrainingV4EngineFactory.create(
        numbersOnly({ scoringMode: "ONE_EIGHTY", seats: DUO }),
      );
      for (const target of NUMBERS)
        throwVisits(engine, [target, target], "SINGLE");
      const state = engine.state();
      expect(state.status).toBe("TIE");
      expect(state.seats.map((seat) => seat.totalPoints)).toEqual([60, 60]);
      expect(state.winningSideKey).toBeNull();
    });
  });
});

const MISS_DART: DartObservation = {
  hitTargetNumber: null,
  hitZoneKey: "MISS",
  locationX: null,
  locationY: null,
};

describe("Singles Training V5", () => {
  const timed = (
    over: Partial<Seated<SinglesV5Snapshot>> = {},
  ): Seated<SinglesV5Snapshot> => ({
    ...config,
    targetSet: "NUMBERS_ONLY",
    targetOrder: Array.from({ length: 20 }, (_, i) => i + 1),
    difficulty: "EASY",
    scoringMode: "STANDARD",
    durationType: "MINUTES",
    durationValue: 10,
    ...over,
  });
  type Engine = ReturnType<typeof singlesTrainingV5EngineFactory.create>;
  const throwRing = (engine: Engine, zone: DartZoneKey, count = 3) => {
    for (let i = 0; i < count; i += 1)
      engine.record({
        hitTargetNumber:
          zone === "MISS" ? null : seatOf(engine).targetIndex + 1,
        hitZoneKey: zone,
        locationX: null,
        locationY: null,
      });
  };
  const seatOf = (engine: Engine) => engine.state().seats[0]!;
  const fullRun = (engine: Engine, zone: DartZoneKey) => {
    for (let i = 0; i < 20; i += 1) throwRing(engine, zone);
  };

  it("is registered under SINGLES_V5", () => {
    expect(getEngineFactory("SINGLES_V5")).toBe(singlesTrainingV5EngineFactory);
    expect(
      singlesTrainingV5EngineFactory.create(timed()).rulesetVersionKey,
    ).toBe("SINGLES_V5");
  });

  it("starts a new run at the first target when a run is cleared", () => {
    const engine = singlesTrainingV5EngineFactory.create(timed());
    fullRun(engine, "SINGLE");
    expect(engine.isComplete()).toBe(false);
    expect(seatOf(engine)).toMatchObject({
      status: "IN_PROGRESS",
      targetIndex: 0,
      totalPoints: 0,
      runs: { ended: 1, completed: 1, best: 60 },
    });
  });

  it("starts a new run after a failed visit, without completing one", () => {
    const engine = singlesTrainingV5EngineFactory.create(
      timed({ difficulty: "HARD" }),
    );
    throwRing(engine, "TREBLE");
    throwRing(engine, "MISS");
    expect(engine.isComplete()).toBe(false);
    expect(seatOf(engine)).toMatchObject({
      targetIndex: 0,
      runs: { ended: 1, completed: 0, best: 9 },
    });
  });

  it("bestRunOf counts the run in progress", () => {
    const engine = singlesTrainingV5EngineFactory.create(timed());
    fullRun(engine, "SINGLE");
    throwRing(engine, "TREBLE");
    expect(bestRunOf(seatOf(engine))).toBe(60);
    for (let i = 0; i < 6; i += 1) throwRing(engine, "TREBLE");
    expect(bestRunOf(seatOf(engine))).toBe(63);
  });

  it("completes on expiry only once the open visit is closed", () => {
    const engine = new SinglesTrainingEngine(timed(), undefined, "SINGLES_V5");
    throwRing(engine, "SINGLE", 4);
    engine.expireTimer();
    expect(engine.isComplete()).toBe(false);
    expect(engine.wouldComplete({ ...MISS_DART })).toBe(false);
    throwRing(engine, "SINGLE", 1);
    expect(engine.wouldComplete({ ...MISS_DART })).toBe(true);
    throwRing(engine, "SINGLE", 1);
    expect(engine.state()).toMatchObject({
      status: "COMPLETE",
      timerExpired: true,
    });
  });

  it("does not predict completion before time is up", () => {
    const engine = singlesTrainingV5EngineFactory.create(timed());
    for (let i = 0; i < 19; i += 1) throwRing(engine, "SINGLE");
    throwRing(engine, "SINGLE", 2);
    expect(engine.wouldComplete({ ...MISS_DART })).toBe(false);
  });

  it("undoes back into the run that just ended", () => {
    const engine = singlesTrainingV5EngineFactory.create(timed());
    fullRun(engine, "SINGLE");
    engine.undo();
    expect(seatOf(engine)).toMatchObject({
      targetIndex: 19,
      totalPoints: 59,
      runs: { ended: 0, completed: 0, best: 0 },
    });
  });

  it("carries no runs on an untimed seat", () => {
    const engine = singlesTrainingV3EngineFactory.create({
      ...config,
      difficulty: "EASY",
      scoringMode: "STANDARD",
    });
    expect(engine.state().seats[0]).not.toHaveProperty("runs");
    expect(engine.state()).not.toHaveProperty("timerExpired");
  });
});
