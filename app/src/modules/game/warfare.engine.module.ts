import type { SeatFact, Seated, WarfareSnapshot } from "@lib/types";
import { registerEngineFactory } from "./engine.registry";
import {
  dartGameEngineClass,
  dartGameEngineFactory,
} from "./dart-engine-shell.module";
import {
  ELIMINATION_VISIT_SPEC,
  foldEliminationRace,
} from "./elimination-kernel.module";
import type { DartGameSpec, EliminationRules } from "./interfaces";
import type {
  DartObservation,
  EliminationSeat,
  EngineFacts,
  WarfareExt,
  WarfareState,
} from "./types";

type Army = WarfareExt["army"];

/** The two armies, read off the board (`warfare.md` §How to play). */
export const ARMIES: Readonly<Record<Army, readonly number[]>> = {
  TOP: [20, 1, 18, 4, 13, 6, 10, 15, 2, 17],
  BOTTOM: [11, 14, 9, 12, 5, 3, 19, 7, 16, 8],
};

/** The army of seat `index`: the (first) PLAYER seat, else seat 0, holds `playerArmy`; the other seat holds the other half. */
function armyOf(
  seats: readonly SeatFact[],
  index: number,
  playerArmy: Army,
): Army {
  const playerIndex = Math.max(
    0,
    seats.findIndex((seat) => seat.participantTypeKey === "PLAYER"),
  );
  if (index === playerIndex) return playerArmy;
  return playerArmy === "TOP" ? "BOTTOM" : "TOP";
}

/** The seat whose live soldier `dart` hits, or null (a bull, a miss, an eliminated number). */
function soldierHit(
  seats: readonly EliminationSeat<WarfareExt>[],
  dart: DartObservation,
) {
  const n = dart.hitTargetNumber;
  if (dart.hitZoneKey === "MISS" || n === null) return null;
  return seats.find((seat) => seat.ext.alive.includes(n)) ?? null;
}

/**
 * One dart (`warfare.md` §Eliminating soldiers): a hit on a live soldier in
 * any ring eliminates it, the enemy's as a take, the thrower's own as
 * friendly fire; every dart counts as thrown.
 */
function warfareDart(
  thrower: EliminationSeat<WarfareExt>,
  seats: readonly EliminationSeat<WarfareExt>[],
  dart: DartObservation,
) {
  const ext = { ...thrower.ext, darts: thrower.ext.darts + 1 };
  const owner = soldierHit(seats, dart);
  const n = dart.hitTargetNumber;
  if (!owner || n === null)
    return [{ participantRef: thrower.participantRef, ext }];
  if (owner.participantRef === thrower.participantRef) {
    const alive = ext.alive.filter((soldier) => soldier !== n);
    return [
      {
        participantRef: thrower.participantRef,
        ext: { ...ext, alive, friendlyFire: ext.friendlyFire + 1 },
      },
    ];
  }
  return [
    {
      participantRef: owner.participantRef,
      ext: {
        ...owner.ext,
        alive: owner.ext.alive.filter((soldier) => soldier !== n),
      },
    },
    {
      participantRef: thrower.participantRef,
      ext: { ...ext, taken: ext.taken + 1 },
    },
  ];
}

/** Warfare V1 as Elimination rules: armies in `ext`; the seat whose army is emptied loses. */
function warfareRules(
  config: Seated<WarfareSnapshot>,
): EliminationRules<WarfareExt> {
  return {
    startingLives: 1,
    initExt: (_seat, index) => {
      const army = armyOf(config.seats, index, config.playerArmy);
      return {
        army,
        alive: [...ARMIES[army]],
        taken: 0,
        friendlyFire: 0,
        darts: 0,
      };
    },
    onDart: warfareDart,
    decidedWinner: (seats) => {
      const fallen = seats.find((seat) => seat.ext.alive.length === 0);
      return fallen
        ? (seats.find((seat) => seat !== fallen)?.sideKey ?? null)
        : null;
    },
  };
}

/** Folds the whole fact log into Warfare's state via the Elimination kernel. */
export function foldWarfareState(
  facts: EngineFacts,
  config: Seated<WarfareSnapshot>,
): WarfareState {
  return foldEliminationRace(
    facts.turns,
    config.seats,
    warfareRules(config),
    () => ({}),
  );
}

/**
 * Warfare's rules for the dart engine shell over one `SHARED` stage
 * (`warfare.md`): up to three darts a visit, closed early when an army falls.
 */
const warfareSpec: DartGameSpec<Seated<WarfareSnapshot>, WarfareState> = {
  rulesetVersionKey: "WARFARE_V1",
  ...ELIMINATION_VISIT_SPEC,
  fold: foldWarfareState,
  /** A dart ends the game when it takes an army's last soldier, enemy or own. */
  wouldComplete: (state, observation) => {
    if (state.status !== "IN_PROGRESS") return false;
    const n = observation.hitTargetNumber;
    if (observation.hitZoneKey === "MISS" || n === null) return false;
    return state.seats.some(
      (seat) => seat.alive.length === 1 && seat.alive[0] === n,
    );
  },
};

/** Warfare engine (Pattern 18), built by the dart engine shell on the Elimination kernel. */
export class WarfareEngine extends dartGameEngineClass(warfareSpec) {}

export const warfareEngineFactory = dartGameEngineFactory(
  warfareSpec,
  WarfareEngine,
);

registerEngineFactory(warfareEngineFactory);
