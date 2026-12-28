import { aceTargetFor } from "@modules/game/ace.engine.module";
import { activeTargetOf as activeTargetOfBaseball } from "@modules/game/baseball.engine.module";
import { BULL_TARGET_NUMBER } from "@modules/game/board-progression.module";
import {
  activeTargetOf as activeTargetOfAroundTheClock,
  rulesOf,
} from "@modules/game/around-the-clock-rules.module";
import { activeTargetOf as activeTargetOfShanghai } from "@modules/game/shanghai.engine.module";
import {
  activeTargetOf as activeTargetOfSingles,
  applySinglesTrainingDart,
} from "@modules/game/singles-training.engine.module";
import { formatTargetKey, isAimHit } from "@lib/stats/target-key";
import type {
  AroundTheClockEngineConfig,
  IntentZoneKey,
  TargetKey,
} from "@lib/types";
import type {
  AroundTheClockRules,
  AroundTheClockSeatState,
  BaseballSeatState,
  BoardTarget,
  ClockTarget,
  ShanghaiSeatState,
  SinglesTrainingSeatState,
} from "@modules/types";
import { snapshotOf } from "./x01-checkout-sessions.module";
import type {
  AceDartCount,
  DecodedSnapshot,
  AimedDart,
  SessionSteps,
} from "./types";
import { oneSeatConfig } from "./session-steps.module";

/** The games `aimedDarts` recovers an aim for (phase-4 decision 1, D563). */
type DerivedGame =
  "SINGLES_TRAINING" | "SHANGHAI" | "AROUND_THE_CLOCK" | "ACE" | "BASEBALL";

/** The ruleset-key prefix of each game with a derived intent. */
const DERIVED_GAME_PREFIXES: readonly (readonly [string, DerivedGame])[] = [
  ["SINGLES_", "SINGLES_TRAINING"],
  ["SHANGHAI_", "SHANGHAI"],
  ["ACE_", "ACE"],
  ["BASEBALL_", "BASEBALL"],
  ["AROUND_THE_CLOCK_", "AROUND_THE_CLOCK"],
];

/** Which derived-intent game a session's own ruleset belongs to, or `null` for any other (Bob's 27 included). */
function derivedGameOf(rulesetVersionKey: string): DerivedGame | null {
  const entry = DERIVED_GAME_PREFIXES.find(([prefix]) =>
    rulesetVersionKey.startsWith(prefix),
  );
  return entry?.[1] ?? null;
}

const ACE_DARTS_PER_VISIT = 3;

/** The target Ace drew for the round of the owner's next dart: three darts a visit, one visit a round. */
function aceRoundTarget(
  before: AceDartCount,
  config: DecodedSnapshot,
): BoardTarget {
  const round = Math.floor(before.darts / ACE_DARTS_PER_VISIT);
  const target = aceTargetFor(config.drawSeed as number, round);
  return target === BULL_TARGET_NUMBER
    ? { kind: "BULL" }
    : { kind: "NUMBER", number: target };
}

/** Each derived-intent game's own active target before a dart. */
const ACTIVE_TARGETS: Record<
  DerivedGame,
  (before: unknown, config: DecodedSnapshot) => ClockTarget
> = {
  SINGLES_TRAINING: (before, config) =>
    activeTargetOfSingles(
      before as SinglesTrainingSeatState,
      config as Parameters<typeof applySinglesTrainingDart>[0],
    ),
  SHANGHAI: (before) => activeTargetOfShanghai(before as ShanghaiSeatState),
  ACE: (before, config) => aceRoundTarget(before as AceDartCount, config),
  BASEBALL: (before) => activeTargetOfBaseball(before as BaseballSeatState),
  AROUND_THE_CLOCK: (before, config) =>
    activeTargetOfAroundTheClock(
      before as AroundTheClockSeatState,
      config as AroundTheClockEngineConfig,
    ),
};

