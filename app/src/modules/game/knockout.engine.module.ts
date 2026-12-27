import { KNOCKOUT_DEFAULTS } from "@lib/game/rulesets/default-settings";
import type { KnockoutEngineConfig, KnockoutV2Snapshot } from "@lib/types";
import { registerEngineFactory } from "./engine.registry";
import {
  dartGameEngineClass,
  dartGameEngineFactory,
  registerLaterVersions,
} from "./dart-engine-shell.module";
import {
  foldVisitPoints,
  keypadVisitRaceSpec,
  foldLastStanding,
  passToNextSeatIn,
  VISIT_TOTAL_RULES,
} from "./visit-points-kernel.module";
import type {
  EngineFacts,
  KnockoutJudgement,
  KnockoutState,
  LastStandingWalk,
  VisitPointsSeat,
} from "./types";

/** A config's rules: V1 plays the defaults. */
export const knockoutRulesOf = (
  config: KnockoutEngineConfig,
): KnockoutV2Snapshot => ({ ...KNOCKOUT_DEFAULTS, ...config });

/** The highest total one three-dart visit can score. */
const KNOCKOUT_MAX_VISIT = 180;

/**
 * One closed visit against the shared target (`knockout.md` §Opening visit,
 * §Each later visit): with no target yet it only sets one (`OPEN`); a total
 * above it survives (`SURVIVE`), and an equal one unless `equalStrikes`; any
 * other is a `STRIKE`.
 */
export function judgeKnockoutVisit(
  target: number | null,
  total: number,
  equalStrikes = false,
): KnockoutJudgement {
  if (target === null) return "OPEN";
  const survives = total > target || (!equalStrikes && total === target);
  return survives ? "SURVIVE" : "STRIKE";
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

/** Judges a tally's just-closed visit against the target; returns the target after it: a strike leaves it, unless the last visit always sets it. */
function judgeClosedVisit(
  tally: KnockoutTally,
  target: number | null,
  { equalScore, targetFrom }: KnockoutV2Snapshot,
) {
  const total = tally.kernel.lastVisitTotal ?? 0;
  tally.last = judgeKnockoutVisit(target, total, equalScore === "STRIKE");
  tally.highest = Math.max(tally.highest, total);
  if (tally.last !== "STRIKE") return total;
  tally.strikes += 1;
  return targetFrom === "LAST_VISIT" ? total : target;
}

/**
 * Folds the whole fact log into Knockout's state on one `SHARED` stage:
 * each closed visit judged against the shared target. A survivor's total
 * becomes the target; a strike leaves it or sets it too; the last strike
 * allowed puts the seat out. Play passes to the next seat still in; one seat left wins.
 */
export function foldKnockoutState(
  facts: EngineFacts,
  config: KnockoutEngineConfig,
): KnockoutState {
  const rules = knockoutRulesOf(config);
  return foldLastStanding(facts, config.seats, {
    freshTally,
    walk: {},
    step(walk: LastStandingWalk, ref: string, tally: KnockoutTally, order) {
      walk.target = judgeClosedVisit(tally, walk.target, rules);
      if (tally.strikes >= rules.strikes) walk.outOrder.push(ref);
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
  rulesetVersionKeys: ["KNOCKOUT_V2"],
  fold: foldKnockoutState,
  maxVisit: KNOCKOUT_MAX_VISIT,
});

/** Knockout engine (Pattern 18), built by the dart engine shell on the Visit points kernel. */
export class KnockoutEngine extends dartGameEngineClass(knockoutSpec) {}

export const knockoutEngineFactory = dartGameEngineFactory(
  knockoutSpec,
  KnockoutEngine,
);

registerEngineFactory(knockoutEngineFactory);
registerLaterVersions(knockoutSpec, KnockoutEngine);
