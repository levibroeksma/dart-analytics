import { describe, it, expect } from "vitest";
import {
  BULL_500_DARTS_PER_VISIT,
  Bull500Engine,
  bull500EngineFactory,
  bull500RulesOf,
  bull500Runs,
  bull500Unlocked,
  bull500VisitPoints,
  foldBull500State,
} from "@modules/game/bull-500.engine.module";
import {
  boardScore,
  isEitherBull,
} from "@modules/game/board-progression.module";
import { dartGameEngineFactory } from "@modules/game/dart-engine-shell.module";
import { getEngineFactory } from "@modules/game/engine.registry";
import { DartFact as DartFactSchema } from "@routes/sessions/types";
import { seededUniform } from "@modules/game/seeded-rng.module";
import { randomObservation } from "./support/engine-oracle";
import type {
  DartFact,
  DartObservation,
  DartZoneKey,
  Bull500State,
} from "@modules/types";
import type {
  Bull500Snapshot,
  Bull500V2Snapshot,
  Bull500V3Snapshot,
  Seated,
} from "@lib/types";

function dart(
  hitTargetNumber: number | null,
  hitZoneKey: DartZoneKey,
): DartFact {
  return {
    sequence: 1,
    intendedTargetNumber: null,
    intendedZoneKey: null,
    hitTargetNumber,
    hitZoneKey,
    locationX: null,
    locationY: null,
    score: boardScore(hitTargetNumber, hitZoneKey),
  };
}

const s = (n: number) => dart(n, "OUTER_SINGLE");
const d = (n: number) => dart(n, "DOUBLE");
const t = (n: number) => dart(n, "TREBLE");
const outerBull = dart(25, "OUTER_BULL");
const innerBull = dart(25, "INNER_BULL");
const miss = dart(null, "MISS");

describe("bull500VisitPoints", () => {
  it.each([
    ["no bull scores nothing", [s(20), t(20), d(20)], 0],
    ["outer bull then T20 and S20", [outerBull, t(20), s(20)], 80],
    [
      "T20, inner bull, D20 scores only the double",
      [t(20), innerBull, d(20)],
      40,
    ],
    ["a bull on dart 3 leaves no scoring dart", [t(20), s(20), outerBull], 0],
    ["T20 before the bull scores 0, not 120", [t(20), outerBull, t(20)], 60],
    [
      "a second bull after the unlock scores 0",
      [outerBull, innerBull, t(20)],
      60,
    ],
    ["a bull after the live dart scores 0", [outerBull, t(20), innerBull], 60],
    ["an off-20 dart after the unlock scores 0", [outerBull, s(19), d(20)], 40],
    [
      "an off-board dart after the unlock scores 0",
      [outerBull, miss, s(20)],
      20,
    ],
    ["bull on dart 1 then two misses", [innerBull, miss, miss], 0],
  ])("%s", (_label, darts, points) => {
    expect(bull500VisitPoints(darts, [20])).toBe(points);
  });
});

describe("bull500RulesOf", () => {
  it("reads V1 and V2 as 500 on the 20, three darts a visit", () => {
    expect(BULL_500_DARTS_PER_VISIT).toBe(3);
    expect(bull500RulesOf(solo)).toEqual({ target: 500, liveNumbers: [20] });
    expect(bull500RulesOf(timed)).toEqual({ target: 500, liveNumbers: [20] });
  });

  it("reads V3's target and live number or numbers", () => {
    const config = { ...timed, target: 300 as const };
    expect(bull500RulesOf({ ...config, liveNumber: "19" })).toEqual({
      target: 300,
      liveNumbers: [19],
    });
    expect(
      bull500RulesOf({ ...config, liveNumber: "19_20" }).liveNumbers,
    ).toEqual([19, 20]);
  });
});

