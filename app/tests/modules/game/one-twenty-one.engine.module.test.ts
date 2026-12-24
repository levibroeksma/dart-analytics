import { describe, it, expect } from "vitest";
import {
  applyOneTwentyOneVisit,
  OneTwentyOneEngine,
  oneTwentyOneEngineFactory,
  oneTwentyOneV2EngineFactory,
  oneTwentyOneV3EngineFactory,
  oneTwentyOneVisitsPerAttempt,
  initialOneTwentyOneState,
} from "@modules/game/one-twenty-one.engine.module";
import { getEngineFactory } from "@modules/game/engine.registry";
import { buildEventsBatch } from "@modules/game/events.payload.module";
import type { GameEngine } from "@modules/interfaces";
import type {
  DartObservation,
  DartZoneKey,
  EngineFacts,
  OneTwentyOneSeatState,
  OneTwentyOneState,
  OneTwentyOneVisitInput,
} from "@modules/types";
import type {
  OneTwentyOneSnapshot,
  OneTwentyOneV2Snapshot,
  OneTwentyOneV3Snapshot,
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

const config = () => ({ seats: SEATS }) satisfies Seated<OneTwentyOneSnapshot>;

type OneTwentyOneGameEngine = GameEngine<
  OneTwentyOneVisitInput,
  OneTwentyOneState
>;

/** Plays 3 clean overshoot busts at whatever target the engine is on. */
function bustAttempt(engine: OneTwentyOneGameEngine): OneTwentyOneState {
  engine.record({ scoreAttempted: 60 });
  engine.record({ scoreAttempted: 60 });
  return engine.record({ scoreAttempted: 60 });
}

describe("oneTwentyOneEngineFactory", () => {
  it("registers itself under 121_V1", () => {
    expect(oneTwentyOneEngineFactory.rulesetVersionKey).toBe("121_V1");
    expect(getEngineFactory("121_V1")).toBe(oneTwentyOneEngineFactory);
  });

  it("builds a OneTwentyOneEngine bound to the ruleset version", () => {
    const engine = oneTwentyOneEngineFactory.create(config());
    expect(engine).toBeInstanceOf(OneTwentyOneEngine);
    expect(engine.rulesetVersionKey).toBe("121_V1");
  });
});

describe("initialOneTwentyOneState", () => {
  it("starts at 121 with a fresh budget", () => {
    const state = initialOneTwentyOneState(config());
    expect(state.activeParticipantRef).toBe("participant-1");
    expect(state.status).toBe("IN_PROGRESS");
    expect(state.winningSideKey).toBeNull();
    expect(state.seats[0]).toEqual({
      participantRef: "participant-1",
      sideKey: "A",
      currentTarget: 121,
      remainingInAttempt: 121,
      visitsThisAttempt: 0,
      attemptsCompleted: 0,
      floorTarget: 121,
      highestTarget: 121,
      status: "IN_PROGRESS",
    });
  });
});

describe("applyOneTwentyOneVisit — legal reduction", () => {
  it("subtracts the visit score, stays in progress, and counts the visit", () => {
    const next = applyOneTwentyOneVisit(
      initialOneTwentyOneState(config()).seats[0],
      {
        scoreAttempted: 45,
      },
    );
    expect(next.remainingInAttempt).toBe(76);
    expect(next.currentTarget).toBe(121);
    expect(next.visitsThisAttempt).toBe(1);
    expect(next.status).toBe("IN_PROGRESS");
  });

  it("ignores a finish flag on a visit that does not reach zero", () => {
    const state: OneTwentyOneSeatState = {
      participantRef: "participant-1",
      sideKey: "A",
      currentTarget: 130,
      remainingInAttempt: 100,
      visitsThisAttempt: 0,
      status: "IN_PROGRESS",
      attemptsCompleted: 0,
      floorTarget: 121,
      highestTarget: 130,
    };
    const next = applyOneTwentyOneVisit(state, {
      scoreAttempted: 60,
      finishedOnDouble: true,
    });
    expect(next.remainingInAttempt).toBe(40);
    expect(next.status).toBe("IN_PROGRESS");
  });

  it("throws on a negative score", () => {
    expect(() =>
      applyOneTwentyOneVisit(initialOneTwentyOneState(config()).seats[0], {
        scoreAttempted: -1,
      }),
    ).toThrow(/0 and 180/);
  });

  it("throws above the 3-dart maximum of 180", () => {
    expect(() =>
      applyOneTwentyOneVisit(initialOneTwentyOneState(config()).seats[0], {
        scoreAttempted: 181,
      }),
    ).toThrow(/0 and 180/);
  });

  it("throws on a non-integer score", () => {
    expect(() =>
      applyOneTwentyOneVisit(initialOneTwentyOneState(config()).seats[0], {
        scoreAttempted: 60.5,
      }),
    ).toThrow(/0 and 180/);
  });
});

describe("applyOneTwentyOneVisit — bust matrix", () => {
  const at = (remainingInAttempt: number): OneTwentyOneSeatState => ({
    participantRef: "participant-1",
    sideKey: "A",
    currentTarget: 121,
    remainingInAttempt,
    visitsThisAttempt: 0,
    status: "IN_PROGRESS",
    attemptsCompleted: 0,
    floorTarget: 121,
    highestTarget: 121,
  });

  it("busts on an overshoot and leaves the remaining score unchanged", () => {
    const next = applyOneTwentyOneVisit(at(40), { scoreAttempted: 50 });
    expect(next.remainingInAttempt).toBe(40);
    expect(next.visitsThisAttempt).toBe(1);
  });

  it("busts when the visit would leave exactly 1", () => {
    const next = applyOneTwentyOneVisit(at(41), { scoreAttempted: 40 });
    expect(next.remainingInAttempt).toBe(41);
  });

  it("treats a visit that would leave exactly 2 as a legal reduction", () => {
    const next = applyOneTwentyOneVisit(at(42), { scoreAttempted: 40 });
    expect(next.remainingInAttempt).toBe(2);
    expect(next.status).toBe("IN_PROGRESS");
  });

  it("busts when the visit reaches zero but no finish was declared", () => {
    const next = applyOneTwentyOneVisit(at(40), { scoreAttempted: 40 });
    expect(next.remainingInAttempt).toBe(40);
  });
});

describe("applyOneTwentyOneVisit — checkout climbs the ladder", () => {
  it("climbs the target by one and resets the budget on a sub-cap checkout", () => {
    const state: OneTwentyOneSeatState = {
      participantRef: "participant-1",
      sideKey: "A",
      currentTarget: 121,
      remainingInAttempt: 40,
      visitsThisAttempt: 1,
      status: "IN_PROGRESS",
      attemptsCompleted: 0,
      floorTarget: 121,
      highestTarget: 121,
    };
    const next = applyOneTwentyOneVisit(state, {
      scoreAttempted: 40,
      finishedOnDouble: true,
    });
    expect(next).toEqual({
      participantRef: "participant-1",
      sideKey: "A",
      currentTarget: 122,
      remainingInAttempt: 122,
      visitsThisAttempt: 0,
      status: "IN_PROGRESS",
      attemptsCompleted: 1,
      floorTarget: 121,
      highestTarget: 122,
    });
  });

  it("wins the session on a checkout at the cap target (170)", () => {
    const state: OneTwentyOneSeatState = {
      participantRef: "participant-1",
      sideKey: "A",
      currentTarget: 170,
      remainingInAttempt: 40,
      visitsThisAttempt: 0,
      status: "IN_PROGRESS",
      attemptsCompleted: 0,
      floorTarget: 121,
      highestTarget: 170,
    };
    const next = applyOneTwentyOneVisit(state, {
      scoreAttempted: 40,
      finishedOnDouble: true,
    });
    expect(next).toEqual({
      participantRef: "participant-1",
      sideKey: "A",
      currentTarget: 170,
      remainingInAttempt: 0,
      visitsThisAttempt: 0,
      status: "WON",
      attemptsCompleted: 1,
      floorTarget: 121,
      highestTarget: 170,
    });
  });

  it("busts when the finishing dart was not a double, at any target", () => {
    const state: OneTwentyOneSeatState = {
      participantRef: "participant-1",
      sideKey: "A",
      currentTarget: 170,
      remainingInAttempt: 40,
      visitsThisAttempt: 0,
      status: "IN_PROGRESS",
      attemptsCompleted: 0,
      floorTarget: 121,
      highestTarget: 170,
    };
    const next = applyOneTwentyOneVisit(state, {
      scoreAttempted: 40,
      finishedOnDouble: false,
    });
    expect(next.status).toBe("IN_PROGRESS");
    expect(next.currentTarget).toBe(170);
    expect(next.remainingInAttempt).toBe(40);
  });
});

describe("applyOneTwentyOneVisit — fail rule (v1: stay)", () => {
  it("resets the attempt at the same target after a 3rd-visit bust", () => {
    const state: OneTwentyOneSeatState = {
      participantRef: "participant-1",
      sideKey: "A",
      currentTarget: 130,
      remainingInAttempt: 30,
      visitsThisAttempt: 2,
      status: "IN_PROGRESS",
      attemptsCompleted: 0,
      floorTarget: 121,
      highestTarget: 130,
    };
    const next = applyOneTwentyOneVisit(state, { scoreAttempted: 40 });
    expect(next).toEqual({
      participantRef: "participant-1",
      sideKey: "A",
      currentTarget: 130,
      remainingInAttempt: 130,
      visitsThisAttempt: 0,
      status: "IN_PROGRESS",
      attemptsCompleted: 1,
      floorTarget: 121,
      highestTarget: 130,
    });
  });

  it("resets the attempt after a 3rd visit that scores but does not check out", () => {
    const state: OneTwentyOneSeatState = {
      participantRef: "participant-1",
      sideKey: "A",
      currentTarget: 130,
      remainingInAttempt: 50,
      visitsThisAttempt: 2,
      status: "IN_PROGRESS",
      attemptsCompleted: 0,
      floorTarget: 121,
      highestTarget: 130,
    };
    const next = applyOneTwentyOneVisit(state, { scoreAttempted: 10 });
    expect(next).toEqual({
      participantRef: "participant-1",
      sideKey: "A",
      currentTarget: 130,
      remainingInAttempt: 130,
      visitsThisAttempt: 0,
      status: "IN_PROGRESS",
      attemptsCompleted: 1,
      floorTarget: 121,
      highestTarget: 130,
    });
  });
});

describe("applyOneTwentyOneVisit — terminal state guard", () => {
  it("throws when called on a state that is already WON", () => {
    const wonState: OneTwentyOneSeatState = {
      participantRef: "participant-1",
      sideKey: "A",
      currentTarget: 170,
      remainingInAttempt: 0,
      visitsThisAttempt: 0,
      status: "WON",
      attemptsCompleted: 50,
      floorTarget: 121,
      highestTarget: 170,
    };
    expect(() =>
      applyOneTwentyOneVisit(wonState, { scoreAttempted: 20 }),
    ).toThrow();
  });
});

describe("OneTwentyOneEngine — record", () => {
  it("rejects an impossible visit score instead of inflating the total", () => {
    const engine = oneTwentyOneEngineFactory.create(config());
    expect(() => engine.record({ scoreAttempted: -1 })).toThrow(/0 and 180/);
    expect(() => engine.record({ scoreAttempted: 181 })).toThrow(/0 and 180/);
    expect(engine.state().seats[0].remainingInAttempt).toBe(121);
    expect(engine.facts().turns).toHaveLength(0);
  });

  it("requires the finishing dart to be a double", () => {
    const engine = oneTwentyOneEngineFactory.create(config());
    engine.record({ scoreAttempted: 81 });
    const busted = engine.record({
      scoreAttempted: 40,
      finishedOnDouble: false,
    });
    expect(busted.seats[0].status).toBe("IN_PROGRESS");
    expect(engine.state().seats[0].remainingInAttempt).toBe(40);
    expect(engine.facts().turns.at(-1)?.totalScore).toBe(0);
  });

  it("climbs the ladder on checkout and opens a new ROUND stage", () => {
    const engine = oneTwentyOneEngineFactory.create(config());
    engine.record({ scoreAttempted: 81 });
    const won = engine.record({ scoreAttempted: 40, finishedOnDouble: true });
    expect(won.seats[0].currentTarget).toBe(122);
    expect(engine.facts().stages).toHaveLength(2);
    expect(engine.facts().stages[1].stageTypeKey).toBe("ROUND");
  });

  it("opens a new ROUND stage after a fail-rule reset, at the same target", () => {
    const engine = oneTwentyOneEngineFactory.create(config());
    const after = bustAttempt(engine);
    expect(after.seats[0].currentTarget).toBe(121);
    expect(after.seats[0].remainingInAttempt).toBe(121);
    expect(engine.facts().stages).toHaveLength(2);
    expect(
      engine.facts().turns.filter((t) => t.stageClientKey === "round-1"),
    ).toHaveLength(3);
  });

  it("wins the whole session on a checkout at 170 and refuses further visits", () => {
    const engine = oneTwentyOneEngineFactory.create(config());
    for (let target = 121; target < 170; target += 1) {
      engine.record({ scoreAttempted: target, finishedOnDouble: true });
    }
    const won = engine.record({ scoreAttempted: 170, finishedOnDouble: true });
    expect(won.status).toBe("WON");
    expect(engine.isComplete()).toBe(true);
    expect(() => engine.record({ scoreAttempted: 2 })).toThrow();
  });

  it("rehydrates mid-attempt from persisted facts", () => {
    const first = oneTwentyOneEngineFactory.create(config());
    first.record({ scoreAttempted: 60 });
    const resumed = oneTwentyOneEngineFactory.create(config(), first.facts());
    expect(resumed.state().seats[0].remainingInAttempt).toBe(61);
    expect(resumed.state().seats[0].visitsThisAttempt).toBe(1);
  });
});

describe("OneTwentyOneEngine.wouldComplete", () => {
  it("is true only for a checkout at the cap target", () => {
    const engine = oneTwentyOneEngineFactory.create(config());
    for (let target = 121; target < 170; target += 1) {
      engine.record({ scoreAttempted: target, finishedOnDouble: true });
    }
    expect(
      engine.wouldComplete({ scoreAttempted: 170, finishedOnDouble: true }),
    ).toBe(true);
    expect(
      engine.wouldComplete({ scoreAttempted: 170, finishedOnDouble: false }),
    ).toBe(false);
  });

  it("is false for an ordinary scoring visit and for an already-complete session", () => {
    const engine = oneTwentyOneEngineFactory.create(config());
    expect(engine.wouldComplete({ scoreAttempted: 60 })).toBe(false);

    for (let target = 121; target < 170; target += 1) {
      engine.record({ scoreAttempted: target, finishedOnDouble: true });
    }
    engine.record({ scoreAttempted: 170, finishedOnDouble: true });
    expect(
      engine.wouldComplete({ scoreAttempted: 2, finishedOnDouble: true }),
    ).toBe(false);
  });

  it("does not mutate the fact log or the derived state", () => {
    const engine = oneTwentyOneEngineFactory.create(config());
    const factsBefore = engine.facts();
    const stateBefore = engine.state();
    engine.wouldComplete({ scoreAttempted: 121, finishedOnDouble: true });
    expect(engine.facts()).toEqual(factsBefore);
    expect(engine.state()).toEqual(stateBefore);
  });
});

describe("OneTwentyOneEngine.undo", () => {
  it("returns false when there is nothing to undo", () => {
    const engine = oneTwentyOneEngineFactory.create(config());
    expect(engine.undo()).toBe(false);
  });

  it("is an exact inverse of record over facts() for a visit inside an attempt", () => {
    const engine = oneTwentyOneEngineFactory.create(config());
    engine.record({ scoreAttempted: 60 });
    const before = engine.facts();

    engine.record({ scoreAttempted: 20 });
    expect(engine.undo()).toBe(true);
    expect(engine.facts()).toEqual(before);
    expect(engine.state().seats[0].remainingInAttempt).toBe(61);
  });

  it("is an exact inverse for the visit that checked out and opened the next round", () => {
    const engine = oneTwentyOneEngineFactory.create(config());
    engine.record({ scoreAttempted: 81 });
    const before = engine.facts();

    engine.record({ scoreAttempted: 40, finishedOnDouble: true });
    expect(engine.facts().stages).toHaveLength(2);

    expect(engine.undo()).toBe(true);
    expect(engine.facts()).toEqual(before);
    expect(engine.state().seats[0]).toEqual({
      participantRef: "participant-1",
      sideKey: "A",
      currentTarget: 121,
      remainingInAttempt: 40,
      visitsThisAttempt: 1,
      status: "IN_PROGRESS",
      attemptsCompleted: 0,
      floorTarget: 121,
      highestTarget: 121,
    });
  });

  it("is an exact inverse for the 3rd-visit fail-rule reset", () => {
    const engine = oneTwentyOneEngineFactory.create(config());
    engine.record({ scoreAttempted: 60 });
    engine.record({ scoreAttempted: 60 });
    const before = engine.facts();

    engine.record({ scoreAttempted: 60 });
    expect(engine.facts().stages).toHaveLength(2);

    expect(engine.undo()).toBe(true);
    expect(engine.facts()).toEqual(before);
    expect(engine.facts().stages).toHaveLength(1);
  });

  it("is an exact inverse for the visit that won the whole session", () => {
    const engine = oneTwentyOneEngineFactory.create(config());
    for (let target = 121; target < 170; target += 1) {
      engine.record({ scoreAttempted: target, finishedOnDouble: true });
    }
    const before = engine.facts();

    engine.record({ scoreAttempted: 170, finishedOnDouble: true });
    expect(engine.isComplete()).toBe(true);

    expect(engine.undo()).toBe(true);
    expect(engine.facts()).toEqual(before);
    expect(engine.isComplete()).toBe(false);
  });

  it("never emits a turn whose stage is missing, so the events batch builds", () => {
    const engine = oneTwentyOneEngineFactory.create(config());
    engine.record({ scoreAttempted: 81 });
    engine.record({ scoreAttempted: 40, finishedOnDouble: true });
    engine.record({ scoreAttempted: 60 });

    const batch = buildEventsBatch(engine.facts());
    expect(batch.stages).toHaveLength(2);
    expect(batch.stages[0].turns).toHaveLength(2);
    expect(batch.stages[1].turns).toHaveLength(1);
  });
});

describe("visual board capture", () => {
  /**
   * A located dart. The engine re-classifies from the coordinate, so the
   * claimed zone is never authoritative — but it is stated truthfully anyway.
   */
  const dartAt = (
    x: number,
    y: number,
    hitZoneKey: DartZoneKey,
    hitTargetNumber: number | null,
  ): DartObservation => ({
    hitTargetNumber,
    hitZoneKey,
    locationX: x,
    locationY: y,
  });

  const trebleTwenty = dartAt(0, -102, "TREBLE", 20);
  // Treble 19 (score 57) — lands cleanly in the treble ring at sector 19, per
  // this board's sector layout (`SECTOR_ORDER` in `board-geometry.module.ts`).
  // Used instead of a second/third `trebleTwenty` in these fixtures because
  // two T20s back to back leave a live remaining of exactly 1 (121 - 60 -
  // 60), which `settleVisit` correctly treats as an immediate bust — the
  // same rule `five-oh-one.engine.module.ts` already applies. That is real
  // dart-rule behaviour, not a bug, so these fixtures avoid triggering it
  // where the test means to show a still-open, not-yet-busted visit.
  const trebleNineteen = dartAt(-32, 98, "TREBLE", 19);
  const doubleTwenty = dartAt(0, -166, "DOUBLE", 20);

  it("deducts each dart from the remaining live total as it lands", () => {
    const engine = oneTwentyOneEngineFactory.create(
      config(),
    ) as OneTwentyOneEngine;

    engine.record(trebleTwenty);
    expect(engine.state().seats[0].remainingInAttempt).toBe(61);

    engine.record(trebleNineteen);
    expect(engine.state().seats[0].remainingInAttempt).toBe(4);
  });

  it("checks out on a single dart landing on the inner bull, treating it as the double for its own remainder", () => {
    const engine = oneTwentyOneEngineFactory.create(
      config(),
    ) as OneTwentyOneEngine;

    engine.record({ scoreAttempted: 71 });
    expect(engine.state().seats[0].remainingInAttempt).toBe(50);

    const state = engine.record(dartAt(0, 0, "INNER_BULL", 25));

    expect(state.seats[0].attemptsCompleted).toBe(1);
    const turn = engine.facts().turns.at(-1)!;
    expect(turn.totalScore).toBe(50);
    expect(turn.completedAt).not.toBeNull();
  });

  it("does not prematurely advance the visit counter while a visit is still open", () => {
    const engine = oneTwentyOneEngineFactory.create(
      config(),
    ) as OneTwentyOneEngine;

    engine.record(trebleTwenty);

    expect(engine.state().seats[0].visitsThisAttempt).toBe(0);
  });

  it("keeps dart rows with real scores when a visit busts", () => {
    const engine = oneTwentyOneEngineFactory.create(
      config(),
    ) as OneTwentyOneEngine;

    engine.record(trebleTwenty);
    engine.record(trebleNineteen);
    engine.record(trebleTwenty);

    const busted = engine.facts().turns.at(-1)!;
    expect(busted.totalScore).toBe(0);
    expect(busted.darts.map((dart) => dart.score)).toEqual([60, 57, 60]);
    expect(engine.state().seats[0].remainingInAttempt).toBe(121);
    expect(engine.state().seats[0].visitsThisAttempt).toBe(1);
  });

  it("checks out on a double and climbs the ladder", () => {
    const engine = oneTwentyOneEngineFactory.create(
      config(),
    ) as OneTwentyOneEngine;
    engine.record({ scoreAttempted: 41, finishedOnDouble: false });

    engine.record(doubleTwenty);
    engine.record(dartAt(0, -166, "DOUBLE", 20));

    expect(engine.state().seats[0]).toEqual({
      participantRef: "participant-1",
      sideKey: "A",
      currentTarget: 122,
      remainingInAttempt: 122,
      visitsThisAttempt: 0,
      status: "IN_PROGRESS",
      attemptsCompleted: 1,
      floorTarget: 121,
      highestTarget: 122,
    });
  });

  it("wins the session on a checkout at the 170 cap target", () => {
    const engine = oneTwentyOneEngineFactory.create(
      config(),
    ) as OneTwentyOneEngine;
    for (let target = 121; target < 170; target += 1) {
      engine.record({ scoreAttempted: target, finishedOnDouble: true });
    }
    expect(engine.state().seats[0].currentTarget).toBe(170);

    // Only a genuine DOUBLE dart checks a board visit out — matches
    // `five-oh-one.engine.module.ts`'s own `settleVisit`, which never treats
    // a bull hit as a double. A keypad visit first brings the remaining
    // total down to 80, then two D20 darts (40 + 40) finish it exactly.
    engine.record({ scoreAttempted: 90 });
    engine.record(doubleTwenty);
    engine.record(dartAt(0, -166, "DOUBLE", 20));

    expect(engine.isComplete()).toBe(true);
    expect(engine.state().status).toBe("WON");
  });

  it("leaves keypad behaviour unchanged", () => {
    const engine = oneTwentyOneEngineFactory.create(
      config(),
    ) as OneTwentyOneEngine;

    engine.record({ scoreAttempted: 60 });

    expect(engine.state().seats[0].remainingInAttempt).toBe(61);
    expect(engine.facts().turns.at(-1)!.darts).toHaveLength(0);
  });

  it("closes the attempt's 3rd visit early once no finish is reachable, without a 3rd dart", () => {
    const engine = oneTwentyOneEngineFactory.create(
      config(),
    ) as OneTwentyOneEngine;
    // Null coordinates, not `dartAt(0, 0, ...)` — (0, 0) is the bull centre
    // and would reclassify as INNER_BULL (score 50); a coordinate-less dart
    // is the only reliable MISS/score-0 fixture (see "keeps a
    // coordinate-less dart's own zone and scores it 0" above).
    const missDart: DartObservation = {
      hitTargetNumber: null,
      hitZoneKey: "MISS",
      locationX: null,
      locationY: null,
    };

    engine.record({ scoreAttempted: 0 }); // visit 1: no-op, stays at 121
    engine.record({ scoreAttempted: 96 }); // visit 2: 121 - 96 = 25, visitsThisAttempt now 2

    engine.record(missDart); // visit 3, dart 1: remaining stays 25, 2 darts left — still reachable (9 D8)
    expect(engine.state().seats[0].visitsThisAttempt).toBe(2);
    expect(engine.facts().turns.at(-1)?.completedAt).toBeNull();

    const after = engine.record(missDart); // visit 3, dart 2: 1 dart left — 25 needs 2, unreachable

    const closedVisit = engine.facts().turns.at(-1)!;
    expect(closedVisit.darts).toHaveLength(2);
    expect(closedVisit.completedAt).not.toBeNull();
    expect(after.seats[0]).toEqual({
      participantRef: "participant-1",
      sideKey: "A",
      currentTarget: 121,
      remainingInAttempt: 121,
      visitsThisAttempt: 0,
      status: "IN_PROGRESS",
      attemptsCompleted: 1,
      floorTarget: 121,
      highestTarget: 121,
    });
  });

  it("does not close visit 2 early on the same unreachable-with-1-dart shape — only the 3rd visit ever does", () => {
    const engine = oneTwentyOneEngineFactory.create(
      config(),
    ) as OneTwentyOneEngine;
    // Climb from 121 to 130 via quick-score checkouts, so the target's own
    // visit 1 starts fresh (visitsThisAttempt 0).
    for (let target = 121; target < 130; target += 1) {
      engine.record({ scoreAttempted: target, finishedOnDouble: true });
    }

    engine.record({ scoreAttempted: 0 }); // visit 1: no-op, visitsThisAttempt now 1
    engine.record(trebleTwenty); // visit 2, dart 1: 130 - 60 = 70, 2 darts left
    const after = engine.record(trebleNineteen); // dart 2: 70 - 57 = 13, 1 dart left — 13 needs 2 (5 D4), unreachable

    expect(after.seats[0].visitsThisAttempt).toBe(1); // visit 2 still open, not yet counted
    const openVisit = engine.facts().turns.at(-1)!;
    expect(openVisit.darts).toHaveLength(2);
    expect(openVisit.completedAt).toBeNull();
  });

  it("does not close visit 1 early on the same unreachable-with-1-dart shape — every dart still required", () => {
    const engine = oneTwentyOneEngineFactory.create(
      config(),
    ) as OneTwentyOneEngine;
    // Climb from 121 to 130 via quick-score checkouts, so visit 1 of target
    // 130 starts fresh (visitsThisAttempt 0) rather than reusing 121's own
    // 3-dart-route shape.
    for (let target = 121; target < 130; target += 1) {
      engine.record({ scoreAttempted: target, finishedOnDouble: true });
    }

    engine.record(trebleTwenty); // 130 - 60 = 70, 2 darts left — reachable (T18 D8)
    const after = engine.record(trebleNineteen); // 70 - 57 = 13, 1 dart left — 13 needs 2 (5 D4), unreachable

    expect(after.seats[0].visitsThisAttempt).toBe(0); // visit still open, not yet counted
    const openVisit = engine.facts().turns.at(-1)!;
    expect(openVisit.darts).toHaveLength(2);
    expect(openVisit.completedAt).toBeNull();
  });

  it("still requires the dart in the final visit when a finish is reachable, and lets it check out", () => {
    const engine = oneTwentyOneEngineFactory.create(
      config(),
    ) as OneTwentyOneEngine;
    const missDart: DartObservation = {
      hitTargetNumber: null,
      hitZoneKey: "MISS",
      locationX: null,
      locationY: null,
    };

    engine.record({ scoreAttempted: 0 }); // visit 1: no-op, stays at 121
    engine.record({ scoreAttempted: 81 }); // visit 2: 121 - 81 = 40, visitsThisAttempt now 2

    engine.record(missDart); // visit 3, dart 1: remaining stays 40, 2 darts left
    const afterSecondMiss = engine.record(missDart); // dart 2: 1 dart left — 40 needs 1 (D20), still reachable

    expect(afterSecondMiss.seats[0].visitsThisAttempt).toBe(2);
    const stillOpen = engine.facts().turns.at(-1)!;
    expect(stillOpen.darts).toHaveLength(2);
    expect(stillOpen.completedAt).toBeNull();

    const checkedOut = engine.record(doubleTwenty); // dart 3: D20 finishes 40 exactly
    expect(checkedOut.seats[0]).toEqual({
      participantRef: "participant-1",
      sideKey: "A",
      currentTarget: 122,
      remainingInAttempt: 122,
      visitsThisAttempt: 0,
      status: "IN_PROGRESS",
      attemptsCompleted: 1,
      floorTarget: 121,
      highestTarget: 122,
    });
  });

  it("does not reset the target early when 50 is left on the final visit's last dart, and lets it check out on BULL (#247)", () => {
    const engine = oneTwentyOneEngineFactory.create(
      config(),
    ) as OneTwentyOneEngine;
    const missDart: DartObservation = {
      hitTargetNumber: null,
      hitZoneKey: "MISS",
      locationX: null,
      locationY: null,
    };
    const bullDart = dartAt(0, 0, "INNER_BULL", 25);

    engine.record({ scoreAttempted: 0 }); // visit 1: no-op, stays at 121
    engine.record({ scoreAttempted: 71 }); // visit 2: 121 - 71 = 50, visitsThisAttempt now 2

    engine.record(missDart); // visit 3, dart 1 (7th of the attempt): remaining stays 50, 2 darts left
    const afterEighthDart = engine.record(missDart); // dart 2 (8th of the attempt): 1 dart left — 50 needs 1 (BULL), still reachable

    expect(afterEighthDart.seats[0].visitsThisAttempt).toBe(2); // attempt not reset
    expect(afterEighthDart.seats[0].remainingInAttempt).toBe(50);
    const stillOpen = engine.facts().turns.at(-1)!;
    expect(stillOpen.darts).toHaveLength(2);
    expect(stillOpen.completedAt).toBeNull();

    const checkedOut = engine.record(bullDart); // dart 3 (9th): BULL finishes 50 exactly
    expect(checkedOut.seats[0]).toEqual({
      participantRef: "participant-1",
      sideKey: "A",
      currentTarget: 122,
      remainingInAttempt: 122,
      visitsThisAttempt: 0,
      status: "IN_PROGRESS",
      attemptsCompleted: 1,
      floorTarget: 121,
      highestTarget: 122,
    });
  });

  it("does not reset the target early when 110 is left with 2 darts to go, even though the display chart's route needs 3", () => {
    const engine = oneTwentyOneEngineFactory.create(
      config(),
    ) as OneTwentyOneEngine;
    const missDart: DartObservation = {
      hitTargetNumber: null,
      hitZoneKey: "MISS",
      locationX: null,
      locationY: null,
    };
    const bullDart = dartAt(0, 0, "INNER_BULL", 25);

    engine.record({ scoreAttempted: 0 }); // visit 1: no-op, stays at 121
    engine.record({ scoreAttempted: 11 }); // visit 2: 121 - 11 = 110, visitsThisAttempt now 2

    // checkout-path.module.ts's display chart lists 110 as a 3-dart route
    // (T20, 10, D20); the true minimum is 2 (T20, BULL). With 2 darts left
    // this must still stay open rather than reset early.
    const afterFirstMiss = engine.record(missDart); // visit 3, dart 1: remaining stays 110, 2 darts left

    expect(afterFirstMiss.seats[0].visitsThisAttempt).toBe(2); // attempt not reset
    expect(afterFirstMiss.seats[0].remainingInAttempt).toBe(110);

    const afterTrebleTwenty = engine.record(trebleTwenty); // dart 2: 110 - 60 = 50, 1 dart left — still reachable (BULL)
    expect(afterTrebleTwenty.seats[0].visitsThisAttempt).toBe(2);
    const stillOpen = engine.facts().turns.at(-1)!;
    expect(stillOpen.darts).toHaveLength(2);
    expect(stillOpen.completedAt).toBeNull();

    const checkedOut = engine.record(bullDart); // dart 3: BULL finishes the remaining 50 exactly
    expect(checkedOut.seats[0]).toEqual({
      participantRef: "participant-1",
      sideKey: "A",
      currentTarget: 122,
      remainingInAttempt: 122,
      visitsThisAttempt: 0,
      status: "IN_PROGRESS",
      attemptsCompleted: 1,
      floorTarget: 121,
      highestTarget: 122,
    });
  });
});

describe("OneTwentyOneEngine.wouldComplete — visual board", () => {
  const dartAt = (
    x: number,
    y: number,
    hitZoneKey: DartZoneKey,
    hitTargetNumber: number | null,
  ): DartObservation => ({
    hitTargetNumber,
    hitZoneKey,
    locationX: x,
    locationY: y,
  });

  it("is false for a dart that merely opens a visit", () => {
    const engine = oneTwentyOneEngineFactory.create(
      config(),
    ) as OneTwentyOneEngine;
    expect(engine.wouldComplete(dartAt(0, -102, "TREBLE", 20))).toBe(false);
  });

  it("is true for the checkout dart at the cap target", () => {
    const engine = oneTwentyOneEngineFactory.create(
      config(),
    ) as OneTwentyOneEngine;
    for (let target = 121; target < 170; target += 1) {
      engine.record({ scoreAttempted: target, finishedOnDouble: true });
    }
    engine.record({ scoreAttempted: 90 });
    engine.record(dartAt(0, -166, "DOUBLE", 20));

    expect(engine.wouldComplete(dartAt(0, -166, "DOUBLE", 20))).toBe(true);
  });

  it("is false for the same checkout short of the cap target", () => {
    const engine = oneTwentyOneEngineFactory.create(
      config(),
    ) as OneTwentyOneEngine;
    expect(engine.wouldComplete(dartAt(0, -166, "DOUBLE", 20))).toBe(false);
  });

  it("does not mutate the fact log", () => {
    const engine = oneTwentyOneEngineFactory.create(
      config(),
    ) as OneTwentyOneEngine;
    const before = engine.facts();

    engine.wouldComplete(dartAt(0, -102, "TREBLE", 20));

    expect(engine.facts()).toEqual(before);
  });
});

describe("OneTwentyOneEngine.undo — dispatches on the fact log's shape", () => {
  const dartAt = (
    x: number,
    y: number,
    hitZoneKey: DartZoneKey,
    hitTargetNumber: number | null,
  ): DartObservation => ({
    hitTargetNumber,
    hitZoneKey,
    locationX: x,
    locationY: y,
  });

  it("undoes one dart at a time, reopening the visit", () => {
    const engine = oneTwentyOneEngineFactory.create(
      config(),
    ) as OneTwentyOneEngine;
    engine.record(dartAt(0, -102, "TREBLE", 20));
    engine.record(dartAt(0, -102, "TREBLE", 20));

    expect(engine.undo()).toBe(true);

    expect(engine.facts().turns).toHaveLength(1);
    expect(engine.facts().turns[0].darts).toHaveLength(1);
    expect(engine.state().seats[0].remainingInAttempt).toBe(61);
  });

  it("removes the whole turn once its last dart is undone", () => {
    const engine = oneTwentyOneEngineFactory.create(
      config(),
    ) as OneTwentyOneEngine;
    engine.record(dartAt(0, -102, "TREBLE", 20));

    expect(engine.undo()).toBe(true);

    expect(engine.facts().turns).toHaveLength(0);
    expect(engine.state().seats[0].remainingInAttempt).toBe(121);
  });

  it("undoes a checkout that opened a new round, popping the round stage and reopening the checkout visit", () => {
    const engine = oneTwentyOneEngineFactory.create(
      config(),
    ) as OneTwentyOneEngine;
    engine.record({ scoreAttempted: 41, finishedOnDouble: false });
    engine.record(dartAt(0, -166, "DOUBLE", 20));
    engine.record(dartAt(0, -166, "DOUBLE", 20));
    expect(engine.facts().stages).toHaveLength(2);

    expect(engine.undo()).toBe(true);

    expect(engine.facts().stages).toHaveLength(1);
    const reopened = engine.facts().turns.at(-1)!;
    expect(reopened.darts).toHaveLength(1);
    expect(reopened.completedAt).toBeNull();
    expect(engine.state().seats[0].currentTarget).toBe(121);
  });

  it("a keypad-recorded turn still undoes as a whole visit, not a dart", () => {
    const engine = oneTwentyOneEngineFactory.create(
      config(),
    ) as OneTwentyOneEngine;
    engine.record({ scoreAttempted: 60 });

    expect(engine.undo()).toBe(true);

    expect(engine.facts().turns).toHaveLength(0);
  });
});

describe("121 checkout dart counts", () => {
  it("rejects a checkout claiming fewer darts than the route needs", () => {
    const engine = oneTwentyOneEngineFactory.create(config());
    expect(() =>
      engine.record({
        scoreAttempted: 121,
        finishedOnDouble: true,
        dartsUsed: 2,
      }),
    ).toThrow(/at least 3 darts/);
  });

  it("accepts a checkout whose dart counts fit the route", () => {
    const engine = oneTwentyOneEngineFactory.create(config());
    expect(() =>
      engine.record({
        scoreAttempted: 121,
        finishedOnDouble: true,
        dartsUsed: 3,
        dartsAtDouble: 1,
      }),
    ).not.toThrow();
  });
});

describe("OneTwentyOneEngine — 1v1", () => {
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
  const twoSeatConfig: Seated<OneTwentyOneSnapshot> = { seats: twoSeats };

  it("alternates the active seat attempt by attempt", () => {
    const engine = new OneTwentyOneEngine(twoSeatConfig);
    expect(engine.state().activeParticipantRef).toBe("p1");
    engine.record({ scoreAttempted: 0 });
    expect(engine.state().activeParticipantRef).toBe("p2");
  });

  it("ends the match the instant one seat checks out at 170, the other seat never gets another turn", () => {
    const engine = new OneTwentyOneEngine(twoSeatConfig);
    // Climb p1 from 121 to 170 (49 climbs, one checkout per target), p2 idles at 0 every turn between.
    for (let target = 121; target < 170; target++) {
      engine.record({ scoreAttempted: target, finishedOnDouble: true }); // p1 checks out
      engine.record({ scoreAttempted: 0 }); // p2 busts to keep its own target unchanged
    }
    const beforeFinal = engine.state();
    expect(beforeFinal.activeParticipantRef).toBe("p1");
    expect(beforeFinal.seats[0].currentTarget).toBe(170);

    const after = engine.record({
      scoreAttempted: 170,
      finishedOnDouble: true,
    });
    expect(after.seats[0].status).toBe("WON");
    expect(after.status).toBe("WON");
    expect(after.winningSideKey).toBe("A");
  });

  it("leaves a SOLO checkout at 170 with a null winningSideKey — there is no side to beat", () => {
    const engine = new OneTwentyOneEngine(config());
    for (let target = 121; target < 170; target++) {
      engine.record({ scoreAttempted: target, finishedOnDouble: true });
    }
    const won = engine.record({ scoreAttempted: 170, finishedOnDouble: true });

    expect(won.status).toBe("WON");
    expect(won.seats[0].status).toBe("WON");
    expect(won.winningSideKey).toBeNull();
  });

  it("stamps every turn's participantRef with a seat present in seats[]", () => {
    const engine = new OneTwentyOneEngine(twoSeatConfig);
    engine.record({ scoreAttempted: 0 });
    engine.record({ scoreAttempted: 0 });
    const facts = engine.facts();
    for (const turn of facts.turns) {
      expect(
        twoSeats.some((seat) => seat.participantRef === turn.participantRef),
      ).toBe(true);
    }
  });

  it("rejects recording another visit for the trailing seat once the match has completed", () => {
    const engine = new OneTwentyOneEngine(twoSeatConfig);
    for (let target = 121; target < 170; target++) {
      engine.record({ scoreAttempted: target, finishedOnDouble: true });
      engine.record({ scoreAttempted: 0 });
    }
    const won = engine.record({ scoreAttempted: 170, finishedOnDouble: true });
    expect(won.status).toBe("WON");
    expect(won.winningSideKey).toBe("A");
    expect(won.activeParticipantRef).toBe("p2");
    expect(won.seats[1].status).toBe("IN_PROGRESS");

    expect(() => engine.record({ scoreAttempted: 0 })).toThrow(/ended/);

    const after = engine.state();
    expect(after.status).toBe("WON");
    expect(after.winningSideKey).toBe("A");
  });

  it("wouldComplete is false for the trailing seat's own checkout dart once the match has completed", () => {
    // Facts constructed directly (bypassing record()) so the scenario holds
    // regardless of record()'s own guard: p1 has already checked out at 170
    // (match WON, A wins) while p2's climb — built the same way, one
    // checkout turn per rung — has independently also reached target 170
    // without yet checking out there. Evaluated in isolation, p2's next
    // checkout at 170 WOULD complete its own race; this is the exact shape
    // that must NOT read as "would complete the game" once the match is
    // already decided.
    const climbTurns = (participantRef: string, startSeq: number) =>
      Array.from({ length: 49 }, (_, i) => ({
        clientKey: `${participantRef}-climb-${i}`,
        stageClientKey: "round-1",
        participantRef,
        sequence: startSeq + i,
        completedAt: "2026-08-22T00:00:00.000Z",
        totalScore: 121 + i,
        darts: [],
      }));

    const prior: EngineFacts = {
      stages: [
        {
          clientKey: "round-1",
          stageTypeKey: "ROUND",
          parentClientKey: null,
          sequence: 1,
        },
      ],
      turns: [
        ...climbTurns("p1", 1),
        {
          clientKey: "p1-win",
          stageClientKey: "round-1",
          participantRef: "p1",
          sequence: 50,
          completedAt: "2026-08-22T00:00:00.000Z",
          totalScore: 170,
          darts: [],
        },
        ...climbTurns("p2", 1),
      ],
    };

    const engine = new OneTwentyOneEngine(twoSeatConfig, prior);
    const state = engine.state();
    expect(state.status).toBe("WON");
    expect(state.winningSideKey).toBe("A");
    expect(state.activeParticipantRef).toBe("p2");
    const trailingSeat = state.seats.find((seat) => seat.sideKey === "B")!;
    expect(trailingSeat.status).toBe("IN_PROGRESS");
    expect(trailingSeat.currentTarget).toBe(170);

    expect(
      engine.wouldComplete({ scoreAttempted: 170, finishedOnDouble: true }),
    ).toBe(false);
  });
});

describe("121 board-dart resolution and undo", () => {
  it("keeps a coordinate-less dart's own zone and scores it 0", () => {
    const engine = new OneTwentyOneEngine(config());
    engine.record({
      hitTargetNumber: null,
      hitZoneKey: "MISS",
      locationX: null,
      locationY: null,
    });

    const dart = engine.facts().turns[0].darts[0];
    expect(dart.hitTargetNumber).toBeNull();
    expect(dart.hitZoneKey).toBe("MISS");
    expect(dart.score).toBe(0);
    expect(dart.intendedZoneKey).toBeNull();
    expect(dart.intendedTargetNumber).toBeNull();
  });

  it("classifies a dart that carries coordinates and carries them onto the fact", () => {
    const engine = new OneTwentyOneEngine(config());
    engine.record({
      hitTargetNumber: null,
      hitZoneKey: "MISS",
      locationX: 0,
      locationY: 0,
    });

    const dart = engine.facts().turns[0].darts[0];
    expect(dart.hitTargetNumber).toBe(25);
    expect(dart.hitZoneKey).toBe("INNER_BULL");
    expect(dart.score).toBe(50);
    expect(dart.locationY).toBe(0);
  });

  it("undo pops one dart at a time and takes the visit with the last one", () => {
    const engine = new OneTwentyOneEngine(config());
    engine.record({
      hitTargetNumber: null,
      hitZoneKey: "MISS",
      locationX: 0,
      locationY: 0,
    });
    engine.record({
      hitTargetNumber: null,
      hitZoneKey: "MISS",
      locationX: 0,
      locationY: 0,
    });

    expect(engine.undo()).toBe(true);
    expect(engine.facts().turns[0].darts).toHaveLength(1);
    expect(engine.facts().turns[0].completedAt).toBeNull();
    expect(engine.undo()).toBe(true);
    expect(engine.facts().turns).toEqual([]);
    expect(engine.undo()).toBe(false);
  });
});

describe("OneTwentyOneEngine dart-path bust boundary", () => {
  it("busts a board visit that would leave exactly 1, matching the keypad rule", () => {
    const engine = oneTwentyOneEngineFactory.create(
      config(),
    ) as OneTwentyOneEngine;

    engine.record({
      hitTargetNumber: 20,
      hitZoneKey: "TREBLE",
      locationX: 0,
      locationY: -102,
    });
    engine.record({
      hitTargetNumber: 20,
      hitZoneKey: "TREBLE",
      locationX: 0,
      locationY: -102,
    });

    const state = engine.state();
    expect(state.seats[0].remainingInAttempt).toBe(121);
  });
});

describe("OneTwentyOneEngine — isDartObservationInput wiring (F39)", () => {
  const dartAt = (
    x: number,
    y: number,
    hitZoneKey: DartZoneKey,
    hitTargetNumber: number | null,
  ) => ({ hitTargetNumber, hitZoneKey, locationX: x, locationY: y });

  it("still routes a board dart to the dart path", () => {
    const engine = oneTwentyOneEngineFactory.create(
      config(),
      undefined,
    ) as OneTwentyOneEngine;

    engine.record(dartAt(0, -102, "TREBLE", 20));
    expect(engine.state().seats[0].remainingInAttempt).toBe(61);
  });

  it("still routes a keypad total to the visit path", () => {
    const engine = oneTwentyOneEngineFactory.create(
      config(),
      undefined,
    ) as OneTwentyOneEngine;

    const state = engine.record({ scoreAttempted: 45 });
    expect(state.seats[0].remainingInAttempt).toBe(76);
  });
});

describe("OneTwentyOneEngine — turnsBeforeVisit wiring (F41)", () => {
  const dartAt = (
    x: number,
    y: number,
    hitZoneKey: DartZoneKey,
    hitTargetNumber: number | null,
  ): DartObservation => ({
    hitTargetNumber,
    hitZoneKey,
    locationX: x,
    locationY: y,
  });

  it("still resolves a dart-based checkout using the PRIOR (closed) visit's remaining, not the starting target", () => {
    const engine = oneTwentyOneEngineFactory.create(
      config(),
    ) as OneTwentyOneEngine;

    // Turn 1 (keypad): 121 - 41 = 80 remaining, visit closed.
    engine.record({ scoreAttempted: 41, finishedOnDouble: false });
    // Turn 2 (dart-based, 2 darts): settleVisit's `before` must come from
    // turnsBeforeVisit(this.turns, visit) — turn 1 only, not the empty log —
    // so 80 - 40 - 40 = 0 on a double checks out.
    engine.record(dartAt(0, -166, "DOUBLE", 20));
    const state = engine.record(dartAt(0, -166, "DOUBLE", 20));

    expect(state.seats[0]).toEqual({
      participantRef: "participant-1",
      sideKey: "A",
      currentTarget: 122,
      remainingInAttempt: 122,
      visitsThisAttempt: 0,
      status: "IN_PROGRESS",
      attemptsCompleted: 1,
      floorTarget: 121,
      highestTarget: 122,
    });
  });
});

describe("attemptsCompleted folding", () => {
  it("stays 0 through a mid-attempt reduction", () => {
    const next = applyOneTwentyOneVisit(
      initialOneTwentyOneState(config()).seats[0],
      { scoreAttempted: 45 },
    );
    expect(next.attemptsCompleted).toBe(0);
  });

  it("increments on a sub-cap checkout", () => {
    const state: OneTwentyOneSeatState = {
      participantRef: "participant-1",
      sideKey: "A",
      currentTarget: 121,
      remainingInAttempt: 40,
      visitsThisAttempt: 1,
      status: "IN_PROGRESS",
      attemptsCompleted: 3,
      floorTarget: 121,
      highestTarget: 121,
    };
    const next = applyOneTwentyOneVisit(state, {
      scoreAttempted: 40,
      finishedOnDouble: true,
    });
    expect(next.attemptsCompleted).toBe(4);
  });

  it("increments on a cap checkout (WON)", () => {
    const state: OneTwentyOneSeatState = {
      participantRef: "participant-1",
      sideKey: "A",
      currentTarget: 170,
      remainingInAttempt: 40,
      visitsThisAttempt: 0,
      status: "IN_PROGRESS",
      attemptsCompleted: 49,
      floorTarget: 121,
      highestTarget: 170,
    };
    const next = applyOneTwentyOneVisit(state, {
      scoreAttempted: 40,
      finishedOnDouble: true,
    });
    expect(next.attemptsCompleted).toBe(50);
  });

  it("increments on a 3rd-visit fail-reset", () => {
    const state: OneTwentyOneSeatState = {
      participantRef: "participant-1",
      sideKey: "A",
      currentTarget: 130,
      remainingInAttempt: 30,
      visitsThisAttempt: 2,
      status: "IN_PROGRESS",
      attemptsCompleted: 2,
      floorTarget: 121,
      highestTarget: 130,
    };
    const next = applyOneTwentyOneVisit(state, { scoreAttempted: 40 });
    expect(next.attemptsCompleted).toBe(3);
  });
});

describe("oneTwentyOneV2EngineFactory", () => {
  const v2Config = (
    durationType: OneTwentyOneV2Snapshot["durationType"],
    durationValue?: number,
  ): Seated<OneTwentyOneV2Snapshot> => ({
    seats: SEATS,
    durationType,
    durationValue,
  });

  it("registers itself under 121_V2", () => {
    expect(oneTwentyOneV2EngineFactory.rulesetVersionKey).toBe("121_V2");
    expect(getEngineFactory("121_V2")).toBe(oneTwentyOneV2EngineFactory);
  });

  it("builds an engine reporting rulesetVersionKey 121_V2", () => {
    const engine = oneTwentyOneV2EngineFactory.create(v2Config("TARGET"));
    expect(engine).toBeInstanceOf(OneTwentyOneEngine);
    expect(engine.rulesetVersionKey).toBe("121_V2");
  });

  it("121_V1's own factory keeps reporting rulesetVersionKey 121_V1", () => {
    const engine = oneTwentyOneEngineFactory.create(config());
    expect(engine.rulesetVersionKey).toBe("121_V1");
  });

  describe("TARGET — identical to 121_V1", () => {
    it("only completes on a cap checkout, exactly like 121_V1", () => {
      const engine = oneTwentyOneV2EngineFactory.create(v2Config("TARGET"));
      expect(engine.isComplete()).toBe(false);
      engine.record({ scoreAttempted: 60 });
      expect(engine.isComplete()).toBe(false);
    });
  });

  describe("ROUNDS", () => {
    it("is not complete before the round budget is reached", () => {
      const engine = oneTwentyOneV2EngineFactory.create(v2Config("ROUNDS", 2));
      bustAttempt(engine as unknown as OneTwentyOneGameEngine);
      expect(engine.isComplete()).toBe(false);
    });

    it("completes once attemptsCompleted reaches duration_value, via a fail-reset", () => {
      const engine = oneTwentyOneV2EngineFactory.create(v2Config("ROUNDS", 2));
      bustAttempt(engine as unknown as OneTwentyOneGameEngine);
      bustAttempt(engine as unknown as OneTwentyOneGameEngine);
      expect(engine.isComplete()).toBe(true);
      expect(engine.state().seats[0].attemptsCompleted).toBe(2);
    });

    it("completes early via a checkout that reaches the round budget, and wouldComplete predicts it", () => {
      const engine = oneTwentyOneV2EngineFactory.create(v2Config("ROUNDS", 1));
      expect(
        engine.wouldComplete({ scoreAttempted: 121, finishedOnDouble: true }),
      ).toBe(true);
      const after = engine.record({
        scoreAttempted: 121,
        finishedOnDouble: true,
      });
      expect(engine.isComplete()).toBe(true);
      expect(after.seats[0].attemptsCompleted).toBe(1);
      expect(after.seats[0].currentTarget).toBe(122);
    });

    it("recognizes an inner-bull checkout dart the same as a double, completing the round early (F44)", () => {
      const dartAt = (
        x: number,
        y: number,
        hitZoneKey: DartZoneKey,
        hitTargetNumber: number | null,
      ): DartObservation => ({
        hitTargetNumber,
        hitZoneKey,
        locationX: x,
        locationY: y,
      });
      const engine = oneTwentyOneV2EngineFactory.create(v2Config("ROUNDS", 1));
      engine.record({ scoreAttempted: 71 });

      expect(engine.wouldComplete(dartAt(0, 0, "INNER_BULL", 25))).toBe(true);

      const after = engine.record(dartAt(0, 0, "INNER_BULL", 25));
      expect(engine.isComplete()).toBe(true);
      expect(after.seats[0].attemptsCompleted).toBe(1);
    });

    it("a checkout still climbs to the cap and wins the session even mid-ROUNDS-budget", () => {
      const engine = oneTwentyOneV2EngineFactory.create(v2Config("ROUNDS", 50));
      for (let target = 121; target < 170; target++) {
        engine.record({ scoreAttempted: target, finishedOnDouble: true });
      }
      const won = engine.record({
        scoreAttempted: 170,
        finishedOnDouble: true,
      });
      expect(won.status).toBe("WON");
      expect(engine.isComplete()).toBe(true);
    });
  });

  describe("MINUTES", () => {
    it("is not complete before the timer expires, even after several attempts", () => {
      const engine = oneTwentyOneV2EngineFactory.create(v2Config("MINUTES", 5));
      bustAttempt(engine as unknown as OneTwentyOneGameEngine);
      bustAttempt(engine as unknown as OneTwentyOneGameEngine);
      expect(engine.isComplete()).toBe(false);
    });

    it("stays false mid-attempt after the timer expires — finishes the in-flight attempt first", () => {
      const engine = oneTwentyOneV2EngineFactory.create(
        v2Config("MINUTES", 5),
      ) as OneTwentyOneEngine;
      engine.record({ scoreAttempted: 40 });
      engine.expireTimer();
      expect(engine.isComplete()).toBe(false);
    });

    it("flips true the instant the in-flight attempt closes, once the timer has expired", () => {
      const engine = oneTwentyOneV2EngineFactory.create(
        v2Config("MINUTES", 5),
      ) as OneTwentyOneEngine;
      engine.record({ scoreAttempted: 40 });
      engine.expireTimer();
      engine.record({ scoreAttempted: 60 });
      engine.record({ scoreAttempted: 60 });
      expect(engine.isComplete()).toBe(true);
    });

    it("wouldComplete predicts a checkout that closes the attempt once the timer has expired", () => {
      const engine = oneTwentyOneV2EngineFactory.create(
        v2Config("MINUTES", 5),
      ) as OneTwentyOneEngine;
      engine.expireTimer();
      expect(
        engine.wouldComplete({ scoreAttempted: 121, finishedOnDouble: true }),
      ).toBe(true);
    });

    it("wouldComplete is false for a checkout before the timer has expired", () => {
      const engine = oneTwentyOneV2EngineFactory.create(v2Config("MINUTES", 5));
      expect(
        engine.wouldComplete({ scoreAttempted: 121, finishedOnDouble: true }),
      ).toBe(false);
    });

    it("does not complete on the very next non-closing record after two attempts had already resolved before expiry", () => {
      const engine = oneTwentyOneV2EngineFactory.create(
        v2Config("MINUTES", 5),
      ) as OneTwentyOneEngine;
      bustAttempt(engine as unknown as OneTwentyOneGameEngine);
      bustAttempt(engine as unknown as OneTwentyOneGameEngine);
      engine.expireTimer();
      engine.record({ scoreAttempted: 40 });
      expect(engine.isComplete()).toBe(false);
    });
  });

  describe("rehydration carries duration config", () => {
    it("a resumed 121_V2 ROUNDS engine keeps evaluating against the same budget", () => {
      const first = oneTwentyOneV2EngineFactory.create(v2Config("ROUNDS", 1));
      first.record({ scoreAttempted: 121, finishedOnDouble: true });
      const resumed = oneTwentyOneV2EngineFactory.create(
        v2Config("ROUNDS", 1),
        first.facts(),
      );
      expect(resumed.isComplete()).toBe(true);
    });
  });
});

describe("mixed input and solo-only durations", () => {
  const T20_AT: DartObservation = {
    hitTargetNumber: null,
    hitZoneKey: "MISS",
    locationX: 0,
    locationY: -102,
  };

  it("refuses a keypad total while a board visit is open, leaving the facts", () => {
    const engine = new OneTwentyOneEngine(config());
    engine.record(T20_AT);
    const before = engine.facts();
    expect(() => engine.record({ scoreAttempted: 61 })).toThrow(
      "Finish the open visit on the board before entering a keypad total.",
    );
    expect(engine.facts()).toEqual(before);
  });

  it("reads only seat 0's attempts for a duel ROUNDS config, which rejectSeatRequest never seats", () => {
    const duel = {
      durationType: "ROUNDS",
      durationValue: 1,
      seats: [
        ...SEATS,
        { ...SEATS[0], participantRef: "participant-2", sideKey: "B" },
      ],
    } satisfies Seated<OneTwentyOneV2Snapshot>;
    const engine = oneTwentyOneV2EngineFactory.create(duel);
    engine.record({ scoreAttempted: 121, finishedOnDouble: true });
    expect(engine.state().seats.map((s) => s.attemptsCompleted)).toEqual([
      1, 0,
    ]);
    expect(engine.isComplete()).toBe(true);
  });
});

describe("121_V3 — dart budget, fail rule and safehouse", () => {
  const TWO_SEATS = [
    ...SEATS,
    {
      participantRef: "participant-2",
      displayName: "Sam",
      sideKey: "B",
      participantTypeKey: "GUEST" as const,
    },
  ];

  function v3Config(
    overrides: Partial<OneTwentyOneV3Snapshot> = {},
    seats: Seated<OneTwentyOneV3Snapshot>["seats"] = SEATS,
  ): Seated<OneTwentyOneV3Snapshot> {
    return {
      durationType: "TARGET",
      durationValue: undefined,
      dartBudget: 9,
      failRule: "EASY",
      safehouse: false,
      ...overrides,
      seats,
    };
  }

  const v3 = (
    overrides: Partial<OneTwentyOneV3Snapshot> = {},
    seats?: Seated<OneTwentyOneV3Snapshot>["seats"],
  ) => oneTwentyOneV3EngineFactory.create(v3Config(overrides, seats));

  /** Checks out every target from the current one up to `target` minus 1, each in the first visit. */
  function climbTo(engine: OneTwentyOneGameEngine, target: number): void {
    for (let at = engine.state().seats[0].currentTarget; at < target; at += 1)
      engine.record({ scoreAttempted: at, finishedOnDouble: true });
  }

  const miss = { scoreAttempted: 0 };
  const targets = (state: OneTwentyOneState, index = 0) => {
    const { currentTarget, floorTarget, highestTarget } = state.seats[index];
    return { currentTarget, floorTarget, highestTarget };
  };

  it("registers itself under 121_V3 with 121_V3's own key", () => {
    expect(getEngineFactory("121_V3")).toBe(oneTwentyOneV3EngineFactory);
    expect(v3().rulesetVersionKey).toBe("121_V3");
  });

  it.each([
    [3, 1],
    [6, 2],
    [9, 3],
  ] as const)(
    "a budget of %i darts fails the attempt after %i visits",
    (dartBudget, visits) => {
      expect(oneTwentyOneVisitsPerAttempt(v3Config({ dartBudget }))).toBe(
        visits,
      );
      const engine = v3({ dartBudget });
      for (let visit = 1; visit < visits; visit += 1)
        expect(engine.record(miss).seats[0]).toMatchObject({
          attemptsCompleted: 0,
          visitsThisAttempt: visit,
        });
      expect(engine.record(miss).seats[0]).toMatchObject({
        attemptsCompleted: 1,
        visitsThisAttempt: 0,
        remainingInAttempt: 121,
      });
    },
  );

  it("reads 3 visits per attempt from 121_V1's and 121_V2's configs", () => {
    expect(oneTwentyOneVisitsPerAttempt(config())).toBe(3);
    expect(
      oneTwentyOneVisitsPerAttempt({
        durationType: "TARGET",
        durationValue: undefined,
        seats: SEATS,
      }),
    ).toBe(3);
  });

  it.each([
    ["EASY", 124],
    ["HARD", 123],
    ["EXTREME", 121],
  ] as const)("a failed 124 under %s plays %i next", (failRule, next) => {
    const engine = v3({ dartBudget: 3, failRule });
    climbTo(engine, 124);
    expect(targets(engine.record(miss))).toEqual({
      currentTarget: next,
      floorTarget: 121,
      highestTarget: 124,
    });
  });

  it("hard fail never drops below 121", () => {
    const engine = v3({ dartBudget: 3, failRule: "HARD" });
    expect(engine.record(miss).seats[0].currentTarget).toBe(121);
  });

  it("a first-visit checkout sets the floor an extreme fail returns to", () => {
    const engine = v3({ dartBudget: 9, failRule: "EXTREME", safehouse: true });
    climbTo(engine, 123);
    expect(targets(engine.state())).toEqual({
      currentTarget: 123,
      floorTarget: 122,
      highestTarget: 123,
    });
    engine.record(miss);
    engine.record({ scoreAttempted: 123, finishedOnDouble: true });
    expect(targets(engine.state())).toMatchObject({
      currentTarget: 124,
      floorTarget: 122,
    });
    engine.record(miss);
    engine.record(miss);
    expect(targets(engine.record(miss))).toEqual({
      currentTarget: 122,
      floorTarget: 122,
      highestTarget: 124,
    });
  });

  it("a hard fail stops at the safehouse", () => {
    const engine = v3({ dartBudget: 3, failRule: "HARD", safehouse: true });
    climbTo(engine, 123);
    expect(engine.record(miss).seats[0].currentTarget).toBe(122);
    expect(engine.record(miss).seats[0].currentTarget).toBe(122);
  });

  it("a checkout after a first-visit bust sets no safehouse", () => {
    const engine = v3({ failRule: "HARD", safehouse: true });
    climbTo(engine, 122);
    engine.record({ scoreAttempted: 130 });
    engine.record({ scoreAttempted: 122, finishedOnDouble: true });
    expect(targets(engine.state())).toMatchObject({
      currentTarget: 123,
      floorTarget: 121,
    });
  });

  it("without the safehouse a first-visit checkout keeps the floor at 121", () => {
    const engine = v3({ failRule: "HARD" });
    climbTo(engine, 125);
    expect(engine.state().seats[0].floorTarget).toBe(121);
  });

  it("undo steps back over a failed attempt and a replay restores the state", () => {
    const settings = {
      dartBudget: 6,
      failRule: "EXTREME",
      safehouse: true,
    } as const;
    const engine = v3(settings);
    climbTo(engine, 124);
    engine.record(miss);
    const before = engine.state();
    const factsBefore = engine.facts();
    engine.record(miss);
    expect(engine.state().seats[0].currentTarget).toBe(123);

    expect(engine.undo()).toBe(true);
    expect(engine.state()).toEqual(before);
    expect(
      oneTwentyOneV3EngineFactory
        .create(v3Config(settings), factsBefore)
        .state(),
    ).toEqual(before);
  });

  it("folds one log to the same state as 121_V2 under the default settings", () => {
    const v2 = oneTwentyOneV2EngineFactory.create({
      durationType: "TARGET",
      durationValue: undefined,
      seats: SEATS,
    });
    const engine = v3();
    for (const input of [
      { scoreAttempted: 121, finishedOnDouble: true },
      { scoreAttempted: 60 },
      { scoreAttempted: 100 },
      miss,
      { scoreAttempted: 122, finishedOnDouble: true },
    ])
      expect(engine.record(input)).toEqual(v2.record(input));
  });

  it("keeps each seat's floor and target apart in a 1v1", () => {
    const engine = v3(
      { dartBudget: 3, failRule: "EXTREME", safehouse: true },
      TWO_SEATS,
    );
    engine.record({ scoreAttempted: 121, finishedOnDouble: true });
    engine.record(miss);
    engine.record({ scoreAttempted: 122, finishedOnDouble: true });
    const state = engine.record(miss);
    expect(targets(state, 0)).toMatchObject({
      currentTarget: 123,
      floorTarget: 122,
    });
    expect(targets(state, 1)).toMatchObject({
      currentTarget: 121,
      floorTarget: 121,
    });
  });

  it("ends a ROUNDS session on failed attempts of the chosen budget", () => {
    const engine = v3({
      durationType: "ROUNDS",
      durationValue: 2,
      dartBudget: 3,
    });
    engine.record(miss);
    expect(engine.isComplete()).toBe(false);
    engine.record(miss);
    expect(engine.isComplete()).toBe(true);
  });

  it("a board visit closes early in the budget's last visit, which is the first at 3 darts", () => {
    const opening: DartObservation = {
      hitTargetNumber: 1,
      hitZoneKey: "OUTER_SINGLE",
      locationX: 42,
      locationY: -128,
    };
    expect(v3({ dartBudget: 9 }).record(opening).seats[0]).toMatchObject({
      attemptsCompleted: 0,
      remainingInAttempt: 120,
    });
    expect(v3({ dartBudget: 3 }).record(opening).seats[0]).toMatchObject({
      attemptsCompleted: 1,
      remainingInAttempt: 121,
    });
  });
});
