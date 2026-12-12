import type { FootballDartsSnapshot, Seated } from "@lib/types";
import { registerEngineFactory } from "./engine.registry";
import {
  dartGameEngineClass,
  dartGameEngineFactory,
} from "./dart-engine-shell.module";
import {
  ELIMINATION_VISIT_SPEC,
  countVisitOnClose,
  foldEliminationRace,
} from "./elimination-kernel.module";
import { isEitherBull } from "./board-progression.module";
import { activeSeatState } from "./seat-state.module";
import type { DartGameSpec, EliminationRules } from "./interfaces";
import type {
  DartObservation,
  EngineFacts,
  FootballDartsExt,
  FootballDartsState,
} from "./types";

/** Goals that win the game (`football-darts.md` §Ends when). */
const GOALS_TO_WIN = 10;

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

/** Football Darts V1 as Elimination rules: goals and possession in `ext`, the ball lost at every visit's close. */
const FOOTBALL_DARTS_RULES: EliminationRules<FootballDartsExt> = {
  startingLives: 1,
  initExt: () => ({ goals: 0, possession: false, possessions: 0, visits: 0 }),
  onDart: (thrower, _seats, dart) => {
    const ext = afterDart(thrower.ext, dart);
    return ext ? [{ participantRef: thrower.participantRef, ext }] : [];
  },
  onVisitClose: countVisitOnClose((ext) => ({ ...ext, possession: false })),
  decidedWinner: (seats) =>
    seats.find((seat) => seat.ext.goals >= GOALS_TO_WIN)?.sideKey ?? null,
};

/** Folds the whole fact log into Football Darts' state via the Elimination kernel. */
export function foldFootballDartsState(
  facts: EngineFacts,
  config: Seated<FootballDartsSnapshot>,
): FootballDartsState {
  return foldEliminationRace(
    facts.turns,
    config.seats,
    FOOTBALL_DARTS_RULES,
    () => ({}),
  );
}

/**
 * Football Darts' rules for the dart engine shell over one `SHARED` stage
 * (`football-darts.md`): up to three darts a visit, closed early by the
 * tenth goal.
 */
const footballDartsSpec: DartGameSpec<
  Seated<FootballDartsSnapshot>,
  FootballDartsState
> = {
  rulesetVersionKey: "FOOTBALL_DARTS_V1",
  ...ELIMINATION_VISIT_SPEC,
  fold: foldFootballDartsState,
  /** Only a goal can win: a double while the thrower holds the ball, on 9 goals. */
  wouldComplete: (state, observation) => {
    if (state.status !== "IN_PROGRESS") return false;
    const seat = activeSeatState(state);
    return (
      footballDart(seat.possession, observation) === "GOAL" &&
      seat.goals + 1 >= GOALS_TO_WIN
    );
  },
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
