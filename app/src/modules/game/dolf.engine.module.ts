import { DOLF_DEFAULTS } from "@lib/game/rulesets/default-settings";
import type { DolfEngineConfig, DolfV2Snapshot } from "@lib/types";
import {
  dartGameEngineClass,
  dartGameEngineFactory,
  registerLaterVersions,
} from "./dart-engine-shell.module";
import { registerEngineFactory } from "./engine.registry";
import { foldEachSeat, seatStateOf } from "./seat-state.module";
import { endedRefusal } from "./turn-log.module";
import { foldVisitPoints, roundsOutcome } from "./visit-points-kernel.module";
import type { DartGameSpec } from "./interfaces";
import type {
  DartFact,
  DolfDartName,
  DolfSeatState,
  DolfState,
  EngineFacts,
  TurnFact,
} from "./types";

/** The first and last hole of each round; hole n is the number n (`dolf.md` §How to play). */
const DOLF_ROUNDS: Record<
  DolfV2Snapshot["holes"],
  { firstHole: number; lastHole: number }
> = {
  FRONT_NINE: { firstHole: 1, lastHole: 9 },
  BACK_NINE: { firstHole: 11, lastHole: 19 },
  ALL: { firstHole: 1, lastHole: 20 },
};

/** What the hole walk reads: the round's holes and whether the bulls have their bonus. */
type DolfRules = {
  firstHole: number;
  lastHole: number;
  bullBonus: boolean;
};

/** A config's rules: V1 plays the defaults. */
export function dolfRulesOf(config: DolfEngineConfig): DolfRules {
  const { holes, bullBonus } = "bullBonus" in config ? config : DOLF_DEFAULTS;
  return { ...DOLF_ROUNDS[holes], bullBonus };
}

/** Counted darts in a visit before any Bullseye Bonus. */
const COUNTED_DARTS = 3;

/** Extra darts an inner bull earns (`dolf.md` §Bullseye Bonus). */
const BULL_BONUS = 2;

/** A visit has no fixed size: the hole walk closes it, never a dart count. */
const OPEN_ENDED_VISIT = Number.MAX_SAFE_INTEGER;

const GAME_ENDED = endedRefusal("game has ended");

type HoleDart = Pick<DartFact, "hitTargetNumber" | "hitZoneKey">;

/** What one dart is on a hole: a named counted dart, an inner bull (counted, 0, +2 darts) or an outer bull (thrown again, not counted). */
type DolfDartKind = DolfDartName | "BONUS" | "RETHROW";

const NAME_SCORES: Record<DolfDartName, number> = {
  EAGLE: -2,
  BIRDIE: -1,
  PAR: 0,
  BOGEY: 1,
};

const HOLE_ZONE_NAMES: Partial<Record<HoleDart["hitZoneKey"], DolfDartName>> = {
  TREBLE: "EAGLE",
  DOUBLE: "BIRDIE",
  SINGLE: "PAR",
  INNER_SINGLE: "PAR",
  OUTER_SINGLE: "PAR",
};

/**
 * One dart on hole `hole` (`dolf.md` §Visit): a treble of the hole's number
 * is an eagle, a double a birdie, either single band a par; with `bullBonus` an
 * inner bull earns the Bullseye Bonus and an outer bull is a re-throw; any
 * other dart, off-board included, is a bogey.
 */
export function dolfDartKind(
  dart: HoleDart,
  hole: number,
  bullBonus: boolean,
): DolfDartKind {
  if (bullBonus && dart.hitZoneKey === "INNER_BULL") return "BONUS";
  if (bullBonus && dart.hitZoneKey === "OUTER_BULL") return "RETHROW";
  if (dart.hitTargetNumber !== hole) return "BOGEY";
  return HOLE_ZONE_NAMES[dart.hitZoneKey] ?? "BOGEY";
}

const emptyNames = (): Record<DolfDartName, number> => ({
  EAGLE: 0,
  BIRDIE: 0,
  PAR: 0,
  BOGEY: 0,
});

/** One hole's darts walked in order: its score, the named darts, bonus darts earned, counted darts left and whether the visit is over. */
type HoleWalk = {
  score: number;
  names: Record<DolfDartName, number>;
  bonusDarts: number;
  dartsLeft: number;
  done: boolean;
};

/**
 * Walks one hole's darts (`dolf.md` §Visit, §Bullseye Bonus, §Outer bull):
 * three counted darts plus, with the bonus, two for every inner bull,
 * stacking, and none used by an outer bull. The visit is over once no counted dart is left.
 */
