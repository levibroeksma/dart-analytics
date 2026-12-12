import type { HareAndHoundsSnapshot, Seated } from "@lib/types";
import { SECTOR_ORDER } from "@lib/game/board/board-geometry.module";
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
import { activeSeatState } from "./seat-state.module";
import type { DartGameSpec, EliminationRules } from "./interfaces";
import type {
  DartObservation,
  EliminationSeat,
  EngineFacts,
  HareAndHoundsExt,
  HareAndHoundsState,
} from "./types";

/** The Hare's steps for a full lap: its 20th step lands back on 20 and wins. */
const LAP = SECTOR_ORDER.length;

/**
 * The ring number a seat stands on (`hare-and-hounds.md` §The ring): the Hare
 * starts at position 0 (20), the Hound one step behind (5); each step moves
 * one number clockwise.
 */
export function ringNumber(role: HareAndHoundsExt["role"], steps: number) {
  const position = role === "HARE" ? steps : steps - 1;
  return SECTOR_ORDER[(position + LAP) % LAP];
}

/** Whether `dart` hits the number the visit aims at, in any ring. */
function isHit(dart: DartObservation, aim: number) {
  return dart.hitZoneKey !== "MISS" && dart.hitTargetNumber === aim;
}

/** Whether a seat of `role` with `steps` has won against the other seat's `otherSteps`. */
function wins(
  role: HareAndHoundsExt["role"],
  steps: number,
  otherSteps: number,
): boolean {
  return role === "HARE" ? steps >= LAP : steps - 1 >= otherSteps;
}

/** The side that has won: the Hare after a full lap, the Hound once its position reaches the Hare's. */
function winner(
  seats: readonly EliminationSeat<HareAndHoundsExt>[],
): string | null {
  const [a, b] = seats;
  if (!a || !b) return null;
  if (wins(a.ext.role, a.ext.steps, b.ext.steps)) return a.sideKey;
  return wins(b.ext.role, b.ext.steps, a.ext.steps) ? b.sideKey : null;
}

/** Hare and Hounds V1 as Elimination rules: seat 0 is the Hare, steps in `ext`, the aim fixed per visit. */
const HARE_AND_HOUNDS_RULES: EliminationRules<HareAndHoundsExt> = {
  startingLives: 1,
  initExt: (_seat, index) => {
    const role = index === 0 ? "HARE" : "HOUND";
    return { role, steps: 0, aim: ringNumber(role, 0), visits: 0 };
  },
  onDart: (thrower, _seats, dart) =>
    isHit(dart, thrower.ext.aim)
      ? [
          {
            participantRef: thrower.participantRef,
            ext: { ...thrower.ext, steps: thrower.ext.steps + 1 },
          },
        ]
      : [],
  onVisitClose: countVisitOnClose((ext) => ({
    ...ext,
    aim: ringNumber(ext.role, ext.steps),
  })),
  decidedWinner: winner,
};

/** Folds the whole fact log into Hare and Hounds' state via the Elimination kernel. */
export function foldHareAndHoundsState(
  facts: EngineFacts,
  config: Seated<HareAndHoundsSnapshot>,
): HareAndHoundsState {
  return foldEliminationRace(
    facts.turns,
    config.seats,
    HARE_AND_HOUNDS_RULES,
    (ext) => ({ number: ringNumber(ext.role, ext.steps) }),
  );
}

/**
 * Hare and Hounds' rules for the dart engine shell over one `SHARED` stage
 * (`hare-and-hounds.md`): up to three darts a visit, closed early by the
 * winning step.
 */
const hareAndHoundsSpec: DartGameSpec<
  Seated<HareAndHoundsSnapshot>,
  HareAndHoundsState
> = {
  rulesetVersionKey: "HARE_AND_HOUNDS_V1",
  ...ELIMINATION_VISIT_SPEC,
  fold: foldHareAndHoundsState,
  /** Only a hit on the thrower's aim moves it; the step after it may win. */
  wouldComplete: (state, observation) => {
    if (state.status !== "IN_PROGRESS") return false;
    const seat = activeSeatState(state);
    const other = state.seats.find((candidate) => candidate !== seat);
    if (!other || !isHit(observation, seat.aim)) return false;
    return wins(seat.role, seat.steps + 1, other.steps);
  },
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
