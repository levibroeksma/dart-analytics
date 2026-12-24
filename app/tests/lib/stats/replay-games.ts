import { zoneCentroid } from "@lib/game/board/board-geometry.module";
import { toWireConfig } from "@lib/game/rulesets/config-codec";
import { GAME_TYPE_BY_RULESET } from "@lib/game/rulesets/capabilities";
import {
  aroundTheClockEngineFactory,
  aroundTheClockV3EngineFactory,
} from "@modules/game/around-the-clock.engine.module";
import {
  baseballEngineFactory,
  baseballV2EngineFactory,
} from "@modules/game/baseball.engine.module";
import {
  bobs27EngineFactory,
  bobs27V2EngineFactory,
} from "@modules/game/bobs27.engine.module";
import { cricketV2EngineFactory } from "@modules/game/cricket.engine.module";
import {
  doublesTrainingEngineFactory,
  doublesTrainingV2EngineFactory,
  doublesTrainingV3EngineFactory,
} from "@modules/game/doubles-training.engine.module";
import {
  fiveOhOneEngineFactory,
  fiveOhOneV3EngineFactory,
} from "@modules/game/five-oh-one.engine.module";
import { oneTwentyOneEngineFactory } from "@modules/game/one-twenty-one.engine.module";
import { prisonerEngineFactory } from "@modules/game/prisoner.engine.module";
import {
  scoreTrainingEngineFactory,
  scoreTrainingV2EngineFactory,
} from "@modules/game/score-training.engine.module";
import {
  shanghaiEngineFactory,
  shanghaiV3EngineFactory,
} from "@modules/game/shanghai.engine.module";
import {
  singlesTrainingEngineFactory,
  singlesTrainingV5EngineFactory,
} from "@modules/game/singles-training.engine.module";
import { tacticsV2EngineFactory } from "@modules/game/tactics.engine.module";
import { tuodEngineFactory } from "@modules/game/tuod.engine.module";
import type { GameEngineFactory } from "@modules/interfaces";
import type { DartObservation, DartZoneKey, EngineFacts } from "@modules/types";
import type { RulesetVersionKey, SeatFact } from "@lib/types";
import type {
  ReplayHeaderSchemaData,
  ReplayTurnSchemaData,
} from "@routes/types";
import { replayTurns } from "./replay-turns";

/**
 * Scripted games for the replay fold and presenter tests: each one is
 * driven through its real engine, then converted into the header and turns
 * the replay route would serve for it, so a test can fold the replay and
 * compare it against the engine that produced it.
 */

export const PLAYER_ONE = {
  participantId: "01900000-0000-7000-8000-000000000001",
  displayName: "Levi",
  participantTypeKey: "PLAYER",
} as const;

export const PLAYER_TWO = {
  participantId: "01900000-0000-7000-8000-000000000002",
  displayName: "Sam",
  participantTypeKey: "GUEST",
} as const;

type Participant = typeof PLAYER_ONE | typeof PLAYER_TWO;

function seatFor(participant: Participant, sideKey: string): SeatFact {
  return {
    participantRef: participant.participantId,
    displayName: participant.displayName,
    sideKey,
    participantTypeKey: participant.participantTypeKey,
  };
}

export const SOLO_SEATS = [seatFor(PLAYER_ONE, "A")];
const DUO_SEATS = [seatFor(PLAYER_ONE, "A"), seatFor(PLAYER_TWO, "B")];

/** Beyond the double ring: `classify` reads it as a MISS. */
const OFF_BOARD = { x: 0, y: -200 };

/**
 * One board dart landing at its zone's centroid, so a coordinate-classifying
 * engine (501) resolves it to the zone named; a MISS lands off the board and
 * carries no target number.
 */
function dart(target: number | null, zone: DartZoneKey): DartObservation {
  const location = zone === "MISS" ? OFF_BOARD : zoneCentroid(target, zone)!;
  return {
    hitTargetNumber: zone === "MISS" ? null : target,
    hitZoneKey: zone,
    locationX: location.x,
    locationY: location.y,
  };
}

