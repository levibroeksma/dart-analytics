import { BINGO_DARTS_DEFAULTS } from "@lib/game/rulesets/default-settings";
import type { BingoDartsEngineConfig, BingoDartsV2Snapshot } from "@lib/types";
import { registerEngineFactory } from "./engine.registry";
import {
  dartGameEngineClass,
  dartGameEngineFactory,
  registerLaterVersions,
} from "./dart-engine-shell.module";
import {
  NUMBER_RING_MARKS,
  applyMarksDart,
  effectiveMarks,
  initialMarksSeat,
  MARKS_TO_CLOSE,
} from "./marks-close.module";
import { activeSeat } from "./seat-rota.module";
import { foldSeatStates, perSeatRaceSpec } from "./seat-state.module";
import type {
  BingoDartsSeatState,
  BingoDartsState,
  DartObservation,
  EngineFacts,
  MarksHit,
} from "./types";

/** A config's rules: V1 plays the defaults. */
export const bingoDartsRulesOf = (
  config: BingoDartsEngineConfig,
): BingoDartsV2Snapshot => ({ ...BINGO_DARTS_DEFAULTS, ...config });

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

type BingoOrder = BingoDartsV2Snapshot["order"];

/** The first number on a seat's card that is not closed yet, by index. */
const nextOnCard = (seat: Pick<BingoDartsSeatState, "marks">): number =>
  seat.marks.findIndex((count) => count < MARKS_TO_CLOSE);

/** One dart on a seat: marks capped at three a number; `AS_DEALT` marks only the first number still open; the dart that closes the card completes the seat. */
function applyBingoDart(
  seat: BingoDartsSeatState,
  observation: DartObservation,
  order: BingoOrder,
): BingoDartsSeatState {
  const hit = bingoHit(seat.card, observation);
  const next = applyMarksDart(
    seat,
    order === "ANY" || hit?.objectiveIndex === nextOnCard(seat) ? hit : null,
  );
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
  config: BingoDartsEngineConfig,
): BingoDartsState {
  const { order } = bingoDartsRulesOf(config);
  const seats = foldSeatStates(
    facts.turns,
    config.seats,
    (seat) => {
      const card = [...(config.cards[config.seats.indexOf(seat)] ?? [])];
      return { ...initialMarksSeat(seat, card.length), card, dartsInVisit: 0 };
    },
    (seat, dart) => applyBingoDart(seat, dart, order),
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
  config: BingoDartsEngineConfig,
): boolean[] {
  const { order } = bingoDartsRulesOf(config);
  const marked: boolean[] = [];
  darts.reduce((current, observation) => {
    if (current.status !== "IN_PROGRESS") return current;
    const next = applyBingoDart(current, observation, order);
    marked.push(effectiveMarks(next) > effectiveMarks(current));
    return next;
  }, seat);
  return marked;
}

/** Bingo Darts' rules for the dart engine shell: per-seat stages, no stored intent (any card number is a fair aim). */
const bingoDartsSpec = perSeatRaceSpec({
  rulesetVersionKey: "BINGO_DARTS_V1",
  rulesetVersionKeys: ["BINGO_DARTS_V2"],
  fold: foldBingoDartsState,
});

/** Bingo Darts (Pattern 18), hand-written on the marks bookkeeping, built by the dart engine shell. */
export class BingoDartsEngine extends dartGameEngineClass(bingoDartsSpec) {}

export const bingoDartsEngineFactory = dartGameEngineFactory(
  bingoDartsSpec,
  BingoDartsEngine,
);

registerEngineFactory(bingoDartsEngineFactory);
registerLaterVersions(bingoDartsSpec, BingoDartsEngine);
