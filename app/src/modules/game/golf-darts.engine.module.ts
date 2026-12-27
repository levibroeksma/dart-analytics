import { GOLF_DARTS_DEFAULTS } from "@lib/game/rulesets/default-settings";
import type { GolfDartsEngineConfig, GolfDartsV2Snapshot } from "@lib/types";
import {
  dartGameEngineClass,
  dartGameEngineFactory,
  registerLaterVersions,
} from "./dart-engine-shell.module";
import { registerEngineFactory } from "./engine.registry";
import { endVisitActions, endedRefusal } from "./turn-log.module";
import {
  foldPlayoffGame,
  foldVisitPoints,
  playoffStanding,
} from "./visit-points-kernel.module";
import type { DartGameSpec } from "./interfaces";
import type {
  PlayoffStanding,
  DartFact,
  EngineFacts,
  GolfDartsAction,
  GolfDartsSeatState,
  GolfDartsState,
  TurnFact,
} from "./types";

/** A config's rules: V1 plays the defaults. */
const golfDartsRulesOf = (
  config: GolfDartsEngineConfig,
): GolfDartsV2Snapshot => ({ ...GOLF_DARTS_DEFAULTS, ...config });

const DARTS_PER_VISIT = 3;

const GAME_ENDED = endedRefusal("game has ended");

const STOP_REFUSED = "Throw a dart before stopping";

type CountingDart = Pick<DartFact, "hitTargetNumber" | "hitZoneKey">;

/** The number hole `visitIndex` (zero-based) plays: holes 1 to `holes`, then hole 1 for every playoff visit. */
export function golfHoleOf(visitIndex: number, holes: number): number {
  return visitIndex < holes ? visitIndex + 1 : 1;
}

/**
 * The strokes a counting dart scores on `hole` (`golf-darts.md` §Strokes):
 * double 1, treble 2, single 3 of the hole's number, its inner single
 * `innerSingle`; any other number or the bull 4; off the scoring area 5.
 */
export function golfStrokes(
  dart: CountingDart,
  hole: number,
  innerSingle: number,
): number {
  if (dart.hitTargetNumber === null || dart.hitZoneKey === "MISS") return 5;
  if (dart.hitTargetNumber !== hole) return 4;
  if (dart.hitZoneKey === "DOUBLE") return 1;
  if (dart.hitZoneKey === "TREBLE") return 2;
  return dart.hitZoneKey === "INNER_SINGLE" ? innerSingle : 3;
}

/**
 * The standing from each seat's closed holes in throwing order
 * (`golf-darts.md` §Ends when, §Tie playoff): once every seat has played
 * `holes`, the single lowest total wins; seats level on it replay hole 1,
 * a round at a time, until one posts the single lowest count.
 */
export function golfStanding(
  holeStrokes: readonly (readonly number[])[],
  holes: number,
): PlayoffStanding {
  return playoffStanding(
    {
      visits: holeStrokes.map((played) => played.length),
      totals: holeStrokes.map((played) =>
        played.slice(0, holes).reduce((sum, strokes) => sum + strokes, 0),
      ),
      playoff: (seat, round) => holeStrokes[seat][holes + round],
    },
    holes,
    "LOWEST",
  );
}

/**
 * One seat's turns through the Visit points kernel: a visit closes at three
 * darts or when the seat stops, and its points are the strokes of its last
 * dart on that visit's hole.
 */
function foldGolfDartsSeat(
  turns: readonly TurnFact[],
  { holes, innerSingle }: GolfDartsV2Snapshot,
): Omit<GolfDartsSeatState, "participantRef" | "sideKey"> {
  const strokesOf = (darts: readonly DartFact[], visitIndex: number) =>
    golfStrokes(darts.at(-1)!, golfHoleOf(visitIndex, holes), innerSingle);
  const kernel = foldVisitPoints(turns, {
    dartsPerVisit: DARTS_PER_VISIT,
    visitPoints: strokesOf,
  });
  const closed = turns.slice(0, kernel.visits);
  const holeStrokes = closed.map((turn, index) => strokesOf(turn.darts, index));
  const open = kernel.dartsInVisit > 0 ? turns.at(-1)! : null;
  return {
    holes,
    strokes: holeStrokes.slice(0, holes).reduce((sum, n) => sum + n, 0),
    holeStrokes,
    visits: kernel.visits,
    dartsInVisit: kernel.dartsInVisit,
    hole: golfHoleOf(kernel.visits, holes),
    counting: open ? strokesOf(open.darts, kernel.visits) : null,
  };
}

/**
 * Folds the whole fact log into Golf Darts' state: each seat's own turns,
 * independent of the others, then the standing over every seat's holes.
 */
export function foldGolfDartsState(
  facts: EngineFacts,
  config: GolfDartsEngineConfig,
): GolfDartsState {
  const rules = golfDartsRulesOf(config);
  return foldPlayoffGame<GolfDartsSeatState>(
    facts,
    config.seats,
    (turns) => foldGolfDartsSeat(turns, rules),
    (seats) =>
      golfStanding(
        seats.map((seat) => seat.holeStrokes),
        config.holes,
      ),
    config.holes,
  );
}

const isLive = (state: GolfDartsState): boolean =>
  state.status === "IN_PROGRESS";

const visitActions = endVisitActions<
  GolfDartsEngineConfig,
  GolfDartsState,
  GolfDartsAction
>(STOP_REFUSED, (turn) => turn.darts.length < DARTS_PER_VISIT);

/**
 * Golf Darts' rules for the dart engine shell, one `PER_SEAT` stage per seat
 * (`golf-darts.md`): one to three darts a hole, the seat may stop after any
 * dart (`STOP`), and the last dart thrown decides the hole.
 */
const golfDartsSpec: DartGameSpec<
  GolfDartsEngineConfig,
  GolfDartsState,
  GolfDartsAction
> = {
  rulesetVersionKey: "GOLF_DARTS_V1",
  rulesetVersionKeys: ["GOLF_DARTS_V2"],
  stageOwnership: "PER_SEAT",
  fold: foldGolfDartsState,
  refusal: (state) => (isLive(state) ? null : GAME_ENDED),
  isVisitOpen: (turn, state) =>
    isLive(state) &&
    turn.completedAt === null &&
    turn.darts.length < DARTS_PER_VISIT,
  visitActions,
};

/** Golf Darts engine (Pattern 18), built by the dart engine shell on the Visit points kernel. */
export class GolfDartsEngine extends dartGameEngineClass(golfDartsSpec) {}

export const golfDartsEngineFactory = dartGameEngineFactory(
  golfDartsSpec,
  GolfDartsEngine,
);

registerEngineFactory(golfDartsEngineFactory);
registerLaterVersions(golfDartsSpec, GolfDartsEngine);