const MISS = dart(null, "MISS");

/** The session header every scripted game and skip-reason case starts from. */
export function replayHeader(
  overrides: Partial<ReplayHeaderSchemaData> = {},
): ReplayHeaderSchemaData {
  return {
    sessionId: "01900000-0000-7000-8000-00000000a001",
    gameTypeKey: "501",
    rulesetVersionKey: "501_V1",
    inputModeKey: "VISUAL_BOARD",
    statusKey: "COMPLETED",
    contextKey: "STANDALONE",
    activityId: "01900000-0000-7000-8000-00000000b001",
    routineStepSequenceNumber: null,
    configuration: null,
    exerciseTypeKey: "GAME",
    exerciseRulesetVersionKey: null,
    routineKey: null,
    stepKey: null,
    startedAt: "2026-09-20T10:00:00.000Z",
    completedAt: "2026-09-20T10:20:00.000Z",
    durationSeconds: 1200,
    turnCount: 0,
    dartCount: 0,
    participants: [],
    stages: [],
    ...overrides,
  };
}

function stageId(index: number): string {
  return `01900000-0000-7000-9000-${String(index + 1).padStart(12, "0")}`;
}

/**
 * The header and turns the replay route would serve for `facts`: stage
 * client keys become stage ids, darts carry their `dartNumber`, and the
 * participants are listed in first-turn order.
 */
function replayOf(
  rulesetVersionKey: RulesetVersionKey,
  config: { seats: readonly SeatFact[] },
  facts: EngineFacts,
): { header: ReplayHeaderSchemaData; turns: ReplayTurnSchemaData[] } {
  const stageIds = new Map(
    facts.stages.map((stage, index) => [stage.clientKey, stageId(index)]),
  );
  const turns = replayTurns(facts.turns, (turn) =>
    stageIds.get(turn.stageClientKey)!,
  );
  const firstTurnOrder = [...new Set(turns.map((turn) => turn.participantId))];
  const { seats, ...snapshot } = config;
  return {
    header: replayHeader({
      gameTypeKey: GAME_TYPE_BY_RULESET[rulesetVersionKey],
      rulesetVersionKey,
      configuration: {
        ...toWireConfig(rulesetVersionKey, snapshot as never),
        seats,
      },
      turnCount: turns.length,
      dartCount: turns.reduce((sum, turn) => sum + turn.darts.length, 0),
      participants: firstTurnOrder.map((participantId) => {
        const seat = seats.find((s) => s.participantRef === participantId)!;
        return {
          participantId,
          displayName: seat.displayName,
          participantTypeKey: seat.participantTypeKey,
        };
      }),
      stages: facts.stages.map((stage) => ({
        stageId: stageIds.get(stage.clientKey)!,
        parentStageId: stage.parentClientKey
          ? stageIds.get(stage.parentClientKey)!
          : null,
        stageTypeKey: stage.stageTypeKey,
        sequence: stage.sequence,
      })),
    }),
    turns,
  };
}

export type ScriptedGame = {
  rulesetVersionKey: RulesetVersionKey;
  config: { seats: readonly SeatFact[] };
  facts: EngineFacts;
  /** The live engine's own `state()` after each visit, index-aligned with `turns`. */
  liveStates: unknown[];
  finalState: unknown;
  header: ReplayHeaderSchemaData;
  turns: ReplayTurnSchemaData[];
};

/**
 * Plays `visits` through a fresh engine, one visit per turn, and returns
 * the game alongside the replay the route would serve for it.
 */
