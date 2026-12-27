import { STEEPLECHASE_DEFAULTS } from "@lib/game/rulesets/default-settings";
import type {
  SteeplechaseEngineConfig,
  SteeplechaseV2Snapshot,
} from "@lib/types";
import { registerEngineFactory } from "./engine.registry";
import { endedRefusal } from "./turn-log.module";
import {
  dartGameEngineClass,
  dartGameEngineFactory,
  registerLaterVersions,
} from "./dart-engine-shell.module";
import { BULL_TARGET_NUMBER, numbersPath } from "./board-progression.module";
import { foldTrackSeats } from "./track-kernel.module";
import {
  advanceToEnd,
  closeOnHitOrAfter,
  noPoints,
  pathTarget,
} from "./track-policies";
import { nextSeatIn, perSeatRaceSpec } from "./seat-state.module";
import type { TrackRules } from "./interfaces";
import type {
  BoardTarget,
  DartObservation,
  DartZoneKey,
  EngineFacts,
  SteeplechaseSeatState,
  SteeplechaseState,
  TrackSeat,
  TurnFact,
} from "./types";

/** A config's rules: V1 plays the defaults. */
export const steeplechaseRulesOf = (
  config: SteeplechaseEngineConfig,
): SteeplechaseV2Snapshot => ({ ...STEEPLECHASE_DEFAULTS, ...config });

/** The course (`steeplechase.md` §Course): the board's clockwise order from 20, then the bull. */
export const STEEPLECHASE_COURSE: readonly number[] = [
  20,
  1,
  18,
  4,
  13,
  6,
  10,
  15,
  2,
  17,
  3,
  19,
  7,
  16,
  8,
  11,
  14,
  9,
  12,
  5,
  BULL_TARGET_NUMBER,
];

/** The fences on the course, cleared only by their treble, per number of them. */
const FENCES: Record<SteeplechaseV2Snapshot["fences"], readonly number[]> = {
  2: [13, 5],
  4: [13, 17, 8, 5],
  7: [13, 17, 8, 5, 6, 15, 19],
};

const DARTS_PER_VISIT = 3;
const PATH = numbersPath(STEEPLECHASE_COURSE);
const LAST_INDEX = PATH.length - 1;
const GAME_ENDED = endedRefusal("game has ended");

type SteeplechaseExt = { stalls: number; visits: number };

/** Whether `number` is a fence on the config's course. */
export const isSteeplechaseFence = (
  number: number,
  { fences }: Pick<SteeplechaseV2Snapshot, "fences">,
): boolean => FENCES[fences].includes(number);

/** The zones that clear `number`: the bull or bulls that finish, the treble on a fence, else the single or singles. */
export function clearingZones(
  number: number,
  rules: SteeplechaseV2Snapshot,
): readonly DartZoneKey[] {
  if (number === BULL_TARGET_NUMBER)
    return rules.finish === "EITHER_BULL"
      ? ["INNER_BULL", "OUTER_BULL"]
      : ["INNER_BULL"];
  if (isSteeplechaseFence(number, rules)) return ["TREBLE"];
  return rules.clearWith === "ANY_SINGLE"
    ? ["INNER_SINGLE", "OUTER_SINGLE"]
    : ["INNER_SINGLE"];
}

function targetNumber(target: BoardTarget): number {
  return target.kind === "NUMBER" ? target.number : BULL_TARGET_NUMBER;
}

/** Whether a dart clears `target`: it landed in a zone that clears it. */
export function isSteeplechaseClear(
  target: BoardTarget,
  observation: Pick<DartObservation, "hitTargetNumber" | "hitZoneKey">,
  rules: SteeplechaseV2Snapshot,
): boolean {
  const number = targetNumber(target);
  return (
    observation.hitTargetNumber === number &&
    clearingZones(number, rules).includes(observation.hitZoneKey)
  );
}

/** A clear moves on one (finishing past the bull) and resets the stalls; a blank visit adds one, and the last a number allows puts the seat out. */
function closeVisit(
  seat: TrackSeat<SteeplechaseExt>,
  visitsPerNumber: number,
): TrackSeat<SteeplechaseExt> {
  const visits = seat.ext.visits + 1;
  if (seat.hitsThisVisit > 0)
    return advanceToEnd<SteeplechaseExt>(LAST_INDEX)({
      ...seat,
      ext: { stalls: 0, visits },
    });
  const stalls = seat.ext.stalls + 1;
  const next = { ...seat, ext: { stalls, visits } };
  return stalls >= visitsPerNumber ? { ...next, status: "OUT" as const } : next;
}

/** Steeplechase on the Track kernel: one target per seat, no points, a visit closes on its clearing dart or third dart. */
const trackRules = (
  rules: SteeplechaseV2Snapshot,
): TrackRules<SteeplechaseExt> => ({
  doneMessage: GAME_ENDED,
  target: pathTarget(PATH),
  hit: (target, dart) => isSteeplechaseClear(target, dart, rules),
  points: noPoints,
  visitOpen: closeOnHitOrAfter(DARTS_PER_VISIT),
  onVisitClose: (seat) => closeVisit(seat, rules.visitsPerNumber),
});