describe("bull500Unlocked", () => {
  it("ignores a bull number stored with a MISS zone", () => {
    expect(bull500Unlocked([dart(25, "MISS")])).toBe(false);
    expect(bull500VisitPoints([dart(25, "MISS"), t(20), t(20)], [20])).toBe(0);
  });

  it("is true when an outer or inner bull is among the darts", () => {
    expect(bull500Unlocked([s(20), outerBull])).toBe(true);
    expect(bull500Unlocked([innerBull])).toBe(true);
  });

  it("unlocks on exactly the darts the shared either-bull check accepts", () => {
    for (const d of [outerBull, innerBull, s(20), dart(25, "MISS")])
      expect(bull500Unlocked([d])).toBe(isEitherBull(d));
  });

  it("is false without a bull", () => {
    expect(bull500Unlocked([])).toBe(false);
    expect(bull500Unlocked([t(20), miss])).toBe(false);
  });
});

const solo: Seated<Bull500Snapshot> = {
  target: 500,
  live_number: 20,
  seats: [
    {
      participantRef: "p1",
      displayName: "Player 1",
      sideKey: "A",
      participantTypeKey: "PLAYER" as const,
    },
  ],
};

function obs(
  hitTargetNumber: number | null,
  hitZoneKey: DartZoneKey,
): DartObservation {
  return { hitTargetNumber, hitZoneKey, locationX: null, locationY: null };
}

const os = (n: number) => obs(n, "OUTER_SINGLE");
const ot = (n: number) => obs(n, "TREBLE");
const oBull = obs(25, "OUTER_BULL");
const iBull = obs(25, "INNER_BULL");
const oMiss = obs(null, "MISS");

const LOCKED_VISIT = [os(1), os(1), os(1)];
const WORTH_120 = [oBull, ot(20), ot(20)];
const AT_480 = [...WORTH_120, ...WORTH_120, ...WORTH_120, ...WORTH_120];

function engineAfter(observations: DartObservation[]): Bull500Engine {
  const engine = new Bull500Engine(solo);
  for (const observation of observations) engine.record(observation);
  return engine;
}

const seatOf = (state: Bull500State) => state.seats[0];

