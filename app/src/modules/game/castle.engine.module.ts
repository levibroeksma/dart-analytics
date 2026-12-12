import type { CastleSnapshot, Seated } from "@lib/types";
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
  CastleExt,
  CastleState,
  DartObservation,
  EliminationSeat,
  EngineFacts,
} from "./types";

/** The bricks a castle holds at most; the first seat to reach them wins. */
export const CASTLE_BRICKS = 15;

/** Bricks a dart is worth by ring: single 1, double 2, treble 3; bulls and misses 0. */
export function castleBricks(dart: DartObservation): number {
  switch (dart.hitZoneKey) {
    case "INNER_SINGLE":
    case "OUTER_SINGLE":
      return 1;
    case "DOUBLE":
      return 2;
    case "TREBLE":
      return 3;
    default:
      return 0;
  }
}

/**
 * One dart (`castle.md`): in the thrower's own number it builds, capped at 15;
 * in another seat's number it removes bricks from that castle, floored at 0;
 * anywhere else nothing changes. Lives never move: no seat is ever out.
 */
function castleDart(
  thrower: EliminationSeat<CastleExt>,
  seats: readonly EliminationSeat<CastleExt>[],
  dart: DartObservation,
) {
  const worth = castleBricks(dart);
  const owner = seats.find((seat) => seat.ext.number === dart.hitTargetNumber);
  if (worth === 0 || !owner) return [];
  if (owner.participantRef === thrower.participantRef) {
    const bricks = Math.min(CASTLE_BRICKS, owner.ext.bricks + worth);
    const built = owner.ext.built + bricks - owner.ext.bricks;
    return [
      {
        participantRef: owner.participantRef,
        ext: { ...owner.ext, bricks, built },
      },
    ];
  }
  const bricks = Math.max(0, owner.ext.bricks - worth);
  const taken = owner.ext.bricks - bricks;
  return [
    { participantRef: owner.participantRef, ext: { ...owner.ext, bricks } },
    {
      participantRef: thrower.participantRef,
      ext: { ...thrower.ext, removed: thrower.ext.removed + taken },
    },
  ];
}

/** Castle V1 as Elimination rules: a seat's number from the snapshot, bricks in `ext`, the winner on 15. */
function castleRules(config: CastleSnapshot): EliminationRules<CastleExt> {
  return {
    startingLives: 1,
    initExt: (_seat, index) => ({
      number: config.seatNumbers[index],
      bricks: 0,
      built: 0,
      removed: 0,
      visits: 0,
    }),
    onDart: castleDart,
    onVisitClose: countVisitOnClose(),
    decidedWinner: (seats) =>
      seats.find((seat) => seat.ext.bricks >= CASTLE_BRICKS)?.sideKey ?? null,
  };
}

/** Folds the whole fact log into Castle's state via the Elimination kernel. */
export function foldCastleState(
  facts: EngineFacts,
  config: Seated<CastleSnapshot>,
): CastleState {
  return foldEliminationRace(
    facts.turns,
    config.seats,
    castleRules(config),
    () => ({}),
  );
}

/**
 * Castle's rules for the dart engine shell over one `SHARED` stage
 * (`castle.md`): up to three darts a visit, closed early by the 15th brick.
 */
const castleSpec: DartGameSpec<Seated<CastleSnapshot>, CastleState> = {
  rulesetVersionKey: "CASTLE_V1",
  ...ELIMINATION_VISIT_SPEC,
  fold: foldCastleState,
  /** Only the thrower's own number can complete its castle. */
  wouldComplete: (state, observation) => {
    if (state.status !== "IN_PROGRESS") return false;
    const seat = activeSeatState(state);
    return (
      seat.number === observation.hitTargetNumber &&
      seat.bricks + castleBricks(observation) >= CASTLE_BRICKS
    );
  },
};

/** Castle engine (Pattern 18), built by the dart engine shell on the Elimination kernel. */
export class CastleEngine extends dartGameEngineClass(castleSpec) {}

export const castleEngineFactory = dartGameEngineFactory(
  castleSpec,
  CastleEngine,
);

registerEngineFactory(castleEngineFactory);
