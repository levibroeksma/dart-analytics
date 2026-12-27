import { WARFARE_DEFAULTS } from "@lib/game/rulesets/default-settings";
import type {
  SeatFact,
  WarfareEngineConfig,
  WarfareV2Snapshot,
} from "@lib/types";
import { registerEngineFactory } from "./engine.registry";
import {
  dartGameEngineClass,
  dartGameEngineFactory,
  registerLaterVersions,
} from "./dart-engine-shell.module";
import {
  ELIMINATION_VISIT_SPEC,
  foldEliminationRace,
} from "./elimination-kernel.module";
import { NUMBER_RING_MARKS } from "./marks-close.module";
import type { DartGameSpec, EliminationRules } from "./interfaces";
import type {
  DartObservation,
  EliminationSeat,
  EngineFacts,
  WarfareExt,
  WarfareState,
} from "./types";

/** A config's rules: V1 plays the defaults. */
export const warfareRulesOf = (
  config: WarfareEngineConfig,
): WarfareV2Snapshot => ({ ...WARFARE_DEFAULTS, ...config });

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

/** The lives a dart takes under `rules`: none off the counting rings, else one with a one-life army, or its ring's worth (single 1, double 2, treble 3). */
export function warfareHit(
  dart: Pick<DartObservation, "hitZoneKey">,
  { lives, hits }: Pick<WarfareV2Snapshot, "lives" | "hits">,
): number {
  const worth = NUMBER_RING_MARKS[dart.hitZoneKey] ?? 0;
  if (hits === "DOUBLE_TREBLE" && worth < 2) return 0;
  return lives === 1 ? Math.min(1, worth) : worth;
}

/** An army after `taken` lives come off soldier `n`; at zero the soldier falls. */
function wound(ext: WarfareExt, n: number, taken: number): WarfareExt {
  const left = ext.lives[n] - taken;
  return {
    ...ext,
    lives: { ...ext.lives, [n]: Math.max(0, left) },
    alive: left > 0 ? ext.alive : ext.alive.filter((soldier) => soldier !== n),
  };
}

/**
 * One dart (`warfare.md` §Eliminating soldiers): a counting hit on a live
 * soldier takes its lives; a fallen enemy is a take, a fallen soldier of the
 * thrower's own friendly fire. Every dart counts as thrown.
 */
function warfareDart(
  rules: WarfareV2Snapshot,
  thrower: EliminationSeat<WarfareExt>,
  seats: readonly EliminationSeat<WarfareExt>[],
  dart: DartObservation,
) {
  const ext = { ...thrower.ext, darts: thrower.ext.darts + 1 };
  const n = dart.hitTargetNumber ?? 0;
  const taken = warfareHit(dart, rules);
  const owner = seats.find((seat) => seat.ext.alive.includes(n));
  if (!owner || taken === 0)
    return [{ participantRef: thrower.participantRef, ext }];
  const own = owner.participantRef === thrower.participantRef;
  const army = wound(own ? ext : owner.ext, n, taken);
  const fallen = army.alive.includes(n) ? 0 : 1;
  if (own) {
    const friendlyFire = ext.friendlyFire + fallen;
    return [
      { participantRef: owner.participantRef, ext: { ...army, friendlyFire } },
    ];
  }
  return [
    { participantRef: owner.participantRef, ext: army },
    {
      participantRef: thrower.participantRef,
      ext: { ...ext, taken: ext.taken + fallen },
    },
  ];
}

/** Warfare as Elimination rules: armies in `ext`; the seat whose army is emptied loses. */
function warfareRules(
  config: WarfareEngineConfig,
): EliminationRules<WarfareExt> {
  const rules = warfareRulesOf(config);
  return {
    startingLives: 1,
    initExt: (_seat, index) => {
      const army = armyOf(config.seats, index, config.playerArmy);
      return {
        army,
        alive: [...ARMIES[army]],
        lives: Object.fromEntries(
          ARMIES[army].map((soldier) => [soldier, rules.lives]),
        ),
        taken: 0,
        friendlyFire: 0,
        darts: 0,
      };
    },
    onDart: (thrower, seats, dart) => warfareDart(rules, thrower, seats, dart),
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
  config: WarfareEngineConfig,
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
const warfareSpec: DartGameSpec<WarfareEngineConfig, WarfareState> = {
  rulesetVersionKey: "WARFARE_V1",
  rulesetVersionKeys: ["WARFARE_V2"],
  ...ELIMINATION_VISIT_SPEC,
  fold: foldWarfareState,
};

/** Warfare engine (Pattern 18), built by the dart engine shell on the Elimination kernel. */
export class WarfareEngine extends dartGameEngineClass(warfareSpec) {}

export const warfareEngineFactory = dartGameEngineFactory(
  warfareSpec,
  WarfareEngine,
);

registerEngineFactory(warfareEngineFactory);
registerLaterVersions(warfareSpec, WarfareEngine);