function scripted<TConfig extends { seats: readonly SeatFact[] }, TInput>(
  factory: GameEngineFactory<TConfig, TInput, unknown>,
  config: TConfig,
  visits: readonly (readonly TInput[])[],
): ScriptedGame {
  const engine = factory.create(config);
  const liveStates = visits.map((visit) => {
    for (const input of visit) engine.record(input);
    return engine.state();
  });
  const facts = engine.facts();
  return {
    rulesetVersionKey: factory.rulesetVersionKey,
    config,
    facts,
    liveStates,
    finalState: engine.state(),
    ...replayOf(factory.rulesetVersionKey, config, facts),
  };
}

const LOW_TO_HIGH = [...Array.from({ length: 20 }, (_, i) => i + 1), 25];

/**
 * A two-leg 1v1 101 match on the board: leg 1 has a one-dart bust by the
 * eventual winner, leg 2 (started by the other seat) opens with a two-dart
 * bust, and the first seat checks out both legs.
 */
export function playFiveOhOne(): ScriptedGame {
  return scripted(
    fiveOhOneEngineFactory,
    {
      startingScore: 101,
      legsToWin: 2,
      checkIn: "STRAIGHT_IN",
      checkOut: "DOUBLE_OUT",
      maxDartsPerTurn: 3,
      maxVisitScore: 180,
      seats: DUO_SEATS,
    },
    [
      [dart(20, "TREBLE"), dart(1, "OUTER_SINGLE"), dart(20, "OUTER_SINGLE")],
      [
        dart(1, "OUTER_SINGLE"),
        dart(1, "OUTER_SINGLE"),
        dart(1, "INNER_SINGLE"),
      ],
      [dart(20, "OUTER_SINGLE")],
      [
        dart(1, "OUTER_SINGLE"),
        dart(1, "OUTER_SINGLE"),
        dart(1, "OUTER_SINGLE"),
      ],
      [dart(10, "DOUBLE")],
      [dart(20, "TREBLE"), dart(20, "TREBLE")],
      [dart(20, "TREBLE"), dart(1, "OUTER_SINGLE"), dart(20, "DOUBLE")],
    ],
  );
}

/**
 * A double-in, double-out `501_V3` leg from 60, unfinished: a visit without a
 * double, a bust that voids its own opening, the opening visit, then a bust
 * against the open leg.
 */
export function playFiveOhOneDoubleIn(): ScriptedGame {
  return scripted(
    fiveOhOneV3EngineFactory,
    {
      startingScore: 60,
      checkIn: "DOUBLE_IN",
      checkOut: "DOUBLE_OUT",
      maxDartsPerTurn: 3,
      maxVisitScore: 180,
      durationType: "MATCH",
      durationValue: null,
      legs: { mode: "FIRST_TO", count: 1 },
      sets: null,
      winByTwo: null,
      seats: SOLO_SEATS,
    },
    [
      [dart(20, "TREBLE"), dart(20, "OUTER_SINGLE"), dart(1, "OUTER_SINGLE")],
      [dart(20, "DOUBLE"), dart(20, "TREBLE")],
      [dart(5, "OUTER_SINGLE"), dart(10, "DOUBLE"), dart(8, "OUTER_SINGLE")],
      [dart(20, "TREBLE")],
    ],
  );
}

/** A 121 ladder by visit total: one attempt checked out on its third visit, then one visit into the next. */
export function playOneTwentyOne(): ScriptedGame {
  return scripted(oneTwentyOneEngineFactory, { seats: SOLO_SEATS }, [
    [{ scoreAttempted: 60 }],
    [{ scoreAttempted: 21 }],
    [{ scoreAttempted: 40, finishedOnDouble: true, dartsUsed: 1 }],
    [{ scoreAttempted: 100 }],
  ]);
}