describe("bull 500 engine", () => {
  it("registers BULL_500_V1 as a PER_SEAT engine", () => {
    expect(getEngineFactory("BULL_500_V1")).toBe(bull500EngineFactory);
    expect(bull500EngineFactory.stageOwnership).toBe("PER_SEAT");
  });

  it("folds an empty log to the starting state", () => {
    expect(foldBull500State({ stages: [], turns: [] }, solo)).toEqual({
      activeParticipantRef: "p1",
      status: "IN_PROGRESS",
      winningSideKey: null,
      timerExpired: false,
      seats: [
        {
          participantRef: "p1",
          sideKey: "A",
          total: 0,
          visits: 0,
          dartsThrown: 0,
          bestVisit: 0,
          latestPoints: 0,
          scoringVisits: 0,
          openTotal: 0,
          dartsInVisit: 0,
          unlocked: false,
        },
      ],
    });
  });

  it("books a visit's points and tracks the best visit", () => {
    const state = engineAfter([
      ...WORTH_120,
      oBull,
      os(20),
      oMiss,
      ...LOCKED_VISIT,
    ]).state();
    expect(seatOf(state)).toMatchObject({
      total: 140,
      visits: 3,
      dartsThrown: 9,
      bestVisit: 120,
      scoringVisits: 2,
    });
  });

  it("the unlock does not carry to the next visit", () => {
    const state = engineAfter([
      os(1),
      os(1),
      oBull,
      os(20),
      os(20),
      os(20),
    ]).state();
    expect(seatOf(state)).toMatchObject({ total: 0, visits: 2 });
  });

  it("a second bull after the unlock scores nothing", () => {
    const state = engineAfter([oBull, iBull, ot(20)]).state();
    expect(seatOf(state).total).toBe(60);
  });

  it("an open visit shows its darts and whether it has unlocked", () => {
    const engine = new Bull500Engine(solo);
    engine.record(os(1));
    expect(seatOf(engine.state())).toMatchObject({
      dartsInVisit: 1,
      unlocked: false,
      total: 0,
    });
    engine.record(oBull);
    expect(seatOf(engine.state())).toMatchObject({
      dartsInVisit: 2,
      unlocked: true,
    });
    engine.record(os(20));
    expect(seatOf(engine.state())).toMatchObject({
      dartsInVisit: 0,
      unlocked: false,
      total: 20,
    });
  });

  it("passing 500 on dart 2 still takes dart 3 and completes only at visit close", () => {
    const engine = engineAfter([...AT_480, oBull, ot(20)]);
    expect(engine.state().status).toBe("IN_PROGRESS");
    expect(engine.isComplete()).toBe(false);
    engine.record(os(5));
    expect(engine.state()).toMatchObject({
      status: "COMPLETE",
      winningSideKey: "A",
    });
    expect(seatOf(engine.state())).toMatchObject({
      total: 540,
      visits: 5,
      dartsThrown: 15,
      bestVisit: 120,
    });
    expect(engine.isComplete()).toBe(true);
    expect(engine.facts().turns.at(-1)?.darts).toHaveLength(3);
  });

  it("an overshoot completes the game without a bust", () => {
    const state = engineAfter([...AT_480, oBull, ot(20), ot(20)]).state();
    expect(seatOf(state).total).toBe(600);
    expect(state.status).toBe("COMPLETE");
  });

  it("landing exactly on 500 completes the game", () => {
    const state = engineAfter([...AT_480, oBull, os(20), oMiss]).state();
    expect(seatOf(state).total).toBe(500);
    expect(state.status).toBe("COMPLETE");
  });

  it("refuses a dart after the game is complete", () => {
    const engine = engineAfter([...AT_480, oBull, ot(20), ot(20)]);
    expect(() => engine.record(oMiss)).toThrow(/game has ended/);
  });

  it("undoing the finishing dart reopens the visit and the game", () => {
    const engine = engineAfter([...AT_480, oBull, ot(20), os(5)]);
    expect(engine.undo()).toBe(true);
    expect(engine.state()).toMatchObject({
      status: "IN_PROGRESS",
      winningSideKey: null,
    });
    expect(seatOf(engine.state())).toMatchObject({
      total: 480,
      dartsInVisit: 2,
      unlocked: true,
    });
    expect(engine.isComplete()).toBe(false);
    engine.record(os(5));
    const rebuilt = bull500EngineFactory.create(solo, engine.facts());
    expect(rebuilt.state()).toEqual(engine.state());
  });

  it("wouldComplete is true only for the third dart that reaches 500", () => {
    expect(new Bull500Engine(solo).wouldComplete(oBull)).toBe(false);
    expect(engineAfter(AT_480).wouldComplete(ot(20))).toBe(false);
    const afterBull = engineAfter([...AT_480, oBull]);
    expect(afterBull.wouldComplete(ot(20))).toBe(false);
    const afterMiss = engineAfter([...AT_480, oBull, oMiss]);
    expect(afterMiss.wouldComplete(os(20))).toBe(true);
    expect(afterMiss.wouldComplete(oMiss)).toBe(false);
  });

  it("wouldComplete is false once the game is complete", () => {
    const engine = engineAfter([...AT_480, oBull, ot(20), ot(20)]);
    expect(engine.isComplete()).toBe(true);
    expect(engine.wouldComplete(os(20))).toBe(false);
  });

  it("stores no intent: the aim is derived from the dart order", () => {
    const [first, second] = engineAfter([os(1), oBull, os(20), os(1)]).facts()
      .turns;
    for (const dart of [...first.darts, ...second.darts]) {
      expect(dart).toMatchObject({
        intendedTargetNumber: null,
        intendedZoneKey: null,
      });
    }
  });

  it("writes darts the API schema accepts, intent and bull included", () => {
    const darts = engineAfter([os(1), iBull, ot(20), oMiss]).facts().turns[0]
      .darts;
    expect(darts).toHaveLength(3);
    for (const dart of darts) {
      expect(DartFactSchema.safeParse(dart).success).toBe(true);
    }
  });

  it("replays a full game to 500 as a golden trace", () => {
    const engine = new Bull500Engine(solo);
    const visits = [
      [os(1), os(2), os(3)],
      [oBull, ot(20), ot(20)],
      [ot(20), oBull, os(20)],
      [oBull, os(19), ot(20)],
      [oBull, ot(20), oBull],
      [iBull, ot(20), ot(20)],
      [oBull, os(20), oMiss],
    ];
    const totals: number[] = [];
    for (const visit of visits) {
      for (const dart of visit) engine.record(dart);
      totals.push(seatOf(engine.state()).total);
    }
    expect(totals).toEqual([0, 120, 140, 200, 260, 380, 400]);
    expect(engine.state().status).toBe("IN_PROGRESS");
    for (const dart of [oBull, ot(20), ot(20)]) engine.record(dart);
    expect(engine.state()).toMatchObject({
      status: "COMPLETE",
      winningSideKey: "A",
      seats: [
        {
          total: 520,
          visits: 8,
          dartsThrown: 24,
          bestVisit: 120,
          scoringVisits: 7,
        },
      ],
    });
  });

  it("stores a bull with its board score, never game points", () => {
    const [bull, live] = engineAfter([iBull, ot(20)]).facts().turns[0].darts;
    expect(bull).toMatchObject({ score: 50, hitTargetNumber: 25 });
    expect(live).toMatchObject({ score: 60 });
  });

  it("a factory for an unserved key throws", () => {
    expect(() =>
      dartGameEngineFactory(
        new Bull500Engine(solo).spec,
        Bull500Engine,
        "FIVES_V1",
      ),
    ).toThrow(/is not served by this spec/);
  });

  it("rehydrating from facts matches live recording", () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const rand = seededUniform(seed, 0);
      const engine = new Bull500Engine(solo);
      for (let step = 0; step < 600 && !engine.isComplete(); step += 1) {
        if (rand() < 0.15) engine.undo();
        else engine.record(randomObservation(rand));
        const rebuilt = bull500EngineFactory.create(solo, engine.facts());
        expect(rebuilt.state()).toEqual(engine.state());
      }
    }
  });
});