const SEAT_STATUS = {
  IN_PROGRESS: "IN_PROGRESS",
  DONE: "FINISHED",
  OUT: "OUT",
} as const;

function toSeatState(
  seat: TrackSeat<SteeplechaseExt>,
  outOrder: number | null,
): SteeplechaseSeatState {
  const position = Math.min(seat.targetIndex, LAST_INDEX);
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    position,
    target: STEEPLECHASE_COURSE[position],
    cleared: seat.status === "DONE" ? PATH.length : seat.targetIndex,
    stalls: seat.ext.stalls,
    visits: seat.ext.visits,
    dartsInVisit: seat.dartsThisVisit,
    status: SEAT_STATUS[seat.status],
    outOrder,
  };
}

/** Each seat's turn index of its last visit, for ordering seats that went out. */
function lastTurnIndex(participantRef: string, turns: readonly TurnFact[]) {
  return turns.findLastIndex((turn) => turn.participantRef === participantRef);
}

/**
 * Ranks seats furthest first: a finisher, then by course position; at equal
 * position a seat still in before one that is out, and of two out the later.
 * Returns the seats in order; equal still-in positions keep seat order.
 */
export function rankSteeplechaseSeats<
  T extends Pick<SteeplechaseSeatState, "status" | "cleared" | "outOrder">,
>(seats: readonly T[]): T[] {
  const key = (seat: T) => [
    seat.status === "FINISHED" ? 1 : 0,
    seat.cleared,
    seat.status === "OUT" ? 0 : 1,
    seat.outOrder ?? 0,
  ];
  return [...seats].sort((a, b) => {
    const [ka, kb] = [key(a), key(b)];
    const diff = ka.findIndex((value, index) => value !== kb[index]);
    return diff === -1 ? 0 : kb[diff] - ka[diff];
  });
}

function outcomeOf(
  seats: readonly SteeplechaseSeatState[],
): Pick<SteeplechaseState, "status" | "winningSideKey"> {
  const finisher = seats.find((seat) => seat.status === "FINISHED");
  if (finisher) return { status: "COMPLETE", winningSideKey: finisher.sideKey };
  if (seats.every((seat) => seat.status === "OUT"))
    return {
      status: "COMPLETE",
      winningSideKey: rankSteeplechaseSeats(seats)[0].sideKey,
    };
  return { status: "IN_PROGRESS", winningSideKey: null };
}

/** Whose throw it is: the open visit's seat, else the next seat still in after the last thrower. */
function activeRef(
  turns: readonly TurnFact[],
  seats: readonly SteeplechaseSeatState[],
): string {
  const last = turns.at(-1);
  if (!last) return seats[0].participantRef;
  if (last.completedAt === null) return last.participantRef;
  return nextSeatIn(
    seats.map((seat) => seat.participantRef),
    last.participantRef,
    (ref) =>
      seats.find((seat) => seat.participantRef === ref)?.status ===
      "IN_PROGRESS",
  ).ref;
}

/**
 * Folds the fact log: every seat runs its own copy of the course on the Track
 * kernel; play passes over seats that are out. The first seat to clear the
 * finish wins at once; if every seat goes out, the furthest wins.
 */
export function foldSteeplechaseState(
  facts: EngineFacts,
  config: SteeplechaseEngineConfig,
): SteeplechaseState {
  const seats = foldTrackSeats(
    facts.turns,
    config.seats,
    () => ({ stalls: 0, visits: 0 }),
    trackRules(steeplechaseRulesOf(config)),
  ).map((seat) =>
    toSeatState(
      seat,
      seat.status === "OUT"
        ? lastTurnIndex(seat.participantRef, facts.turns)
        : null,
    ),
  );
  return {
    activeParticipantRef: activeRef(facts.turns, seats),
    ...outcomeOf(seats),
    seats,
  };
}

/** Steeplechase's rules for the dart engine shell: per-seat stages, no stored intent (the target is the seat's position). */
const steeplechaseSpec = perSeatRaceSpec({
  rulesetVersionKey: "STEEPLECHASE_V1",
  rulesetVersionKeys: ["STEEPLECHASE_V2"],
  fold: foldSteeplechaseState,
});

/** Steeplechase (Pattern 18) on the Track kernel, built by the dart engine shell. */
export class SteeplechaseEngine extends dartGameEngineClass(steeplechaseSpec) {}

export const steeplechaseEngineFactory = dartGameEngineFactory(
  steeplechaseSpec,
  SteeplechaseEngine,
);

registerEngineFactory(steeplechaseEngineFactory);
registerLaterVersions(steeplechaseSpec, SteeplechaseEngine);