/** A three-attempt Ten Up One Down: a checkout, a miss, a checkout. */
export function playTuod(): ScriptedGame {
  return scripted(
    tuodEngineFactory,
    {
      startingTarget: 41,
      finishBonus: 10,
      missPenalty: 1,
      durationType: "ROUNDS",
      durationValue: 3,
      maxDartsPerTurn: 3,
      seats: SOLO_SEATS,
    },
    [
      [
        {
          checkedOut: true,
          finishedOnDouble: true,
          dartsUsed: 2,
          dartsAtDouble: 1,
        },
      ],
      [{ checkedOut: false }],
      [
        {
          checkedOut: true,
          finishedOnDouble: true,
          dartsUsed: 3,
          dartsAtDouble: 1,
        },
      ],
    ],
  );
}

/** A three-round 1v1 Score Training by visit total. */
export function playScoreTraining(): ScriptedGame {
  return scripted(
    scoreTrainingEngineFactory,
    {
      durationType: "ROUNDS",
      durationValue: 3,
      maxDartsPerTurn: 3,
      maxVisitScore: 180,
      seats: DUO_SEATS,
    },
    [[60], [45], [100], [26], [81], [140]],
  );
}

/** A two-round Multiple Count-Up: board totals 60 and 25 are worth 120 and 30 points. */
export function playMultipleCountUp(): ScriptedGame {
  return scripted(
    scoreTrainingV2EngineFactory,
    {
      variant: "MULTIPLE_COUNT_UP",
      targetScore: null,
      durationType: "ROUNDS",
      durationValue: 2,
      maxDartsPerTurn: 3,
      maxVisitScore: 180,
      seats: SOLO_SEATS,
    },
    [
      [
        dart(20, "OUTER_SINGLE"),
        dart(20, "OUTER_SINGLE"),
        dart(20, "OUTER_SINGLE"),
      ],
      [dart(20, "OUTER_SINGLE"), dart(5, "OUTER_SINGLE"), MISS],
    ],
  );
}

/** Three Singles visits: two hits on 1, one hit on 2 among misses, a blank on 3. */
export function playSingles(): ScriptedGame {
  return scripted(
    singlesTrainingEngineFactory,
    {
      orderMode: "LOW_TO_HIGH",
      targetOrder: LOW_TO_HIGH,
      difficulty: "EASY",
      pointsSingle: 1,
      pointsDouble: 2,
      pointsTreble: 3,
      seats: SOLO_SEATS,
    },
    [
      [dart(1, "OUTER_SINGLE"), dart(1, "TREBLE"), MISS],
      [MISS, dart(2, "DOUBLE"), dart(5, "OUTER_SINGLE")],
      [MISS, MISS, MISS],
    ],
  );
}

/** Timed Hard Singles: a hit visit on 1, a blank on 2 that ends run 1, then a hit visit on 1 of run 2. */
export function playTimedSingles(): ScriptedGame {
  return scripted(
    singlesTrainingV5EngineFactory,
    {
      orderMode: "LOW_TO_HIGH",
      targetSet: "NUMBERS_AND_BULL",
      targetOrder: LOW_TO_HIGH,
      difficulty: "HARD",
      scoringMode: "STANDARD",
      pointsSingle: 1,
      pointsDouble: 2,
      pointsTreble: 3,
      durationType: "MINUTES",
      durationValue: 10,
      seats: SOLO_SEATS,
    },
    [
      [dart(1, "TREBLE"), dart(1, "TREBLE"), MISS],
      [MISS, MISS, MISS],
      [dart(1, "OUTER_SINGLE"), MISS, MISS],
    ],
  );
}

/** Three Doubles visits: D1 on the second dart, three misses at D2, D3 first dart. */
export function playDoubles(): ScriptedGame {
  return scripted(
    doublesTrainingEngineFactory,
    {
      mode: "EASY",
      orderMode: "LOW_TO_HIGH",
      targetOrder: LOW_TO_HIGH,
      seats: SOLO_SEATS,
    },
    [[MISS, dart(1, "DOUBLE")], [MISS, MISS, MISS], [dart(3, "DOUBLE")]],
  );
}

