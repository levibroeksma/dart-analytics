import { TENNIS_DARTS_DEFAULTS } from "@lib/game/rulesets/default-settings";
import type {
  TennisDartsEngineConfig,
  TennisDartsV2Snapshot,
} from "@lib/types";
import {
  dartGameEngineClass,
  dartGameEngineFactory,
  registerLaterVersions,
} from "./dart-engine-shell.module";
import { dartWalkSpec } from "./dart-walk.module";
import { registerEngineFactory } from "./engine.registry";
import {
  foldTennisMatch,
  inHalf,
  playTennisDart,
  ringValue,
} from "./tennis-match.module";
import type {
  DartObservation,
  EngineFacts,
  TennisDartsState,
  TennisHalf,
} from "./types";

/** A config's rules: V1 plays the defaults. */
const tennisDartsRulesOf = (
  config: TennisDartsEngineConfig,
): Pick<TennisDartsV2Snapshot, "aces"> => ({
  ...TENNIS_DARTS_DEFAULTS,
  ...config,
});

type Dart = Pick<DartObservation, "hitTargetNumber" | "hitZoneKey">;

/** A dart's value in `half`: its board score when its number is in the half, else 0 (`tennis-darts.md` §A point). */
export function halfValue(dart: Dart, half: TennisHalf): number {
  return inHalf(dart, half) ? ringValue(dart) : 0;
}

/** An Ace: the double ring of any number 1–20 (the bulls are not doubles of a number). */
export function isAce(dart: Dart): boolean {
  return dart.hitZoneKey === "DOUBLE" && (dart.hitTargetNumber ?? 0) <= 20;
}

/** Folds the fact log into Tennis Darts's state (`tennis-darts.md` §A point): every dart in throw order, the first seat serving the first game; a server's first-dart double is an Ace while Aces are on, and otherwise only darts in the half score, a tied return going to the server. */
export function foldTennisDartsState(
  facts: EngineFacts,
  config: TennisDartsEngineConfig,
): TennisDartsState {
  const { aces } = tennisDartsRulesOf(config);
  return foldTennisMatch(facts, config, (state, dart) =>
    playTennisDart(state, dart, {
      isAce: (first) => aces && isAce(first),
      value: halfValue,
    }),
  );
}

/** Tennis Darts's rules for the dart engine shell (`tennis-darts.md`): a visit is three darts, or one when the server's first dart is an Ace. */
const tennisDartsSpec = dartWalkSpec<TennisDartsEngineConfig, TennisDartsState>(
  {
    rulesetVersionKey: "TENNIS_DARTS_V1",
    rulesetVersionKeys: ["TENNIS_DARTS_V2"],
    fold: foldTennisDartsState,
  },
);

/** Tennis Darts engine (Pattern 18), hand-written on the dart engine shell. */
export class TennisDartsEngine extends dartGameEngineClass(tennisDartsSpec) {}

export const tennisDartsEngineFactory = dartGameEngineFactory(
  tennisDartsSpec,
  TennisDartsEngine,
);

registerEngineFactory(tennisDartsEngineFactory);
registerLaterVersions(tennisDartsSpec, TennisDartsEngine);
