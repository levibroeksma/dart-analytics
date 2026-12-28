import type {
  AroundTheClockEngineConfig,
  AroundTheClockV5Snapshot,
  RulesetVersionKey,
  SeatFact,
} from "@lib/types";
import type {
  AroundTheClockRules,
  AroundTheClockSeatState,
  AroundTheClockState,
  ClockTarget,
} from "./types";
import {
  clockPath,
  doublesPath,
  numbersPath,
  targetAt,
  treblesPath,
} from "./board-progression.module";

const HITS_REQUIRED = { EASY: 0, INTERMEDIATE: 1, HARD: 2, PRO: 3 } as const;

export const V1_RULES: AroundTheClockRules = {
  path: numbersPath(),
  segmentRule: "ANY",
  hitsRequired: 0,
  timed: false,
};

const SEGMENT_PATHS = {
  ANY: numbersPath,
  OUTER_SINGLE: numbersPath,
  DOUBLES: doublesPath,
  TREBLES: treblesPath,
} as const;

const HIT_RULE = {
  ANY: "ANY",
  OUTER_SINGLE: "OUTER_SINGLE",
  DOUBLES: "BED",
  TREBLES: "BED",
} as const;

/** Chase the Dragon's path: T10 to T20, the outer bull, the inner bull. */
const DRAGON_PATH: readonly ClockTarget[] = [
  ...treblesPath(Array.from({ length: 11 }, (_, i) => i + 10)),
  { kind: "OUTER_BULL" },
  { kind: "BULL" },
];

const VARIANT_BASE = { hitsRequired: 0, timed: false } as const;

/** The fixed rules of a V5 variant other than the clock itself. */
function variantRules(
  config: AroundTheClockV5Snapshot,
): AroundTheClockRules | null {
  if (config.bedRule !== null)
    return {
      ...VARIANT_BASE,
      path: numbersPath(),
      segmentRule: "ANY",
      bedRule: config.bedRule,
    };
  if (config.course !== null)
    return {
      ...VARIANT_BASE,
      path: numbersPath(config.course.map((segment) => segment.number)),
      segmentRule: "ANY",
      race: true,
      hitsPerTarget: config.course.map((segment) => segment.hits),
    };
  return config.variant === "CHASE_THE_DRAGON"
    ? { ...VARIANT_BASE, path: DRAGON_PATH, segmentRule: "EXACT", race: true }
    : null;
}

/** The settings V5 adds to the clock itself, present only when on. */
function clockV5Extras(
  config: AroundTheClockV5Snapshot,
  seatCount: number,
): Partial<AroundTheClockRules> {
  return {
    ...(config.onFail === "GAME_OVER"
      ? { gameOver: true as const, race: true as const }
      : {}),
    ...(config.durationType === "MINUTES" && seatCount > 1
      ? { sharedClock: true as const }
      : {}),
  };
}

/**
 * Resolves a snapshot to its rules. Presence check: a snapshot without
 * `pathDirection` is V1 (mirrors Singles' `scoringModeOf`), so V1 folds
 * exactly as before, and one with `variant` is V5.
 */
export function rulesOf(
  config: AroundTheClockEngineConfig,
): AroundTheClockRules {
  if (!("pathDirection" in config)) return V1_RULES;
  const variant = "variant" in config ? variantRules(config) : null;
  if (variant !== null) return variant;
  const rules: AroundTheClockRules = {
    path: SEGMENT_PATHS[config.segmentRule](
      clockPath(config.pathDirection, config.oddsFirst),
    ),
    segmentRule: HIT_RULE[config.segmentRule],
    hitsRequired: HITS_REQUIRED[config.difficulty],
    timed: config.durationType === "MINUTES",
    ...("variant" in config ? clockV5Extras(config, config.seats.length) : {}),
  };
  return "lives" in config && config.lives !== null
    ? { ...rules, lives: config.lives }
    : rules;
}

/** The target at `targetIndex` of an already-resolved rule set's path. */
function targetOnPath(
  rules: AroundTheClockRules,
  targetIndex: number,
): ClockTarget {
  return targetAt(rules.path, targetIndex);
}

/**
 * The seat's active target: `targetIndex` of the path `rulesOf(config)`
 * resolves. The reducer already carries its own resolved `rules`
 * rather than the raw `config` (resolved once per fold, not per dart), so it
 * reads the target through the same `targetOnPath` this delegates to, one
 * source of truth for the path-index lookup.
 */
export function activeTargetOf(
  state: AroundTheClockSeatState,
  config: AroundTheClockEngineConfig,
): ClockTarget {
  return targetOnPath(rulesOf(config), state.targetIndex);
}

/** Whether the match ends at the first seat to finish or go out. */
export function endsAtFirstFinish(rules: AroundTheClockRules): boolean {
  return rules.lives !== undefined || rules.race === true;
}

/** Targets cleared so far: whole laps plus the position on the path. */
export function targetsCleared(
  rules: AroundTheClockRules,
  seat: Pick<AroundTheClockSeatState, "laps" | "targetIndex">,
): number {
  return seat.laps * rules.path.length + seat.targetIndex;
}

/** The ruleset key a snapshot's shape names: a `variant` field is V5, else a `lives` field V3, else a `pathDirection` field V2. */
export function rulesetKeyOf(
  config: AroundTheClockEngineConfig,
): RulesetVersionKey {
  if ("variant" in config) return "AROUND_THE_CLOCK_V5";
  if ("lives" in config) return "AROUND_THE_CLOCK_V3";
  return "pathDirection" in config
    ? "AROUND_THE_CLOCK_V2"
    : "AROUND_THE_CLOCK_V1";
}

function initialSeatState(
  seat: SeatFact,
  lives?: number,
): AroundTheClockSeatState {
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    targetIndex: 0,
    dartsThisVisit: 0,
    hitsThisVisit: 0,
    laps: 0,
    ...(lives === undefined ? {} : { lives, visitHit: false }),
    status: "IN_PROGRESS",
  };
}

/** Around the Clock starting state: every configured seat aimed at its path's first target, no darts thrown. */
export function initialAroundTheClockState(
  config: AroundTheClockEngineConfig,
): AroundTheClockState {
  return {
    activeParticipantRef: config.seats[0].participantRef,
    status: "IN_PROGRESS",
    winningSideKey: null,
    timerExpired: false,
    seats: config.seats.map((seat) =>
      initialSeatState(seat, rulesOf(config).lives),
    ),
  };
}
