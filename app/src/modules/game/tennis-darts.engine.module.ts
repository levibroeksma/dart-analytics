import type { Seated, TennisDartsSnapshot } from "@lib/types";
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
} from "./tennis-match.module";
import type {
  DartObservation,
  EngineFacts,
  TennisDartsState,
  TennisHalf,
} from "./types";

type Dart = Pick<DartObservation, "hitTargetNumber" | "hitZoneKey">;

/** A dart's value in `half`: its board score when its number is in the half, else 0 (`tennis-darts.md` §A point). */
export function halfValue(dart: Dart, half: TennisHalf): number {
  return inHalf(dart, half) ? ringValue(dart) : 0;
}

/** An Ace: the double ring of any number 1–20 (the bulls are not doubles of a number). */
export function isAce(dart: Dart): boolean {
  return dart.hitZoneKey === "DOUBLE" && (dart.hitTargetNumber ?? 0) <= 20;
}

/** One dart (`tennis-darts.md` §A point): a server's first-dart double is an Ace; otherwise only darts in the half score, and a tied return goes to the server. */
const applyDart = (state: TennisDartsState, dart: DartObservation): void =>
  playTennisDart(state, dart, { isAce, value: halfValue });

/** Folds the fact log into Tennis Darts's state: every dart in throw order, the first seat serving the first game. */
export function foldTennisDartsState(
  facts: EngineFacts,
  config: Seated<TennisDartsSnapshot>,
): TennisDartsState {
  return foldTennisMatch(facts, config, applyDart);
}

/** Tennis Darts's rules for the dart engine shell (`tennis-darts.md`): a visit is three darts, or one when the server's first dart is an Ace. */
const tennisDartsSpec = tennisMatchSpec({
  rulesetVersionKey: "TENNIS_DARTS_V1",
  fold: foldTennisDartsState,
  applyDart,
});

/** Tennis Darts engine (Pattern 18), hand-written on the dart engine shell. */
export class TennisDartsEngine extends dartGameEngineClass(tennisDartsSpec) {}

export const tennisDartsEngineFactory = dartGameEngineFactory(
  tennisDartsSpec,
  TennisDartsEngine,
);

registerEngineFactory(tennisDartsEngineFactory);