/**
 * An abandoned Doubles session: D1 on the second dart, then an unfinished
 * visit of two misses at D2 that never recorded an outcome of its own.
 */
export function playDoublesUnfinished(): ScriptedGame {
  return scripted(
    doublesTrainingEngineFactory,
    {
      mode: "EASY",
      orderMode: "LOW_TO_HIGH",
      targetOrder: LOW_TO_HIGH,
      seats: SOLO_SEATS,
    },
    [
      [MISS, dart(1, "DOUBLE")],
      [MISS, MISS],
    ],
  );
}

/** A timed Easy session: D1 hit, D2 blank. */
export function playDoublesTimed(): ScriptedGame {
  return scripted(
    doublesTrainingV3EngineFactory,
    {
      mode: "EASY",
      orderMode: "LOW_TO_HIGH",
      targetOrder: LOW_TO_HIGH,
      durationType: "MINUTES",
      durationValue: 10,
      seats: SOLO_SEATS,
    },
    [[dart(1, "DOUBLE")], [MISS, MISS, MISS]],
  );
}

/** A Challenge run: D1 hit, a blank at D2 that steps back, a blank at D1 that ends it. */
export function playDoublesChallenge(): ScriptedGame {
  return scripted(
    doublesTrainingV2EngineFactory,
    {
      mode: "CHALLENGE",
      orderMode: "LOW_TO_HIGH",
      targetOrder: LOW_TO_HIGH,
      seats: SOLO_SEATS,
    },
    [[dart(1, "DOUBLE")], [MISS, MISS, MISS], [MISS, MISS, MISS]],
  );
}

/** Three Bob's 27 visits: one hit at D1, none at D2, two at D3. */
export function playBobs27(): ScriptedGame {
  return scripted(
    bobs27EngineFactory,
    {
      startScore: 27,
      bullHitValue: 50,
      missPenaltyMultiplier: 1,
      seats: SOLO_SEATS,
    },
    [
      [dart(1, "DOUBLE"), MISS, MISS],
      [MISS, MISS, MISS],
      [dart(3, "DOUBLE"), dart(3, "DOUBLE"), MISS],
    ],
  );
}

/** Two Easy visits from a start score of 2: a blank each, taking the score to -4. */
export function playBobs27Easy(): ScriptedGame {
  return scripted(
    bobs27V2EngineFactory,
    {
      mode: "EASY",
      startScore: 2,
      bullHitValue: 50,
      missPenaltyMultiplier: 1,
      seats: SOLO_SEATS,
    },
    [
      [MISS, MISS, MISS],
      [MISS, MISS, MISS],
    ],
  );
}

/**
 * A 1v1 Tactics V2 game: the first seat misses a visit, the second scores 20
 * points on 20, the first closes all nine objectives and trails on 19 points,
 * then both seats miss a visit and the first catches up on the winning dart.
 */
export function playTacticsDuel(): ScriptedGame {
  const blanks = [MISS, MISS, MISS];
  return scripted(tacticsV2EngineFactory, { seats: DUO_SEATS }, [
    blanks,
    [dart(20, "TREBLE"), dart(20, "OUTER_SINGLE"), MISS],
    [dart(20, "TREBLE"), dart(19, "TREBLE"), dart(18, "TREBLE")],
    blanks,
    [dart(17, "TREBLE"), dart(16, "TREBLE"), dart(15, "TREBLE")],
    blanks,
    [dart(25, "INNER_BULL"), dart(25, "OUTER_BULL"), dart(1, "TREBLE")],
    blanks,
    [dart(2, "TREBLE"), dart(3, "TREBLE"), dart(1, "DOUBLE")],
    blanks,
    [dart(2, "DOUBLE"), dart(3, "DOUBLE"), dart(19, "OUTER_SINGLE")],
    blanks,
    [dart(19, "OUTER_SINGLE")],
  ]);
}