export function walkDolfHole(
  darts: readonly HoleDart[],
  hole: number,
  bullBonus: boolean,
): HoleWalk {
  const walk: HoleWalk = {
    score: 0,
    names: emptyNames(),
    bonusDarts: 0,
    dartsLeft: COUNTED_DARTS,
    done: false,
  };
  for (const dart of darts) {
    const kind = dolfDartKind(dart, hole, bullBonus);
    if (kind === "RETHROW") continue;
    walk.dartsLeft -= 1;
    if (kind === "BONUS") {
      walk.bonusDarts += BULL_BONUS;
      walk.dartsLeft += BULL_BONUS;
    } else {
      walk.score += NAME_SCORES[kind];
      walk.names[kind] += 1;
    }
  }
  walk.done = walk.dartsLeft === 0;
  return walk;
}

const addNames = (
  into: Record<DolfDartName, number>,
  from: Record<DolfDartName, number>,
) => {
  for (const name of Object.keys(into) as DolfDartName[]) {
    into[name] += from[name];
  }
};

/**
 * One seat's turns through the Visit points kernel: a turn is a hole (the
 * seat's n-th visit is the round's n-th hole), closed by the hole walk, and its points are
 * the hole score. Names and bonus darts count the closed holes; the open
 * hole is read live.
 */
function foldDolfSeat(
  turns: readonly TurnFact[],
  { firstHole, lastHole, bullBonus }: DolfRules,
): Omit<DolfSeatState, "participantRef" | "sideKey"> {
  const walks = turns.map((turn, index) =>
    walkDolfHole(turn.darts, firstHole + index, bullBonus),
  );
  const kernel = foldVisitPoints(turns, {
    dartsPerVisit: OPEN_ENDED_VISIT,
    visitPoints: (darts, visitIndex) =>
      walkDolfHole(darts, firstHole + visitIndex, bullBonus).score,
  });
  const closed = walks.slice(0, kernel.visits);
  const names = emptyNames();
  closed.forEach((walk) => addNames(names, walk.names));
  const open = kernel.visits < walks.length ? walks[kernel.visits] : null;
  return {
    firstHole,
    lastHole,
    total: kernel.points,
    holeScores: closed.map((walk) => walk.score),
    names,
    bonusDarts: closed.reduce((sum, walk) => sum + walk.bonusDarts, 0),
    visits: kernel.visits,
    dartsInVisit: kernel.dartsInVisit,
    hole: Math.min(firstHole + kernel.visits, lastHole),
    holeSoFar: open?.score ?? 0,
    dartsLeft: open?.dartsLeft ?? COUNTED_DARTS,
  };
}

/**
 * Folds the whole fact log into DOLF's state: each seat's own holes,
 * independent of the others. The game ends when every seat has played the
 * last hole; the lowest total wins and level lowest totals are a `TIE`.
 */
export function foldDolfState(
  facts: EngineFacts,
  config: DolfEngineConfig,
): DolfState {
  const rules = dolfRulesOf(config);
  const seats = foldEachSeat<DolfSeatState>(facts, config.seats, (turns) =>
    foldDolfSeat(turns, rules),
  );
  return {
    ...roundsOutcome(
      seats,
      facts,
      config.seats,
      rules.lastHole - rules.firstHole + 1,
      (seat) => -seat.total,
    ),
    seats,
  };
}

/** The number of the hole a seat plays at its zero-based visit `visitIndex`. */
const dolfHoleAt = (config: DolfEngineConfig, visitIndex: number): number =>
  dolfRulesOf(config).firstHole + visitIndex;

const isLive = (state: DolfState): boolean => state.status === "IN_PROGRESS";

/**
 * DOLF's rules for the dart engine shell, one `PER_SEAT` stage per seat
 * (`dolf.md`): a turn is a hole, three counted darts plus any Bullseye
 * Bonus, and the last counted dart of the last seat's last hole ends the game.
 */
const dolfSpec: DartGameSpec<DolfEngineConfig, DolfState> = {
  rulesetVersionKey: "DOLF_V1",
  rulesetVersionKeys: ["DOLF_V2"],
  stageOwnership: "PER_SEAT",
  fold: foldDolfState,
  refusal: (state) => (isLive(state) ? null : GAME_ENDED),
  isVisitOpen: (turn, state, config) =>
    isLive(state) &&
    turn.completedAt === null &&
    !walkDolfHole(
      turn.darts,
      dolfHoleAt(config, seatStateOf(state, turn.participantRef).visits),
      dolfRulesOf(config).bullBonus,
    ).done,
};

/** DOLF engine (Pattern 18), built by the dart engine shell on the Visit points kernel. */
export class DolfEngine extends dartGameEngineClass(dolfSpec) {}

export const dolfEngineFactory = dartGameEngineFactory(dolfSpec, DolfEngine);

registerEngineFactory(dolfEngineFactory);
registerLaterVersions(dolfSpec, DolfEngine);
