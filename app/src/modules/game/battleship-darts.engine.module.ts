import { BATTLESHIP_DARTS_DEFAULTS } from "@lib/game/rulesets/default-settings";
import type { BattleshipDartsEngineConfig } from "@lib/types";
import {
  dartGameEngineClass,
  dartGameEngineFactory,
  registerLaterVersions,
} from "./dart-engine-shell.module";
import { dartWalkSpec, walkDarts } from "./dart-walk.module";
import { registerEngineFactory } from "./engine.registry";
import type {
  BattleshipDartsSeatState,
  BattleshipDartsState,
  BattleshipShipKey,
  DartDeclarationKey,
  DartObservation,
  EngineFacts,
} from "./types";

/** Darts a seat throws each visit (`battleship-darts.md` §Visit). */
const DARTS_PER_VISIT = 3;

type FleetEntry = {
  ship: BattleshipShipKey;
  label: string;
  count: number;
  segments: number;
};

const fleetEntry = (
  ship: BattleshipShipKey,
  label: string,
  count: number,
  segments: number,
): FleetEntry => ({ ship, label, count, segments });

/** The full fleet: each ship type, how many of it, and its segments (§The fleet). */
const FULL_FLEET: readonly FleetEntry[] = [
  fleetEntry("AIRCRAFT_CARRIER", "Carrier", 1, 5),
  fleetEntry("FRIGATE", "Frigate", 1, 4),
  fleetEntry("CRUISER", "Cruiser", 1, 3),
  fleetEntry("DESTROYER", "Destroyer", 2, 2),
  fleetEntry("SUBMARINE", "Submarine", 3, 1),
];

/** The small fleet: the full one without the Carrier and one Destroyer. */
const SMALL_FLEET: readonly FleetEntry[] = [
  fleetEntry("FRIGATE", "Frigate", 1, 4),
  fleetEntry("CRUISER", "Cruiser", 1, 3),
  fleetEntry("DESTROYER", "Destroyer", 1, 2),
  fleetEntry("SUBMARINE", "Submarine", 3, 1),
];

/** The fleet each seat drew; V1 plays the full one. */
export const battleshipFleetOf = (config: object): readonly FleetEntry[] =>
  ({ ...BATTLESHIP_DARTS_DEFAULTS, ...config }).fleet === "SMALL"
    ? SMALL_FLEET
    : FULL_FLEET;

/** Ships in `fleet`: sinking all of them wins (§Ends when). */
export const shipsIn = (fleet: readonly FleetEntry[]): number =>
  fleet.reduce((total, each) => total + each.count, 0);

type Dart = Pick<DartObservation, "hitZoneKey" | "declaredResultKey">;

/** Whether a dart could hit a ship: the bulls and a dart off the board are always a miss (§Visit). */
export const onTheGrid = (dart: Pick<DartObservation, "hitZoneKey">): boolean =>
  dart.hitZoneKey !== "MISS" &&
  dart.hitZoneKey !== "OUTER_BULL" &&
  dart.hitZoneKey !== "INNER_BULL";

/** A declaration read apart: hit or sunk, and on which ship; null for a miss. */
export function readDeclaration(
  key: DartDeclarationKey | null | undefined,
): { sunk: boolean; ship: BattleshipShipKey } | null {
  if (!key || key === "MISS") return null;
  const sunk = key.startsWith("SUNK_");
  return { sunk, ship: key.slice(sunk ? 5 : 4) as BattleshipShipKey };
}

/** How many of a ship type are still afloat in the fleet a seat attacks; none of a type the fleet lacks. */
export const shipsAfloat = (
  seat: BattleshipDartsSeatState,
  ship: BattleshipShipKey,
  fleet: readonly FleetEntry[],
): number =>
  (fleet.find((each) => each.ship === ship)?.count ?? 0) -
  seat.sunkByShip[ship];

const freshSeat = (
  seat: BattleshipDartsEngineConfig["seats"][number],
): BattleshipDartsSeatState => ({
  participantRef: seat.participantRef,
  sideKey: seat.sideKey,
  won: false,
  sunk: 0,
  sunkByShip: {
    AIRCRAFT_CARRIER: 0,
    FRIGATE: 0,
    CRUISER: 0,
    DESTROYER: 0,
    SUBMARINE: 0,
  },
  hits: 0,
  darts: 0,
});

/** Applies the defender's declaration to the thrower: a hit counts, a sink also sinks the ship; a call on a ship already all sunk, or a dart off the grid, counts as a miss. */
function declare(
  seat: BattleshipDartsSeatState,
  dart: Dart,
  fleet: readonly FleetEntry[],
): void {
  const call = onTheGrid(dart) ? readDeclaration(dart.declaredResultKey) : null;
  if (!call || shipsAfloat(seat, call.ship, fleet) === 0) return;
  seat.hits += 1;
  if (!call.sunk) return;
  seat.sunkByShip[call.ship] += 1;
  seat.sunk += 1;
}

/** One dart: the declaration scores for the thrower; the last sink ends the game at once, the third dart passes the visit. */
function applyDart(
  state: BattleshipDartsState,
  dart: Dart,
  fleet: readonly FleetEntry[],
): void {
  const seat = state.seats[state.thrower];
  seat.darts += 1;
  declare(seat, dart, fleet);
  if (seat.sunk === shipsIn(fleet)) {
    seat.won = true;
    state.status = "COMPLETE";
    state.winningSideKey = seat.sideKey;
    return;
  }
  state.visitDarts += 1;
  if (state.visitDarts < DARTS_PER_VISIT) return;
  state.visitDarts = 0;
  state.thrower = 1 - state.thrower;
}

/** The open game's status fields, before any dart. */
const OPEN_GAME = {
  activeParticipantRef: "",
  status: "IN_PROGRESS",
  winningSideKey: null,
} as const;

/** Folds the fact log into Battleship Darts's state: every dart in throw order, the seats alternating visits from seat 1. */
export function foldBattleshipDartsState(
  facts: EngineFacts,
  config: BattleshipDartsEngineConfig,
): BattleshipDartsState {
  const fleet = battleshipFleetOf(config);
  const seats = config.seats.map(freshSeat);
  return walkDarts<BattleshipDartsState>(
    { seats, thrower: 0, visitDarts: 0, ...OPEN_GAME },
    facts,
    (state, dart) => applyDart(state, dart, fleet),
    (each) => each.thrower,
  );
}

/**
 * Battleship Darts's rules for the dart engine shell
 * (`battleship-darts.md`): the shared dart walk over one `SHARED` stage, free
 * aim (no intent stored); a visit is three darts, each carrying the
 * defender's declared result, and the game ends on the last sink.
 */
const battleshipDartsSpec = dartWalkSpec<
  BattleshipDartsEngineConfig,
  BattleshipDartsState
>({
  fold: foldBattleshipDartsState,
  rulesetVersionKey: "BATTLESHIP_DARTS_V1",
  rulesetVersionKeys: ["BATTLESHIP_DARTS_V2"],
});

/** Battleship Darts engine (Pattern 18), hand-written on the dart engine shell. */
export class BattleshipDartsEngine extends dartGameEngineClass(
  battleshipDartsSpec,
) {}

export const battleshipDartsEngineFactory = dartGameEngineFactory(
  battleshipDartsSpec,
  BattleshipDartsEngine,
);

registerEngineFactory(battleshipDartsEngineFactory);
registerLaterVersions(battleshipDartsSpec, BattleshipDartsEngine);
