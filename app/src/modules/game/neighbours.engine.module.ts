import { NEIGHBOURS_DEFAULTS } from "@lib/game/rulesets/default-settings";
import type { NeighboursEngineConfig } from "@lib/types";
import { BOARD_ORDER } from "./board-progression.module";
import {
  dartGameEngineClass,
  dartGameEngineFactory,
  registerLaterVersions,
} from "./dart-engine-shell.module";
import { dartWalkSpec, walkDarts } from "./dart-walk.module";
import { registerEngineFactory } from "./engine.registry";
import type {
  DartObservation,
  EngineFacts,
  NeighboursSeatState,
  NeighboursSpecialTarget,
  NeighboursState,
} from "./types";

/** Throws a visit starts with (`neighbours.md` §Visit). */
const DARTS_PER_VISIT = 3;

/** Whether a bull adds throws to its visit: V1 plays the defaults. */
const bullsAddThrows = (config: NeighboursEngineConfig): boolean =>
  ({ ...NEIGHBOURS_DEFAULTS, ...config }).bulls === "EXTRA_THROWS";

/** Targets on a full scorecard: 1-20, Red Bull, Green Bull and Triple 20 (§Objective). */
export const NEIGHBOURS_TARGETS = 23;

/** A number's two neighbours on the board, anticlockwise first. */
export function neighboursOf(number: number): [number, number] {
  const at = BOARD_ORDER.indexOf(number);
  return [BOARD_ORDER[(at + 19) % 20], BOARD_ORDER[(at + 1) % 20]];
}

/** Targets a seat has marked, out of 23. */
export const targetsMarked = (seat: NeighboursSeatState): number =>
  seat.numbers.length + seat.specials.length;

/** Whether a number 1-20 is still open on a seat's card. */
export const isOpen = (seat: NeighboursSeatState, number: number): boolean =>
  !seat.numbers.includes(number);

/** Numbers 1-20 still open on a seat's card, in numeric order. */
export const openNumbers = (seat: NeighboursSeatState): number[] =>
  Array.from({ length: 20 }, (_, i) => i + 1).filter((n) => isOpen(seat, n));

/** The bull a dart hit and its pay: the target, extra throws and picks (§Each dart). */
const BULLS: Partial<
  Record<
    DartObservation["hitZoneKey"],
    { target: NeighboursSpecialTarget; extra: number; picks: number }
  >
> = {
  INNER_BULL: { target: "RED_BULL", extra: 2, picks: 2 },
  OUTER_BULL: { target: "GREEN_BULL", extra: 1, picks: 1 },
};

/**
 * The choice a dart leaves the player, before any pick: the numbers it may
 * pick from and how many. A Double of an open number picks one open
 * neighbour; a bull picks open numbers from 1-20. Null when the dart offers
 * no pick (§Each dart).
 */
export function pickChoice(
  seat: NeighboursSeatState,
  dart: Pick<DartObservation, "hitTargetNumber" | "hitZoneKey">,
): { options: number[]; count: number } | null {
  const bull = BULLS[dart.hitZoneKey];
  if (bull) return { options: openNumbers(seat), count: bull.picks };
  const number = dart.hitTargetNumber;
  if (dart.hitZoneKey !== "DOUBLE" || number === null || !isOpen(seat, number))
    return null;
  return {
    options: neighboursOf(number).filter((n) => isOpen(seat, n)),
    count: 1,
  };
}

/** Whether the player must choose: more options than picks. */
export const needsPick = (
  choice: { options: number[]; count: number } | null,
): boolean => choice !== null && choice.options.length > choice.count;

/** The numbers a dart's picks mark: the valid stored picks, then every option when the options do not outnumber the picks left. */
function pickedNumbers(
  choice: { options: number[]; count: number } | null,
  picks: readonly number[],
): number[] {
  if (!choice) return [];
  const valid = [...new Set(picks)]
    .filter((n) => choice.options.includes(n))
    .slice(0, choice.count);
  const rest = choice.options.filter((n) => !valid.includes(n));
  return rest.length <= choice.count - valid.length
    ? [...valid, ...rest]
    : valid;
}

const mark = (seat: NeighboursSeatState, number: number): void => {
  if (isOpen(seat, number)) seat.numbers.push(number);
};

const markSpecial = (
  seat: NeighboursSeatState,
  target: NeighboursSpecialTarget,
): void => {
  if (!seat.specials.includes(target)) seat.specials.push(target);
};

