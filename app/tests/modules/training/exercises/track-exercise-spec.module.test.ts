import { describe, expect, it } from "vitest";
import {
  tallyTotals,
  trackExercise,
  trackExerciseSpec,
} from "@modules/training/exercises/track-exercise-spec.module";
import {
  boardScorePoints,
  closeAfter,
  pathTarget,
} from "@modules/game/track-policies";
import type { TrackExerciseDefinition } from "@modules/interfaces";
import { isHitOn, numbersPath } from "@modules/game/board-progression.module";
import type {
  DartObservation,
  EngineFacts,
  TrackSeat,
  TrackTarget,
  TurnFact,
} from "@modules/types";

type Config = { start: number };
type State = {
  score: number;
  index: number;
  seen: number;
  expired: boolean;
  darts: number;
};

const definition: TrackExerciseDefinition<Config, { seen: number }, State> = {
  exerciseRulesetVersionKey: "TARGET_SCORING_V1",
  parse: (config) => config,
  rules: () => ({
    doneMessage: "never",
    startScore: 5,
    target: pathTarget(numbersPath()),
    hit: isHitOn,
    points: (_target, _observation, hit) => (hit ? 1 : 0),
    onDart: (seat) => ({ ...seat, ext: { seen: seat.ext.seen + 1 } }),
    visitOpen: closeAfter(3),
  }),
  initialExt: (config) => ({ seen: config.start }),
  project: (seat, _config, expired, facts) => ({
    score: seat.score,
    index: seat.targetIndex,
    seen: seat.ext.seen,
    expired,
    darts: facts.turns.flatMap((turn) => turn.darts).length,
  }),
  intent: (state) => ({
    intendedTargetNumber: state.index + 1,
    intendedZoneKey: "SINGLE",
  }),
};

const spec = trackExerciseSpec(definition);

const dart = (n: number): DartObservation => ({
  hitTargetNumber: n,
  hitZoneKey: "SINGLE",
  locationX: null,
  locationY: null,
});

function facts(darts: DartObservation[]): EngineFacts {
  const turn = { darts } as unknown as TurnFact;
  return { stages: [], turns: [turn] };
}

describe("trackExerciseSpec", () => {
  it("folds the solo seat from the rules' start score and initial ext through the kernel", () => {
    expect(spec.fold(facts([dart(1), dart(7)]), { start: 10 }, false)).toEqual({
      score: 6,
      index: 0,
      seen: 12,
      expired: false,
      darts: 2,
    });
  });

  it("passes expiry through to the projection", () => {
    expect(spec.fold(facts([]), { start: 0 }, true).expired).toBe(true);
  });

  it("closes a visit at three darts", () => {
    const open = { darts: [1, 2] } as unknown as TurnFact;
    const full = { darts: [1, 2, 3] } as unknown as TurnFact;
    const state = spec.fold(facts([]), { start: 0 }, false);
    expect(spec.isVisitOpen(open, state)).toBe(true);
    expect(spec.isVisitOpen(full, state)).toBe(false);
  });

  it("keeps the definition's key, parse and intent", () => {
    expect(spec.exerciseRulesetVersionKey).toBe("TARGET_SCORING_V1");
    expect(spec.parse({ start: 3 })).toEqual({ start: 3 });
    expect(
      spec.intent(
        { score: 0, index: 4, seen: 0, expired: false, darts: 0 },
        { start: 0 },
      ),
    ).toEqual({ intendedTargetNumber: 5, intendedZoneKey: "SINGLE" });
  });

  it("folds a ruleset whose path mixes beds and zones", () => {
    const zoneSpec = trackExerciseSpec<
      Record<string, never>,
      null,
      number,
      TrackTarget
    >({
      exerciseRulesetVersionKey: "HIT_COUNT_V1",
      parse: (config) => config,
      rules: () => ({
        doneMessage: "done",
        target: () => ({ kind: "ANY_TREBLE" }),
        hit: isHitOn,
        points: boardScorePoints,
        visitOpen: closeAfter(3),
      }),
      initialExt: () => null,
      project: (seat) => seat.score,
      intent: () => ({
        intendedTargetNumber: null,
        intendedZoneKey: "TREBLE",
      }),
    });
    const treble: DartObservation = {
      hitTargetNumber: 19,
      hitZoneKey: "TREBLE",
      locationX: null,
      locationY: null,
    };
    expect(zoneSpec.fold(facts([treble]), {}, false)).toBe(57);
  });
});

describe("tallyTotals", () => {
  it("sums hits per target and counts every dart in the log", () => {
    const log = {
      stages: [],
      turns: [{ darts: [{}, {}, {}] }, { darts: [{}] }],
    } as unknown as EngineFacts;
    expect(tallyTotals([2, 0, 1], log)).toEqual({ hits: 3, dartsThrown: 4 });
  });

  it("is zero over an empty log", () => {
    expect(tallyTotals([], { stages: [], turns: [] })).toEqual({
      hits: 0,
      dartsThrown: 0,
    });
  });
});

describe("trackExerciseSpec ends", () => {
  const definition = {
    exerciseRulesetVersionKey: "TARGET_SCORING_V1" as const,
    parse: (config: Config) => config,
    rules: () => ({
      doneMessage: "never",
      startScore: 0,
      target: pathTarget(numbersPath()),
      hit: isHitOn,
      points: () => 0,
      onDart: (seat: TrackSeat<object>) => seat,
      visitOpen: closeAfter(3),
    }),
    initialExt: () => ({}),
    project: () => ({ done: false }),
    intent: () => ({
      intendedTargetNumber: 20,
      intendedZoneKey: "SINGLE" as const,
    }),
  };

  it("forwards the definition's ends", () => {
    const ends = (state: { done: boolean }) => state.done;
    expect(trackExerciseSpec({ ...definition, ends }).ends).toBe(ends);
  });

  it("closes a short visit once the definition's ends holds", () => {
    const bound = trackExerciseSpec<Config, object, { done: boolean }>({
      ...definition,
      ends: (state) => state.done,
    });
    const short = { darts: [1] } as unknown as TurnFact;
    expect(bound.isVisitOpen(short, { done: false })).toBe(true);
    expect(bound.isVisitOpen(short, { done: true })).toBe(false);
  });

  it("leaves ends undefined when the definition has none", () => {
    expect(trackExerciseSpec(definition).ends).toBeUndefined();
  });
});

describe("trackExercise", () => {
  it("registers the class that extends its engine, on the definition's fold", () => {
    const run = trackExercise(definition);
    class NamedEngine extends run.Engine {}
    const { factory, fold } = run.register(NamedEngine);
    const engine = factory.create({ start: 0 });
    engine.record(dart(1));
    expect(engine).toBeInstanceOf(NamedEngine);
    expect(engine.state()).toEqual(fold(engine.facts(), { start: 0 }, false));
  });
});
