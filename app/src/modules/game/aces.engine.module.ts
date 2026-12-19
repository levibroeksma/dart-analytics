import type { AcesSnapshot, Seated } from "@lib/types";
import {
  dartGameEngineClass,
  dartGameEngineFactory,
} from "./dart-engine-shell.module";
import { registerEngineFactory } from "./engine.registry";
import {
  foldTennisMatch,
  inHalf,
  playTennisDart,
  ringValue,
  tennisMatchSpec,
  winTennisPoint,
} from "./tennis-match.module";
import type { AcesState, DartObservation, EngineFacts } from "./types";

/** The server must reach the half with one of its first two darts (`aces.md` §A point, 2). */
const HALF_WINDOW = 2;
const BULL_VALUE = 2;

type Dart = Pick<DartObservation, "hitTargetNumber" | "hitZoneKey">;

const isBull = (dart: Dart): boolean =>
  dart.hitZoneKey === "OUTER_BULL" || dart.hitZoneKey === "INNER_BULL";

/** A dart's value in an Aces total (`aces.md` §A point, 3): its board score, every bull 2, wherever it lands. */
export function acesValue(dart: Dart): number {
  return isBull(dart) ? BULL_VALUE : ringValue(dart);
}

/** An Aces Ace: any double or either bull (`aces.md` §A point, 1). */
export function isAcesAce(dart: Dart): boolean {
  return dart.hitZoneKey === "DOUBLE" || isBull(dart);
}

/** A server's dart (`aces.md` §A point, 2): the half is reached once any of the visit's darts lands in it; with neither of the first two in it, the receiver takes the point without throwing. */
function serveCheck(state: AcesState, dart: Dart): boolean {
  state.serverReachedHalf ||= inHalf(dart, state.half);
  if (state.visitDarts < HALF_WINDOW || state.serverReachedHalf) return false;
  winTennisPoint(state, 1 - state.server);
  return true;
}

/** One dart (`aces.md` §A point): an Ace on any double or bull, every dart at board value (any bull 2), the half check on the serve, and a tied return thrown again. */
const applyDart = (state: AcesState, dart: DartObservation): void =>
  playTennisDart(state, dart, {
    isAce: isAcesAce,
    value: acesValue,
    serveCheck,
    rethrowTies: true,
  });

/** Folds the fact log into Aces's state: every dart in throw order, the first seat serving the first game. */
export function foldAcesState(
  facts: EngineFacts,
  config: Seated<AcesSnapshot>,
): AcesState {
  return foldTennisMatch(facts, config, applyDart);
}

/** Aces's rules for the dart engine shell (`aces.md`): a visit is three darts, one on an Ace, two when the server misses the half. */
const acesSpec = tennisMatchSpec({
  rulesetVersionKey: "ACES_V1",
  fold: foldAcesState,
  applyDart,
});

/** Aces engine (Pattern 18), hand-written on the dart engine shell over the shared tennis match. */
export class AcesEngine extends dartGameEngineClass(acesSpec) {}

export const acesEngineFactory = dartGameEngineFactory(acesSpec, AcesEngine);

registerEngineFactory(acesEngineFactory);