/**
 * A 1v1 Cricket V2 game: the first seat misses a visit, the second scores 20
 * points on 20, the first closes all seven objectives and trails on 19
 * points, then both seats miss a visit and the first catches up on the
 * winning dart.
 */
export function playCricketDuel(): ScriptedGame {
  const blanks = [MISS, MISS, MISS];
  return scripted(cricketV2EngineFactory, { seats: DUO_SEATS }, [
    blanks,
    [dart(20, "TREBLE"), dart(20, "OUTER_SINGLE"), MISS],
    [dart(20, "TREBLE"), dart(19, "TREBLE"), dart(18, "TREBLE")],
    blanks,
    [dart(17, "TREBLE"), dart(16, "TREBLE"), dart(15, "TREBLE")],
    blanks,
    [dart(25, "INNER_BULL"), dart(25, "OUTER_BULL"), dart(19, "OUTER_SINGLE")],
    blanks,
    [dart(19, "OUTER_SINGLE")],
  ]);
}

/** Three Shanghai rounds: a single and a double on 1, a treble on 2, a blank on 3. */
export function playShanghai(): ScriptedGame {
  return scripted(shanghaiEngineFactory, { seats: SOLO_SEATS }, [
    [dart(1, "OUTER_SINGLE"), dart(1, "DOUBLE"), MISS],
    [dart(2, "TREBLE"), dart(7, "OUTER_SINGLE"), MISS],
    [MISS, MISS, MISS],
  ]);
}

/** Three Shanghai V3 rounds over 11-20: a single and a double on 11, a treble on 12, a blank on 13. */
export function playShanghaiRange(): ScriptedGame {
  return scripted(
    shanghaiV3EngineFactory,
    {
      seats: SOLO_SEATS,
      difficulty: "NORMAL",
      rangeStart: 11,
      rangeEnd: 20,
      instantWin: true,
    },
    [
      [dart(11, "OUTER_SINGLE"), dart(11, "DOUBLE"), MISS],
      [dart(12, "TREBLE"), dart(7, "OUTER_SINGLE"), MISS],
      [MISS, MISS, MISS],
    ],
  );
}

/** Three Around the Clock visits: 1 and 2 hit, then 3 on the last dart, then only a wrong number. */
export function playAroundTheClock(): ScriptedGame {
  return scripted(aroundTheClockEngineFactory, { seats: SOLO_SEATS }, [
    [dart(1, "OUTER_SINGLE"), dart(2, "INNER_SINGLE"), MISS],
    [MISS, MISS, dart(3, "OUTER_SINGLE")],
    [dart(5, "OUTER_SINGLE"), MISS, MISS],
  ]);
}

/** Nine Lives: a hit on 1 keeps its life, then three blank visits put the seat out. */
export function playNineLives(): ScriptedGame {
  return scripted(
    aroundTheClockV3EngineFactory,
    {
      seats: SOLO_SEATS,
      pathDirection: "LOW_TO_HIGH",
      oddsFirst: false,
      segmentRule: "ANY",
      difficulty: "EASY",
      durationType: "UNTIMED",
      durationValue: null,
      lives: 3,
    },
    [
      [dart(1, "OUTER_SINGLE"), MISS, MISS],
      [MISS, MISS, MISS],
      [MISS, MISS, MISS],
      [MISS, MISS, MISS],
    ],
  );
}

/** Two Baseball innings: a treble and a single on 1, then a single on 2 between misses. */
function playBaseball(): ScriptedGame {
  return scripted(baseballEngineFactory, { seats: SOLO_SEATS }, [
    [dart(1, "TREBLE"), dart(1, "OUTER_SINGLE"), MISS],
    [MISS, dart(2, "OUTER_SINGLE"), dart(20, "TREBLE")],
  ]);
}