/** The marks a number hit makes: a Single marks it, a Double also marks the picked neighbour, a Triple marks both open neighbours; Triple 20 also satisfies its own target. A marked number confers nothing. */
function markNumber(seat: NeighboursSeatState, dart: DartObservation): void {
  const number = dart.hitTargetNumber;
  if (number === null || number > 20) return;
  if (dart.hitZoneKey === "TREBLE" && number === 20)
    markSpecial(seat, "TRIPLE_20");
  if (!isOpen(seat, number)) return;
  const picked = pickedNumbers(pickChoice(seat, dart), dart.picks ?? []);
  mark(seat, number);
  picked.forEach((n) => mark(seat, n));
  if (dart.hitZoneKey === "TREBLE")
    neighboursOf(number).forEach((n) => mark(seat, n));
}

/** Marks one dart's targets on a seat's card and returns the extra throws a bull is worth; counts the dart. */
function scoreDart(seat: NeighboursSeatState, dart: DartObservation): number {
  seat.darts += 1;
  const bull = BULLS[dart.hitZoneKey];
  if (!bull) {
    markNumber(seat, dart);
    seat.numbers.sort((a, b) => a - b);
    return 0;
  }
  const picked = pickedNumbers(pickChoice(seat, dart), dart.picks ?? []);
  markSpecial(seat, bull.target);
  picked.forEach((n) => mark(seat, n));
  seat.numbers.sort((a, b) => a - b);
  return bull.extra;
}

/** For each of a visit's darts in order, whether it marked anything on the card it started from (the preview's hit or miss). */
export function neighboursMarkingDarts(
  seat: NeighboursSeatState,
  darts: readonly DartObservation[],
): boolean[] {
  const card = structuredClone(seat);
  return darts.map((dart) => {
    const before = targetsMarked(card);
    scoreDart(card, dart);
    return targetsMarked(card) > before;
  });
}

/** One dart: marks on the thrower's card; with `addThrows` a bull adds throws to the visit; the 23rd target ends the game at once; the visit passes once its throws are used. */
function applyDart(
  state: NeighboursState,
  dart: DartObservation,
  addThrows: boolean,
): void {
  const seat = state.seats[state.thrower];
  const extra = scoreDart(seat, dart);
  if (addThrows) state.visitThrows += extra;
  if (targetsMarked(seat) === NEIGHBOURS_TARGETS) {
    seat.won = true;
    state.status = "COMPLETE";
    state.winningSideKey = seat.sideKey;
    return;
  }
  state.visitDarts += 1;
  if (state.visitDarts < state.visitThrows) return;
  state.visitDarts = 0;
  state.visitThrows = DARTS_PER_VISIT;
  state.thrower = (state.thrower + 1) % state.seats.length;
}

const freshSeat = (
  seat: NeighboursEngineConfig["seats"][number],
): NeighboursSeatState => ({
  participantRef: seat.participantRef,
  sideKey: seat.sideKey,
  won: false,
  numbers: [],
  specials: [],
  darts: 0,
});

/** Folds the fact log into Neighbours's state: every dart in throw order, the seats taking visits in setup order from seat 1. */
export function foldNeighboursState(
  facts: EngineFacts,
  config: NeighboursEngineConfig,
): NeighboursState {
  const addThrows = bullsAddThrows(config);
  return walkDarts<NeighboursState>(
    {
      activeParticipantRef: "",
      status: "IN_PROGRESS",
      winningSideKey: null,
      thrower: 0,
      visitDarts: 0,
      visitThrows: DARTS_PER_VISIT,
      seats: config.seats.map(freshSeat),
    },
    facts,
    (state, dart) => applyDart(state, dart, addThrows),
    (each) => each.thrower,
  );
}

/**
 * Neighbours's rules for the dart engine shell (`neighbours.md`): the shared
 * dart walk over one `SHARED` stage, free aim (no intent stored); a visit is
 * three throws plus bull extras, a dart's picks ride on it, and the game ends
 * on the 23rd target.
 */
const neighboursSpec = dartWalkSpec<NeighboursEngineConfig, NeighboursState>({
  rulesetVersionKey: "NEIGHBOURS_V1",
  rulesetVersionKeys: ["NEIGHBOURS_V2"],
  fold: foldNeighboursState,
});

/** Neighbours engine (Pattern 18), hand-written on the dart engine shell. */
export class NeighboursEngine extends dartGameEngineClass(neighboursSpec) {}

export const neighboursEngineFactory = dartGameEngineFactory(
  neighboursSpec,
  NeighboursEngine,
);

registerEngineFactory(neighboursEngineFactory);
registerLaterVersions(neighboursSpec, NeighboursEngine);
