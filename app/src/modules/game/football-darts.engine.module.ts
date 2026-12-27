import { FOOTBALL_DARTS_DEFAULTS } from "@lib/game/rulesets/default-settings";
import type {
  FootballDartsEngineConfig,
  FootballDartsV2Snapshot,
} from "@lib/types";
import { registerEngineFactory } from "./engine.registry";
import {
  dartGameEngineClass,
  dartGameEngineFactory,
  registerLaterVersions,
} from "./dart-engine-shell.module";
import {
  ELIMINATION_VISIT_SPEC,
  countVisitOnClose,
  foldEliminationRace,
} from "./elimination-kernel.module";
import { isEitherBull } from "./board-progression.module";
import type { DartGameSpec, EliminationRules } from "./interfaces";
import type {
  DartObservation,
  EngineFacts,
  FootballDartsExt,
  FootballDartsState,
} from "./types";

/** A config's rules: V1 plays the defaults. */
const footballDartsRulesOf = (
  config: FootballDartsEngineConfig,
): FootballDartsV2Snapshot => ({ ...FOOTBALL_DARTS_DEFAULTS, ...config });

/**
 * What one dart does (`football-darts.md` §Possession, §Goal): without the
 * ball either bull wins it; with the ball any double scores one goal; any
 * other dart does nothing.
 */
export function footballDart(
  possession: boolean,
  dart: DartObservation,
): "BALL" | "GOAL" | null {
  if (!possession) return isEitherBull(dart) ? "BALL" : null;
  return dart.hitZoneKey === "DOUBLE" ? "GOAL" : null;
}

/** The thrower's `ext` after one dart. */
function afterDart(ext: FootballDartsExt, dart: DartObservation) {
  switch (footballDart(ext.possession, dart)) {
    case "BALL":
      return {
        ...ext,
        possession: true,
        possessions: ext.possessions + 1,
      };
    case "GOAL":
      return { ...ext, goals: ext.goals + 1 };
    default:
      return null;
  }
}

/** Football Darts as Elimination rules: goals and possession in `ext`, the ball lost at every visit's close. */
const footballDartsRules = (
  goalsToWin: number,
): EliminationRules<FootballDartsExt> => ({
  startingLives: 1,
  initExt: () => ({ goals: 0, possession: false, possessions: 0, visits: 0 }),
  onDart: (thrower, _seats, dart) => {
    const ext = afterDart(thrower.ext, dart);
    return ext ? [{ participantRef: thrower.participantRef, ext }] : [];
  },
  onVisitClose: countVisitOnClose((ext) => ({ ...ext, possession: false })),
  decidedWinner: (seats) =>
    seats.find((seat) => seat.ext.goals >= goalsToWin)?.sideKey ?? null,
});

/** Folds the whole fact log into Football Darts' state via the Elimination kernel. */
export function foldFootballDartsState(
  facts: EngineFacts,
  config: FootballDartsEngineConfig,
): FootballDartsState {
  return foldEliminationRace(
    facts.turns,
    config.seats,
    footballDartsRules(config.goalsToWin),
    () => ({}),
  );
}

/**
 * Football Darts' rules for the dart engine shell over one `SHARED` stage
 * (`football-darts.md`): up to three darts a visit, closed early by the
 * winning goal, or by a dart off the board when that loses the ball.
 */
const footballDartsSpec: DartGameSpec<
  FootballDartsEngineConfig,
  FootballDartsState
> = {
  rulesetVersionKey: "FOOTBALL_DARTS_V1",
  rulesetVersionKeys: ["FOOTBALL_DARTS_V2"],
  ...ELIMINATION_VISIT_SPEC,
  fold: foldFootballDartsState,
  isVisitOpen: (turn, state, config) =>
    ELIMINATION_VISIT_SPEC.isVisitOpen(turn, state) &&
    !(
      footballDartsRulesOf(config).offBoard === "LOSES_BALL" &&
      turn.darts.at(-1)?.hitZoneKey === "MISS"
    ),
};

/** Football Darts engine (Pattern 18), built by the dart engine shell on the Elimination kernel. */
export class FootballDartsEngine extends dartGameEngineClass(
  footballDartsSpec,
) {}

export const footballDartsEngineFactory = dartGameEngineFactory(
  footballDartsSpec,
  FootballDartsEngine,
);

registerEngineFactory(footballDartsEngineFactory);
registerLaterVersions(footballDartsSpec, FootballDartsEngine);
