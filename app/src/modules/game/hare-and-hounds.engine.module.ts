import { HARE_AND_HOUNDS_DEFAULTS } from "@lib/game/rulesets/default-settings";
import type {
  HareAndHoundsEngineConfig,
  HareAndHoundsV2Snapshot,
} from "@lib/types";
import { SECTOR_ORDER } from "@lib/game/board/board-geometry.module";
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
import type { DartGameSpec, EliminationRules } from "./interfaces";
import type {
  DartObservation,
  EliminationSeat,
  EngineFacts,
  HareAndHoundsExt,
  HareAndHoundsState,
} from "./types";

/** A config's rules: V1 plays the defaults. */
export const hareAndHoundsRulesOf = (
  config: HareAndHoundsEngineConfig,
): HareAndHoundsV2Snapshot => ({ ...HARE_AND_HOUNDS_DEFAULTS, ...config });

/** The Hare's steps for a full lap: its 20th step lands back on 20 and wins. */
const LAP = SECTOR_ORDER.length;

/** How many steps behind the Hare the Hound starts: its ring distance back from 20. */
export const houndStepsBehind = (config: HareAndHoundsEngineConfig): number =>
  LAP - SECTOR_ORDER.indexOf(hareAndHoundsRulesOf(config).houndStart);

/**
 * The ring number a seat stands on (`hare-and-hounds.md` §The ring): the Hare
 * starts at position 0 (20), the Hound `behind` steps back; each step
 * moves one number clockwise.
 */
export function ringNumber(
  role: HareAndHoundsExt["role"],
  steps: number,
  behind: number,
) {
  const position = role === "HARE" ? steps : steps - behind;
  return SECTOR_ORDER[(position + LAP) % LAP];
}

/** Whether `dart` moves a seat on: a hit on the number the visit aims at, in any ring or only its double. */
export function movesOn(
  dart: Pick<DartObservation, "hitZoneKey" | "hitTargetNumber">,
  aim: number,
  moveOnWith: HareAndHoundsV2Snapshot["moveOnWith"],
): boolean {
  if (dart.hitTargetNumber !== aim) return false;
  return moveOnWith === "DOUBLE"
    ? dart.hitZoneKey === "DOUBLE"
    : dart.hitZoneKey !== "MISS";
}

/** The side that has won: the Hare after a full lap, the Hound once its position reaches the Hare's. */
function winner(
  seats: readonly EliminationSeat<HareAndHoundsExt>[],
  behind: number,
): string | null {
  const [hare, hound] = seats;
  if (!hare || !hound) return null;
  if (hare.ext.steps >= LAP) return hare.sideKey;
  return hound.ext.steps - behind >= hare.ext.steps ? hound.sideKey : null;
}

/** Hare and Hounds as Elimination rules: seat 0 is the Hare, steps in `ext`, the aim fixed per visit. */
function hareAndHoundsRules(
  config: HareAndHoundsEngineConfig,
): EliminationRules<HareAndHoundsExt> {
  const { moveOnWith } = hareAndHoundsRulesOf(config);
  const behind = houndStepsBehind(config);
  return {
    startingLives: 1,
    initExt: (_seat, index) => {
      const role = index === 0 ? "HARE" : "HOUND";
      return { role, steps: 0, aim: ringNumber(role, 0, behind), visits: 0 };
    },
    onDart: (thrower, _seats, dart) =>
      movesOn(dart, thrower.ext.aim, moveOnWith)
        ? [
            {
              participantRef: thrower.participantRef,
              ext: { ...thrower.ext, steps: thrower.ext.steps + 1 },
            },
          ]
        : [],
    onVisitClose: countVisitOnClose((ext) => ({
      ...ext,
      aim: ringNumber(ext.role, ext.steps, behind),
    })),
    decidedWinner: (seats) => winner(seats, behind),
  };
}

/** Folds the whole fact log into Hare and Hounds' state via the Elimination kernel. */
export function foldHareAndHoundsState(
  facts: EngineFacts,
  config: HareAndHoundsEngineConfig,
): HareAndHoundsState {
  const behind = houndStepsBehind(config);
  return foldEliminationRace(
    facts.turns,
    config.seats,
    hareAndHoundsRules(config),
    (ext) => ({ number: ringNumber(ext.role, ext.steps, behind) }),
  );
}

/**
 * Hare and Hounds' rules for the dart engine shell over one `SHARED` stage
 * (`hare-and-hounds.md`): up to three darts a visit, closed early by the
 * winning step.
 */
const hareAndHoundsSpec: DartGameSpec<
  HareAndHoundsEngineConfig,
  HareAndHoundsState
> = {
  rulesetVersionKey: "HARE_AND_HOUNDS_V1",
  rulesetVersionKeys: ["HARE_AND_HOUNDS_V2"],
  ...ELIMINATION_VISIT_SPEC,
  fold: foldHareAndHoundsState,
};

/** Hare and Hounds engine (Pattern 18), built by the dart engine shell on the Elimination kernel. */
export class HareAndHoundsEngine extends dartGameEngineClass(
  hareAndHoundsSpec,
) {}

export const hareAndHoundsEngineFactory = dartGameEngineFactory(
  hareAndHoundsSpec,
  HareAndHoundsEngine,
);

registerEngineFactory(hareAndHoundsEngineFactory);
registerLaterVersions(hareAndHoundsSpec, HareAndHoundsEngine);
