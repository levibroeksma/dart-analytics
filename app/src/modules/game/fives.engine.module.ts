import { FIVES_DEFAULTS } from "@lib/game/rulesets/default-settings";
import type { FivesEngineConfig, FivesV2Snapshot } from "@lib/types";
import { registerEngineFactory } from "./engine.registry";
import { NO_INTENT, endedRefusal } from "./turn-log.module";
import {
  dartGameEngineClass,
  dartGameEngineFactory,
  registerLaterVersions,
} from "./dart-engine-shell.module";
import {
  targetRaceOutcome,
  foldVisitPoints,
  visitRaceVisitOpen,
} from "./visit-points-kernel.module";
import type { DartGameSpec, VisitPointsRules } from "./interfaces";
import type { EngineFacts, FivesSeatState, FivesState } from "./types";

/** A config's rules: V1 plays the defaults. */
export const fivesRulesOf = (config: FivesEngineConfig): FivesV2Snapshot => ({
  ...FIVES_DEFAULTS,
  ...config,
});

const DARTS_PER_VISIT = 3;

const GAME_ENDED = endedRefusal("game has ended");

/** A visit total divisible by 5 scores total ÷ 5 fives points; any other total scores 0. */
export function fivesPoints(total: number): number {
  return total % 5 === 0 ? total / 5 : 0;
}

/**
 * Fives as Visit points rules (`fives.md`): a dart scoring 0 is off the board
 * and voids the visit unless it just counts 0; passing the target busts
 * unless reaching it is enough.
 */
export function fivesVisitRules(config: FivesEngineConfig): VisitPointsRules {
  const { target, finish, offBoard } = fivesRulesOf(config);
  return {
    dartsPerVisit: DARTS_PER_VISIT,
    goal: finish === "EXACT" ? target : undefined,
    points: fivesPoints,
    voids: (darts) =>
      offBoard === "VOID" && darts.some((dart) => dart.score === 0),
  };
}

/**
 * Folds the whole fact log into Fives' state: each seat's turns through the
 * Visit points kernel. The first seat on the target wins at once, so a later
 * seat never throws.
 */
export function foldFivesState(
  facts: EngineFacts,
  config: FivesEngineConfig,
): FivesState {
  const rules = fivesVisitRules(config);
  const seats: FivesSeatState[] = config.seats.map((seat) => {
    const kernel = foldVisitPoints(
      facts.turns.filter((turn) => turn.participantRef === seat.participantRef),
      rules,
    );
    return {
      participantRef: seat.participantRef,
      sideKey: seat.sideKey,
      total: kernel.points,
      visits: kernel.visits,
      voids: kernel.voids,
      busts: kernel.busts,
      scoringVisits: kernel.scoringVisits,
      openTotal: kernel.openTotal,
      dartsInVisit: kernel.dartsInVisit,
    };
  });
  return targetRaceOutcome(
    seats,
    fivesRulesOf(config).target,
    facts,
    config.seats,
  );
}

/**
 * Fives' rules for the dart engine shell over one `SHARED` stage
 * (`fives.md`): three darts a visit, closed early by the winning dart.
 */
const fivesSpec: DartGameSpec<FivesEngineConfig, FivesState> = {
  rulesetVersionKey: "FIVES_V1",
  rulesetVersionKeys: ["FIVES_V2"],
  stageOwnership: "SHARED",
  fold: foldFivesState,
  refusal: (state) => (state.status === "IN_PROGRESS" ? null : GAME_ENDED),
  intent: () => NO_INTENT,
  isVisitOpen: visitRaceVisitOpen(DARTS_PER_VISIT),
};

/** Fives engine (Pattern 18), built by the dart engine shell on the Visit points kernel. */
export class FivesEngine extends dartGameEngineClass(fivesSpec) {}

export const fivesEngineFactory = dartGameEngineFactory(fivesSpec, FivesEngine);

registerEngineFactory(fivesEngineFactory);
registerLaterVersions(fivesSpec, FivesEngine);