/** Around the Clock's own segment rule, or null for any other game. */
function clockSegmentRule(
  game: DerivedGame,
  config: DecodedSnapshot,
): AroundTheClockRules["segmentRule"] | null {
  return game === "AROUND_THE_CLOCK"
    ? rulesOf(config as AroundTheClockEngineConfig).segmentRule
    : null;
}

/**
 * Maps an engine's own target to an aim key (phase-4 decision 1): BULL is
 * `BULL:25`, or `INNER_BULL:25` where Around the Clock takes only the exact
 * ring; the outer bull alone is `OUTER_BULL:25`; a TREBLE target is
 * `TREBLE:n`; an Around the Clock DOUBLE target is `DOUBLE:n`; a NUMBER target
 * is `OUTER_SINGLE:n` under Around the Clock's `segmentRule: "OUTER_SINGLE"`,
 * otherwise `NUMBER:n`.
 */
export function aimPairFor(
  game: DerivedGame,
  target: ClockTarget,
  config: DecodedSnapshot,
): { number: number; zone: IntentZoneKey } {
  const segmentRule = clockSegmentRule(game, config);
  if (target.kind === "BULL") {
    return {
      number: BULL_TARGET_NUMBER,
      zone: segmentRule === "EXACT" ? "INNER_BULL" : "BULL",
    };
  }
  if (target.kind === "OUTER_BULL") {
    return { number: BULL_TARGET_NUMBER, zone: "OUTER_BULL" };
  }
  if (target.kind === "DOUBLE" && segmentRule !== null) {
    return { number: target.number, zone: "DOUBLE" };
  }
  if (target.kind === "TREBLE") {
    return { number: target.number, zone: "TREBLE" };
  }
  return {
    number: target.number,
    zone: segmentRule === "OUTER_SINGLE" ? "OUTER_SINGLE" : "NUMBER",
  };
}

/**
 * The aim key for one Around the Clock seat step's `before` state, shared
 * with `aimedDarts` so `atc-darts-per-target.module.ts` never rebuilds the mapping on its own.
 */
export function aroundTheClockAimKey(
  before: AroundTheClockSeatState,
  config: AroundTheClockEngineConfig,
): TargetKey {
  const target = activeTargetOfAroundTheClock(before, config);
  const aimPair = aimPairFor(
    "AROUND_THE_CLOCK",
    target,
    config as DecodedSnapshot,
  );
  return formatTargetKey(aimPair.number, aimPair.zone);
}

/**
 * A `v_stats_dart_facts` dart always carries a coordinate pair — the view
 * filters out any row missing one — so a session that survived
 * `sessionSteps`'s row-count skip rule can never hand `aimedDarts` a null
 * one.
 */
function coordinateOf(value: number | null): number {
  if (value === null) {
    throw new Error(
      "A dart from v_stats_dart_facts always carries a coordinate pair",
    );
  }
  return value;
}

/**
 * Recovers every dart's aim in one Singles Training, Shanghai, Around the
 * Clock, Ace or Baseball session's fold (phase-4 decision 1): the engine's own active target
 * before the dart, mapped to an aim key, and whether the dart hit it
 * (`isAimHit`, phase-4 decision 2). Any other game's session — Bob's 27
 * included — yields nothing; its stored intent is read some other way.
 */
export function aimedDarts(session: SessionSteps<unknown>): AimedDart[] {
  const game = derivedGameOf(session.rulesetVersionKey);
  if (game === null) return [];

  const snapshot = snapshotOf(session.rulesetVersionKey, session.configuration);
  if (snapshot === null) return [];
  const config = oneSeatConfig(snapshot);

  return session.steps.map((step) => {
    const target = ACTIVE_TARGETS[game](step.before, config);
    const aimPair = aimPairFor(game, target, config);
    const observation = step.observation;

    return {
      aim: formatTargetKey(aimPair.number, aimPair.zone),
      hit: isAimHit(aimPair, {
        number: observation.hitTargetNumber,
        zone: observation.hitZoneKey,
      }),
      hitNumber: observation.hitTargetNumber,
      hitZone: observation.hitZoneKey,
      x: coordinateOf(observation.locationX),
      y: coordinateOf(observation.locationY),
    };
  });
}