/** A timed Baseball session: one game of a single an inning, then a treble in the next game's first inning. */
export function playBaseballTimed(): ScriptedGame {
  return scripted(
    baseballV2EngineFactory,
    { seats: SOLO_SEATS, durationType: "MINUTES", durationValue: 10 },
    [
      ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((inning) => [
        dart(inning, "OUTER_SINGLE"),
        MISS,
        MISS,
      ]),
      [dart(1, "TREBLE"), MISS, MISS],
    ],
  );
}

/** A 1v1 Baseball game: two innings each, the first seat ahead 5 runs to 4. */
export function playBaseballDuel(): ScriptedGame {
  return scripted(baseballEngineFactory, { seats: DUO_SEATS }, [
    [dart(1, "TREBLE"), dart(1, "OUTER_SINGLE"), MISS],
    [dart(1, "OUTER_SINGLE"), MISS, MISS],
    [MISS, dart(2, "OUTER_SINGLE"), dart(20, "TREBLE")],
    [dart(2, "TREBLE"), MISS, MISS],
  ]);
}

/**
 * A 1v1 Nine Lives game: the first seat hits 1 and keeps its life, then both
 * seats alternate blank visits until the second seat runs out and the first
 * wins without throwing again.
 */
export function playNineLivesDuel(): ScriptedGame {
  const blanks = [MISS, MISS, MISS];
  return scripted(
    aroundTheClockV3EngineFactory,
    {
      seats: DUO_SEATS,
      pathDirection: "LOW_TO_HIGH",
      oddsFirst: false,
      segmentRule: "ANY",
      difficulty: "EASY",
      durationType: "UNTIMED",
      durationValue: null,
      lives: 3,
    },
    [
      [dart(1, "OUTER_SINGLE"), MISS, MISS],
      blanks,
      blanks,
      blanks,
      blanks,
      blanks,
    ],
  );
}

/**
 * Every scripted game, named for `it.each` tables: shared by
 * `replay-fold.test.ts` and `replay.module.test.ts` so the two suites that
 * exercise the same replay rebuild never carry their own diverging copies.
 */
export const SCRIPTED_GAMES: [string, () => ScriptedGame][] = [
  ["501", playFiveOhOne],
  ["121", playOneTwentyOne],
  ["TUOD", playTuod],
  ["Score Training", playScoreTraining],
  ["Multiple Count-Up", playMultipleCountUp],
  ["Singles", playSingles],
  ["Singles, timed", playTimedSingles],
  ["Doubles", playDoubles],
  ["Bob's 27", playBobs27],
  ["Shanghai", playShanghai],
  ["Around the Clock", playAroundTheClock],
  ["Baseball", playBaseball],
  ["Baseball 1v1", playBaseballDuel],
  ["Baseball timed", playBaseballTimed],
  ["Nine Lives 1v1", playNineLivesDuel],
  ["Tactics 1v1", playTacticsDuel],
  ["Cricket 1v1", playCricketDuel],
];

/**
 * A Prisoner duel's first visits: A prisons on 1 then captures it with an
 * advancing outer 1; B bounces one out and bulls one; A lodges on 5, which B
 * captures off target; A's two misses sit out, so B throws twice in a row.
 */
export function playPrisoner(): ScriptedGame {
  return scripted(prisonerEngineFactory, { seats: DUO_SEATS, darts: 3 }, [
    [dart(1, "INNER_SINGLE"), dart(1, "OUTER_SINGLE"), dart(2, "OUTER_SINGLE")],
    [dart(1, "OUTER_SINGLE"), MISS, dart(25, "OUTER_BULL")],
    [dart(3, "OUTER_SINGLE"), dart(4, "OUTER_SINGLE"), dart(5, "INNER_SINGLE")],
    [dart(5, "OUTER_SINGLE")],
    [MISS, MISS],
    [dart(2, "DOUBLE"), dart(2, "TREBLE"), dart(7, "INNER_SINGLE")],
    [dart(2, "OUTER_SINGLE"), dart(3, "OUTER_SINGLE"), dart(4, "OUTER_SINGLE")],
  ]);
}