const timed: Seated<Bull500V2Snapshot> = {
  target: 500,
  liveNumber: 20,
  durationType: "MINUTES",
  durationValue: 10,
  seats: solo.seats,
};

const RUN_OF_5 = [...AT_480, ...WORTH_120];
const RUN_OF_6 = [...LOCKED_VISIT, ...RUN_OF_5];

function timedAfter(observations: DartObservation[]): Bull500Engine {
  const engine = new Bull500Engine(timed);
  for (const observation of observations) engine.record(observation);
  return engine;
}

describe("bull500Runs", () => {
  it("opens the next run on the visit after 500", () => {
    const turnsOf = (observations: DartObservation[]) =>
      timedAfter(observations).facts().turns;
    const rules = { target: 500, liveNumbers: [20] };
    expect(bull500Runs([], rules)).toEqual([[]]);
    expect(
      bull500Runs(turnsOf(RUN_OF_5), rules).map((run) => run.length),
    ).toEqual([5]);
    expect(
      bull500Runs(turnsOf([...RUN_OF_5, ...RUN_OF_6, oBull]), rules).map(
        (run) => run.length,
      ),
    ).toEqual([5, 6, 1]);
  });
});

describe("bull 500 V2, timed", () => {
  it("registers BULL_500_V2 beside V1", () => {
    expect(getEngineFactory("BULL_500_V2")?.rulesetVersionKey).toBe(
      "BULL_500_V2",
    );
    expect(getEngineFactory("BULL_500_V2")?.stageOwnership).toBe("PER_SEAT");
  });

  it("untimed plays as V1: first to 500 wins", () => {
    const engine = new Bull500Engine({
      ...timed,
      durationType: "UNTIMED",
      durationValue: null,
    });
    for (const observation of RUN_OF_5) engine.record(observation);
    expect(engine.state()).toMatchObject({
      status: "COMPLETE",
      winningSideKey: "A",
    });
    expect(seatOf(engine.state()).timed).toBeUndefined();
  });

  it("reaching 500 leaves the run on the board and the session open", () => {
    const state = timedAfter(RUN_OF_5).state();
    expect(state).toMatchObject({
      status: "IN_PROGRESS",
      winningSideKey: null,
    });
    expect(seatOf(state)).toMatchObject({
      total: 600,
      timed: { run: 1, completed: 1, bestVisits: 5, bestTotal: 600 },
    });
  });

  it("the next visit's first dart starts the new run at 0", () => {
    const seat = seatOf(timedAfter([...RUN_OF_5, oBull]).state());
    expect(seat).toMatchObject({
      total: 0,
      visits: 5,
      timed: { run: 2, completed: 1 },
    });
  });

  it("keeps the fewest visits as the best run", () => {
    const state = timedAfter([
      ...RUN_OF_6,
      ...RUN_OF_5,
      ...RUN_OF_6,
      ...WORTH_120,
    ]).state();
    expect(seatOf(state)).toMatchObject({
      total: 120,
      timed: { run: 4, completed: 3, bestVisits: 5 },
    });
  });

  it("with no completed run, the best run is its highest total", () => {
    expect(seatOf(timedAfter(WORTH_120).state()).timed).toEqual({
      run: 1,
      completed: 0,
      bestVisits: null,
      bestTotal: 120,
    });
  });

  it("time up between visits ends the session with no winner", () => {
    const engine = timedAfter(WORTH_120);
    engine.expireTimer();
    expect(engine.isComplete()).toBe(true);
    expect(engine.state()).toMatchObject({
      status: "COMPLETE",
      winningSideKey: null,
      timerExpired: true,
    });
    expect(() => engine.record(oMiss)).toThrow(/game has ended/);
  });

  it("time up mid-visit plays the visit out, and it still counts", () => {
    const engine = timedAfter([...AT_480, oBull]);
    expect(engine.wouldComplete(ot(20))).toBe(false);
    engine.expireTimer();
    expect(engine.isComplete()).toBe(false);
    engine.record(ot(20));
    expect(engine.wouldComplete(ot(20))).toBe(true);
    engine.record(ot(20));
    expect(engine.isComplete()).toBe(true);
    expect(seatOf(engine.state()).timed).toMatchObject({
      completed: 1,
      bestVisits: 5,
    });
  });

  it("no dart completes a session whose clock still runs", () => {
    const engine = timedAfter([...AT_480, oBull, ot(20)]);
    expect(engine.wouldComplete(ot(20))).toBe(false);
  });

  it("undo steps back over the start of a run", () => {
    const engine = timedAfter([...RUN_OF_5, oBull]);
    engine.undo();
    expect(seatOf(engine.state())).toMatchObject({
      total: 600,
      timed: { run: 1 },
    });
  });
});

