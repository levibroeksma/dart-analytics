import type { KnockoutSnapshot, Seated } from "@lib/types";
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
  KnockoutJudgement,
  KnockoutState,
  LastStandingWalk,
  VisitPointsSeat,
} from "./types";

/** Strikes that put a seat out (`knockout.md` §Config & presets). */
export const KNOCKOUT_STRIKES = 3;

/** The highest total one three-dart visit can score. */
const KNOCKOUT_MAX_VISIT = 180;

/**
 * One closed visit against the shared target (`knockout.md` §Opening visit,
 * §Each later visit): with no target yet it only sets one (`OPEN`); a total
 * equal to or above it survives (`SURVIVE`); below it is a `STRIKE`.
 */
export function judgeKnockoutVisit(
  target: number | null,
  total: number,
): KnockoutJudgement {
  if (target === null) return "OPEN";
  return total >= target ? "SURVIVE" : "STRIKE";
}

/**
 * Whether a visit of `total` by the active seat ends the game: only a third
 * strike that leaves exactly one seat in can.
 */
export function knockoutVisitEndsGame(
  state: KnockoutState,
  total: number,
): boolean {
  if (state.status !== "IN_PROGRESS") return false;
  const thrower = activeSeatState(state);
  if (judgeKnockoutVisit(state.target, total) !== "STRIKE") return false;
  if (thrower.strikes + 1 < KNOCKOUT_STRIKES) return false;
  return state.seats.filter((seat) => !seat.out).length === 2;
}

type KnockoutTally = {
  kernel: VisitPointsSeat;
  strikes: number;
  highest: number;
  last: KnockoutJudgement | null;
};

const freshTally = (): KnockoutTally => ({
  kernel: foldVisitPoints([], VISIT_TOTAL_RULES),
  strikes: 0,
  highest: 0,
  last: null,
});

/** Judges a tally's just-closed visit against the target; returns the target after it. */
function judgeClosedVisit(tally: KnockoutTally, target: number | null) {
  const total = tally.kernel.lastVisitTotal ?? 0;
  tally.last = judgeKnockoutVisit(target, total);
  tally.highest = Math.max(tally.highest, total);
  if (tally.last !== "STRIKE") return total;
  tally.strikes += 1;
  return target;
}

/**
 * Folds the whole fact log into Knockout's state on one `SHARED` stage:
 * each closed visit judged against the shared target. A survivor's total
 * becomes the target; a strike leaves it; the third strike puts the seat
 * out. Play passes to the next seat still in; one seat left wins.
 */
export function foldKnockoutState(
  facts: EngineFacts,
  config: Seated<KnockoutSnapshot>,
): KnockoutState {
  return foldLastStanding(facts, config.seats, {
    freshTally,
    walk: {},
    step(walk: LastStandingWalk, ref: string, tally: KnockoutTally, order) {
      walk.target = judgeClosedVisit(tally, walk.target);
      if (tally.strikes >= KNOCKOUT_STRIKES) walk.outOrder.push(ref);
      passToNextSeatIn(walk, ref, order);
    },
    seatExtras: (tally) => ({ strikes: tally.strikes }),
  });
}

/**
 * Knockout's rules for the dart engine shell over one `SHARED` stage
 * (`knockout.md`): a visit is three board darts or one keypad total, judged
 * against the target the last survivor set; turns skip seats that are out.
 */
const knockoutSpec = keypadVisitRaceSpec({
  rulesetVersionKey: "KNOCKOUT_V1",
  fold: foldKnockoutState,
  maxVisit: KNOCKOUT_MAX_VISIT,
  visitEndsGame: knockoutVisitEndsGame,
});

/** Knockout engine (Pattern 18), built by the dart engine shell on the Visit points kernel. */
export class KnockoutEngine extends dartGameEngineClass(knockoutSpec) {}

export const knockoutEngineFactory = dartGameEngineFactory(
  knockoutSpec,
  KnockoutEngine,
);

registerEngineFactory(knockoutEngineFactory);
