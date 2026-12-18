import type { BingoDartsSnapshot, Seated } from "@lib/types";
import { registerEngineFactory } from "./engine.registry";
import { NO_INTENT, endedRefusal } from "./turn-log.module";
import {
  dartGameEngineClass,
  dartGameEngineFactory,
} from "./dart-engine-shell.module";
import {
  NUMBER_RING_MARKS,
  applyMarksDart,
  effectiveMarks,
  initialMarksSeat,
  MARKS_TO_CLOSE,
} from "./marks-close.module";
import { activeSeat } from "./seat-rota.module";
import {
  activeSeatState,
  foldSeatStates,
  seatVisitOpen,
} from "./seat-state.module";
import type { DartGameSpec } from "./interfaces";
import type {
  BingoDartsSeatState,
  BingoDartsState,
  DartObservation,
  EngineFacts,
  MarksHit,
} from "./types";

/** Numbers on one card (Short-Form Bingo, `bingo-darts.md` §Config & presets). */
export const BINGO_CARD_SIZE = 5;

const DARTS_PER_VISIT = 3;
const GAME_ENDED = endedRefusal("game has ended");

/** The marks a dart puts on `card`: its ring's marks on the card's number, or nothing off the card (the bull never is on one). */
export function bingoHit(
  card: readonly number[],
  observation: DartObservation,
): MarksHit {
  const index =
    observation.hitTargetNumber === null
      ? -1
      : card.indexOf(observation.hitTargetNumber);
  const marks = NUMBER_RING_MARKS[observation.hitZoneKey];
  return index < 0 || !marks ? null : { objectiveIndex: index, marks };
}

/** One dart on a seat: marks capped at three a number; the dart that closes the card completes the seat. */
function applyBingoDart(
  seat: BingoDartsSeatState,
  observation: DartObservation,
): BingoDartsSeatState {
  const next = applyMarksDart(seat, bingoHit(seat.card, observation));
  return { ...seat, ...next, dartsInVisit: next.dartsThisVisit };
}

/** Numbers closed on a seat's card. */
export function closedCount(seat: Pick<BingoDartsSeatState, "marks">): number {
  return seat.marks.filter((count) => count === MARKS_TO_CLOSE).length;
}

/**
 * Folds the fact log: each seat marks its own card from its own darts, seat 1
 * first, in turn. The first seat to close every number on its card wins at
 * once; no dart helps or hinders another seat.
 */
export function foldBingoDartsState(
  facts: EngineFacts,
  config: Seated<BingoDartsSnapshot>,
): BingoDartsState {
  const seats = foldSeatStates(
    facts.turns,
    config.seats,
    (seat) => ({
      ...initialMarksSeat(seat, BINGO_CARD_SIZE),
      card: [...(config.cards[config.seats.indexOf(seat)] ?? [])],
      dartsInVisit: 0,
    }),
    applyBingoDart,
  );
  const winner = seats.find((seat) => seat.status === "COMPLETE");
  return {
    activeParticipantRef:
      winner?.participantRef ??
      activeSeat(facts, config.seats, "PER_SEAT").participantRef,
    status: winner ? "COMPLETE" : "IN_PROGRESS",
    winningSideKey: winner?.sideKey ?? null,
    seats,
  };
}

/** Which of `darts`, thrown in order by `seat` from its folded state, added marks to its card. */
export function bingoMarkedDarts(
  seat: BingoDartsSeatState,
  darts: readonly DartObservation[],
): boolean[] {
  const marked: boolean[] = [];
  darts.reduce((current, observation) => {
    if (current.status !== "IN_PROGRESS") return current;
    const next = applyBingoDart(current, observation);
    marked.push(effectiveMarks(next) > effectiveMarks(current));
    return next;
  }, seat);
  return marked;
}

/** Whether the dart ends the game: it closes the last open number on the active seat's card. */
function wouldCompleteBingo(
  state: BingoDartsState,
  observation: DartObservation,
): boolean {
  if (state.status !== "IN_PROGRESS") return false;
  return (
    applyBingoDart(activeSeatState(state), observation).status === "COMPLETE"
  );
}

/** Bingo Darts' rules for the dart engine shell: per-seat stages, no stored intent (any card number is a fair aim). */
const bingoDartsSpec: DartGameSpec<
  Seated<BingoDartsSnapshot>,
  BingoDartsState
> = {
  rulesetVersionKey: "BINGO_DARTS_V1",
  stageOwnership: "PER_SEAT",
  fold: foldBingoDartsState,
  refusal: (state) => (state.status === "IN_PROGRESS" ? null : GAME_ENDED),
  intent: () => NO_INTENT,
  isVisitOpen: seatVisitOpen(DARTS_PER_VISIT),
  wouldComplete: wouldCompleteBingo,
};

/** Bingo Darts (Pattern 18), hand-written on the marks bookkeeping, built by the dart engine shell. */
export class BingoDartsEngine extends dartGameEngineClass(bingoDartsSpec) {}

export const bingoDartsEngineFactory = dartGameEngineFactory(
  bingoDartsSpec,
  BingoDartsEngine,
);

registerEngineFactory(bingoDartsEngineFactory);
