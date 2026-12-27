import { CASTLE_DEFAULTS } from "@lib/game/rulesets/default-settings";
import type { CastleEngineConfig, CastleV2Snapshot } from "@lib/types";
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
  CastleExt,
  CastleState,
  DartObservation,
  EliminationSeat,
  EngineFacts,
} from "./types";

/** A config's rules: V1 plays the defaults. */
export const castleRulesOf = (
  config: CastleEngineConfig,
): CastleV2Snapshot => ({ ...CASTLE_DEFAULTS, ...config });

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

const isBull = (dart: DartObservation): boolean =>
  dart.hitZoneKey === "OUTER_BULL" || dart.hitZoneKey === "INNER_BULL";

/**
 * One dart (`castle.md`): in the thrower's own number it builds, capped at
 * `full` bricks; in another seat's number it removes bricks from that castle,
 * floored at 0; either bull with a full castle crowns it; anywhere else
 * nothing changes. Lives never move: no seat is ever out.
 */
function castleDart(
  full: number,
  thrower: EliminationSeat<CastleExt>,
  seats: readonly EliminationSeat<CastleExt>[],
  dart: DartObservation,
) {
  if (isBull(dart) && thrower.ext.bricks === full)
    return [
      {
        participantRef: thrower.participantRef,
        ext: { ...thrower.ext, crowned: true },
      },
    ];
  const worth = castleBricks(dart);
  const owner = seats.find((seat) => seat.ext.number === dart.hitTargetNumber);
  if (worth === 0 || !owner) return [];
  if (owner.participantRef === thrower.participantRef) {
    const bricks = Math.min(full, owner.ext.bricks + worth);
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

/** Castle as Elimination rules: a seat's number from the snapshot, bricks in `ext`, the winner on a full castle, or on its bull when the config finishes there. */
function castleRules(config: CastleEngineConfig): EliminationRules<CastleExt> {
  const { bricks, finishOnBull } = castleRulesOf(config);
  return {
    startingLives: 1,
    initExt: (_seat, index) => ({
      number: config.seatNumbers[index],
      bricks: 0,
      built: 0,
      removed: 0,
      visits: 0,
      crowned: false,
    }),
    onDart: (thrower, seats, dart) => castleDart(bricks, thrower, seats, dart),
    onVisitClose: countVisitOnClose(),
    decidedWinner: (seats) =>
      seats.find((seat) =>
        finishOnBull ? seat.ext.crowned : seat.ext.bricks >= bricks,
      )?.sideKey ?? null,
  };
}

/** Folds the whole fact log into Castle's state via the Elimination kernel. */
export function foldCastleState(
  facts: EngineFacts,
  config: CastleEngineConfig,
): CastleState {
  return foldEliminationRace(
    facts.turns,
    config.seats,
    castleRules(config),
    () => ({}),
  );
}

/**
 * Which darts of the log's last visit changed a castle: one that landed in a
 * seat's number, or a bull that crowned a full castle. Empty with no turns.
 */
export function castleVisitHits(
  facts: EngineFacts,
  config: CastleEngineConfig,
): boolean[] {
  const last = facts.turns.at(-1);
  if (!last) return [];
  const { bricks, finishOnBull } = castleRulesOf(config);
  const { seats } = foldCastleState(
    { stages: facts.stages, turns: facts.turns.slice(0, -1) },
    config,
  );
  const thrower = seats.find((s) => s.participantRef === last.participantRef);
  let built = thrower?.bricks ?? 0;
  return last.darts.map((dart) => {
    if (isBull(dart)) return finishOnBull && built === bricks;
    const worth = castleBricks(dart);
    if (dart.hitTargetNumber === thrower?.number)
      built = Math.min(bricks, built + worth);
    return worth > 0 && config.seatNumbers.includes(dart.hitTargetNumber ?? 0);
  });
}

/**
 * Castle's rules for the dart engine shell over one `SHARED` stage
 * (`castle.md`): up to three darts a visit, closed early by the dart that wins.
 */
const castleSpec: DartGameSpec<CastleEngineConfig, CastleState> = {
  rulesetVersionKey: "CASTLE_V1",
  rulesetVersionKeys: ["CASTLE_V2"],
  ...ELIMINATION_VISIT_SPEC,
  fold: foldCastleState,
};

/** Castle engine (Pattern 18), built by the dart engine shell on the Elimination kernel. */
export class CastleEngine extends dartGameEngineClass(castleSpec) {}

export const castleEngineFactory = dartGameEngineFactory(
  castleSpec,
  CastleEngine,
);

registerEngineFactory(castleEngineFactory);
registerLaterVersions(castleSpec, CastleEngine);