describe("bull 500 V3, the settings", () => {
  const configOf = (
    target: Bull500V3Snapshot["target"],
    liveNumber: Bull500V3Snapshot["liveNumber"],
  ): Seated<Bull500V3Snapshot> => ({
    target,
    liveNumber,
    durationType: "UNTIMED",
    durationValue: null,
    seats: solo.seats,
  });
  const after = (
    config: Seated<Bull500V3Snapshot>,
    observations: DartObservation[],
  ) => {
    const engine = new Bull500Engine(config);
    for (const observation of observations) engine.record(observation);
    return engine;
  };

  it("registers BULL_500_V3 beside V1 and V2", () => {
    expect(getEngineFactory("BULL_500_V3")?.rulesetVersionKey).toBe(
      "BULL_500_V3",
    );
  });

  it("scores only the chosen live number or numbers", () => {
    const visit = [oBull, ot(19), ot(20)];
    const pointsOn = (live: Bull500V3Snapshot["liveNumber"]) =>
      seatOf(after(configOf(500, live), visit).state()).total;
    expect([pointsOn("20"), pointsOn("19"), pointsOn("19_20")]).toEqual([
      60, 57, 117,
    ]);
  });

  it("ends at the close of the visit that reaches the target", () => {
    const engine = after(configOf(300, "20"), [...WORTH_120, ...WORTH_120]);
    for (const dart of [oBull, ot(20)]) engine.record(dart);
    expect(engine.state()).toMatchObject({ status: "IN_PROGRESS" });
    expect(engine.wouldComplete(os(1))).toBe(true);
    engine.record(os(1));
    expect(engine.state()).toMatchObject({
      status: "COMPLETE",
      winningSideKey: "A",
    });
  });

  it("keeps the latest visit's points, open or closed", () => {
    const engine = after(configOf(1000, "20"), [oBull, ot(20)]);
    expect(seatOf(engine.state()).latestPoints).toBe(60);
    engine.record(os(5));
    expect(seatOf(engine.state()).latestPoints).toBe(60);
    engine.record(os(5));
    expect(seatOf(engine.state()).latestPoints).toBe(0);
  });
});
