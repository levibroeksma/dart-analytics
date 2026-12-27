import { MULLIGAN_DEFAULTS } from "@lib/game/rulesets/default-settings";
import type {
  MulliganEngineConfig,
  MulliganV2Snapshot,
  SeatFact,
} from "@lib/types";
import { registerEngineFactory } from "./engine.registry";
import {
  dartGameEngineClass,
  dartGameEngineFactory,
  registerLaterVersions,
} from "./dart-engine-shell.module";
import { BULL_TARGET_NUMBER } from "./board-progression.module";
import { activeSeat } from "./seat-rota.module";
import { foldSeatStates, perSeatRaceSpec } from "./seat-state.module";
import type {
  DartObservation,
  EngineFacts,
  MulliganSeatState,
  MulliganState,
} from "./types";

/** A config's rules: V1 plays the defaults. */
export const mulliganRulesOf = (
  config: MulliganEngineConfig,
): MulliganV2Snapshot => ({ ...MULLIGAN_DEFAULTS, ...config });

const DARTS_PER_VISIT = 3;

/** Whether a dart is a mark on `target`: the treble of a number, or its double too when `marksWith` counts it; either bull on the bull (25). */
export function isMulliganMark(
  target: number,
  dart: DartObservation,
  marksWith: MulliganV2Snapshot["marksWith"],
): boolean {
  if (target === BULL_TARGET_NUMBER)
    return dart.hitZoneKey === "OUTER_BULL" || dart.hitZoneKey === "INNER_BULL";
  if (dart.hitTargetNumber !== target) return false;
  return (
    dart.hitZoneKey === "TREBLE" ||
    (dart.hitZoneKey === "DOUBLE" && marksWith === "DOUBLE_OR_TREBLE")
  );
}

/**
 * `seat` with its place read off `numberMarks`: the numbers closed, the target
 * (the first open number as listed, null for any open number, 25 once all six
 * are closed) and the marks on it, or on the furthest open number in any order.
 */
function placed(
  seat: MulliganSeatState,
  { numbers, marksToClose, order }: MulliganV2Snapshot,
): MulliganSeatState {
  const open = seat.numberMarks.filter((marks) => marks < marksToClose);
  const closed = numbers.length - open.length;
  const listed = order === "LISTED";
  const next = numbers[seat.numberMarks.findIndex((m) => m < marksToClose)];
  return {
    ...seat,
    position: closed,
    closed,
    target: open.length === 0 ? BULL_TARGET_NUMBER : listed ? next : null,
    marks: listed ? (open[0] ?? 0) : Math.max(0, ...open),
  };
}

const freshSeat = (
  seat: SeatFact,
  rules: MulliganV2Snapshot,
): MulliganSeatState =>
  placed(
    {
      participantRef: seat.participantRef,
      sideKey: seat.sideKey,
      position: 0,
      target: null,
      closed: 0,
      marks: 0,
      numberMarks: rules.numbers.map(() => 0),
      marksToClose: rules.marksToClose,
      darts: 0,
      hits: 0,
      dartsInVisit: 0,
      status: "IN_PROGRESS",
    },
    rules,
  );

/** The number a dart marks: the seat's target, or in any order the open number it lands on; null when it marks nothing. */
function markedNumber(
  seat: MulliganSeatState,
  dart: DartObservation,
  rules: MulliganV2Snapshot,
): number | null {
  const at = rules.numbers.indexOf(dart.hitTargetNumber ?? 0);
  const open = at >= 0 && seat.numberMarks[at] < rules.marksToClose;
  const target = seat.target ?? (open ? rules.numbers[at] : null);
  return target !== null && isMulliganMark(target, dart, rules.marksWith)
    ? target
    : null;
}

/**
 * One dart: counted as thrown; a mark on the bull finishes the seat, a mark on
 * a number counts toward closing it, and the next dart can already mark
 * another.
 */
function applyMulliganDart(
  seat: MulliganSeatState,
  dart: DartObservation,
  rules: MulliganV2Snapshot,
): MulliganSeatState {
  if (seat.status === "FINISHED") return seat;
  const darts = seat.darts + 1;
  const dartsInVisit = (seat.dartsInVisit + 1) % DARTS_PER_VISIT;
  const number = markedNumber(seat, dart, rules);
  if (number === null) return { ...seat, darts, dartsInVisit };
  const hits = seat.hits + 1;
  if (number === BULL_TARGET_NUMBER)
    return { ...seat, darts, hits, dartsInVisit: 0, status: "FINISHED" };
  const numberMarks = seat.numberMarks.map((marks, index) =>
    rules.numbers[index] === number ? marks + 1 : marks,
  );
  return placed({ ...seat, darts, hits, dartsInVisit, numberMarks }, rules);
}

/**
 * Ranks seats furthest first: the finisher, then numbers closed, then marks
 * on the current number. Equal seats keep seat order.
 */
export function rankMulliganSeats<
  T extends Pick<MulliganSeatState, "status" | "closed" | "marks">,
>(seats: readonly T[]): T[] {
  const key = (seat: T) =>
    (seat.status === "FINISHED" ? 1000 : 0) + seat.closed * 10 + seat.marks;
  return [...seats].sort((a, b) => key(b) - key(a));
}

/**
 * Folds the fact log: every seat walks the same configured list from its own
 * darts, seat 1 first, in turn. The first seat to hit the bull with all six
 * numbers closed wins at once.
 */
export function foldMulliganState(
  facts: EngineFacts,
  config: MulliganEngineConfig,
): MulliganState {
  const rules = mulliganRulesOf(config);
  const seats = foldSeatStates(
    facts.turns,
    config.seats,
    (seat) => freshSeat(seat, rules),
    (seat, dart) => applyMulliganDart(seat, dart, rules),
  );
  const finisher = seats.find((seat) => seat.status === "FINISHED");
  return {
    activeParticipantRef: activeSeat(facts, config.seats, "PER_SEAT")
      .participantRef,
    status: finisher ? "COMPLETE" : "IN_PROGRESS",
    winningSideKey: finisher?.sideKey ?? null,
    numbers: [...config.numbers],
    seats,
  };
}

/** Which of `darts`, thrown in order by `seat` from its folded state, were marks (the bull finish included). */
export function markedDarts(
  seat: MulliganSeatState,
  darts: readonly DartObservation[],
  config: MulliganEngineConfig,
): boolean[] {
  const rules = mulliganRulesOf(config);
  let current = seat;
  return darts.map((dart) => {
    const { hits } = current;
    current = applyMulliganDart(current, dart, rules);
    return current.hits > hits;
  });
}

/** Mulligan's rules for the dart engine shell: per-seat stages, no stored intent (the target is the seat's position). */
const mulliganSpec = perSeatRaceSpec({
  rulesetVersionKey: "MULLIGAN_V1",
  rulesetVersionKeys: ["MULLIGAN_V2"],
  fold: foldMulliganState,
});

/** Mulligan (Pattern 18), built by the dart engine shell. */
export class MulliganEngine extends dartGameEngineClass(mulliganSpec) {}

export const mulliganEngineFactory = dartGameEngineFactory(
  mulliganSpec,
  MulliganEngine,
);

registerEngineFactory(mulliganEngineFactory);
registerLaterVersions(mulliganSpec, MulliganEngine);
