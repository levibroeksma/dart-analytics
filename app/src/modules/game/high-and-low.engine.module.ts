import type { HighAndLowSnapshot, Seated } from "@lib/types";
import { registerEngineFactory } from "./engine.registry";
import {
  dartGameEngineClass,
  dartGameEngineFactory,
} from "./dart-engine-shell.module";
import {
  foldVisitPoints,
  keypadVisitRaceSpec,
  foldLastStanding,
  passToNextSeatIn,
  VISIT_TOTAL_RULES,
} from "./visit-points-kernel.module";
import { activeSeatState } from "./seat-state.module";
import type {
  EngineFacts,
  HighAndLowJudgement,
  HighAndLowState,
  LastStandingWalk,
  VisitPointsSeat,
} from "./types";

/** Lives each seat starts with (`high-and-low.md` §Config & presets). */
export const HIGH_AND_LOW_LIVES = 3;

/** The highest total one three-dart visit can score. */
const HIGH_AND_LOW_MAX_VISIT = 180;

/**
 * One closed visit (`high-and-low.md` §Opening visit, §Each later visit): with
 * no target yet, or as the seat's re-throw, it only sets the target (`SET`); a
 * total strictly above the target beats it (`BEAT`); equal or below is a `MISS`.
 */
export function judgeHighAndLowVisit(
  target: number | null,
  total: number,
  rethrow: boolean,
): HighAndLowJudgement {
  if (target === null || rethrow) return "SET";
  return total > target ? "BEAT" : "MISS";
}

/** Whether the active seat throws a re-throw now. */
const isRethrow = (state: HighAndLowState) =>
  state.rethrowRef === state.activeParticipantRef;

/**
 * Whether a visit of `total` by the active seat ends the game: only a miss
 * that costs a seat its last life while one other seat has lives left. That
 * seat then throws no re-throw (§Each later visit, Out).
 */
export function highAndLowVisitEndsGame(
  state: HighAndLowState,
  total: number,
): boolean {
  if (state.status !== "IN_PROGRESS") return false;
  if (judgeHighAndLowVisit(state.target, total, isRethrow(state)) !== "MISS") {
    return false;
  }
  const thrower = activeSeatState(state);
  if (thrower.lives > 1) return false;
  return state.seats.filter((seat) => seat.lives > 0).length === 2;
}

type HighAndLowTally = {
  kernel: VisitPointsSeat;
  lives: number;
  highest: number;
  last: HighAndLowJudgement | null;
};

const freshTally = (): HighAndLowTally => ({
  kernel: foldVisitPoints([], VISIT_TOTAL_RULES),
  lives: HIGH_AND_LOW_LIVES,
  highest: 0,
  last: null,
});

/** Judges a tally's just-closed visit; returns the target after it. */
function judgeClosedVisit(
  tally: HighAndLowTally,
  target: number | null,
  rethrow: boolean,
) {
  const total = tally.kernel.lastVisitTotal ?? 0;
  tally.last = judgeHighAndLowVisit(target, total, rethrow);
  tally.highest = Math.max(tally.highest, total);
  if (tally.last !== "MISS") return total;
  tally.lives -= 1;
  return target;
}

type HighAndLowWalk = LastStandingWalk & { rethrowRef: string | null };

/**
 * Applies one closed visit to the walk: judges it, puts the thrower out at
 * zero lives once its re-throw is thrown (or at once when one seat with
 * lives is left), and names who throws next.
 */
function stepRota(
  walk: HighAndLowWalk,
  ref: string,
  tally: HighAndLowTally,
  order: readonly string[],
  tallies: ReadonlyMap<string, HighAndLowTally>,
) {
  walk.target = judgeClosedVisit(tally, walk.target, walk.rethrowRef === ref);
  walk.rethrowRef = tally.last === "MISS" ? ref : null;
  const withLives = order.filter((seat) => tallies.get(seat)!.lives > 0);
  if (
    tally.lives === 0 &&
    (walk.rethrowRef === null || withLives.length <= 1)
  ) {
    walk.outOrder.push(ref);
    walk.rethrowRef = null;
  }
  if (walk.rethrowRef === null) passToNextSeatIn(walk, ref, order);
  else walk.active = ref;
}

/**
 * Folds the whole fact log into High and Low's state on one `SHARED` stage.
 * A beat becomes the target and play passes on; a miss costs a life and the
 * same seat re-throws to set a fresh target, then play passes on. A seat on
 * no lives goes out after its re-throw, or at once when one seat with lives
 * is left; that seat wins.
 */
export function foldHighAndLowState(
  facts: EngineFacts,
  config: Seated<HighAndLowSnapshot>,
): HighAndLowState {
  return foldLastStanding(facts, config.seats, {
    freshTally,
    walk: { rethrowRef: null },
    step: stepRota,
    seatExtras: (tally) => ({ lives: tally.lives }),
  });
}

/**
 * High and Low's rules for the dart engine shell over one `SHARED` stage
 * (`high-and-low.md`): a visit is three board darts or one keypad total,
 * judged against the shared target; turns skip seats that are out.
 */
const highAndLowSpec = keypadVisitRaceSpec({
  rulesetVersionKey: "HIGH_AND_LOW_V1",
  fold: foldHighAndLowState,
  maxVisit: HIGH_AND_LOW_MAX_VISIT,
  visitEndsGame: highAndLowVisitEndsGame,
});

/** High and Low engine (Pattern 18), built by the dart engine shell on the Visit points kernel. */
export class HighAndLowEngine extends dartGameEngineClass(highAndLowSpec) {}

export const highAndLowEngineFactory = dartGameEngineFactory(
  highAndLowSpec,
  HighAndLowEngine,
);

registerEngineFactory(highAndLowEngineFactory);
