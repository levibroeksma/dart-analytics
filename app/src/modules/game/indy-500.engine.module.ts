import type { Indy500Snapshot, Seated } from "@lib/types";
import { isEitherBull } from "./board-progression.module";
import {
  dartGameEngineClass,
  dartGameEngineFactory,
} from "./dart-engine-shell.module";
import { registerEngineFactory } from "./engine.registry";
import { NO_INTENT, endedRefusal } from "./turn-log.module";
import {
  applyVisitPointsTurn,
  exactTargetRaceOutcome,
  foldVisitPoints,
} from "./visit-points-kernel.module";
import { boardScore } from "./board-progression.module";
import type { DartGameSpec, VisitPointsRules } from "./interfaces";
import type {
  DartFact,
  DartObservation,
  EngineFacts,
  Indy500SeatState,
  Indy500State,
  TurnFact,
} from "./types";

/** The running total a seat must reach exactly to win. */
export const INDY_500_TARGET = 500;

/** The thresholds whose crossing owes a pit stop. */
export const INDY_500_PIT_STOPS: readonly number[] = [100, 200, 300, 400];

const DARTS_PER_VISIT = 3;

const GAME_ENDED = endedRefusal("game has ended");

/** One visit walked dart by dart from the seat's total and pit state at its start. */
type Indy500Visit = {
  /** Game points the darts walked so far are worth; past the goal on a bust. */
  points: number;
  /** A stop still owed after these darts. */
  owed: boolean;
  /** A bull cleared the stop owed at the visit's start. */
  cleared: boolean;
  /** These darts crossed at least one threshold. */
  crossed: boolean;
  /** A dart passed 500 (bust) or landed on it exactly (win). */
  ended: boolean;
  bust: boolean;
};

/**
 * Walks a visit's darts in throwing order (`indy-500.md`): while a stop is
 * owed only a bull counts, clearing it for 0; after that each dart scores its
 * board score. A dart that would pass 500 busts and ends the visit; one that
 * lands on exactly 500 ends it too. A threshold crossed owes a stop from the
 * next visit, so the crossing visit's later darts still score.
 */
export function walkIndy500Visit(
  total: number,
  owed: boolean,
  darts: readonly Pick<DartFact, "hitTargetNumber" | "hitZoneKey" | "score">[],
): Indy500Visit {
  const visit = {
    points: 0,
    owed,
    cleared: false,
    crossed: false,
    ended: false,
    bust: false,
  };
  for (const dart of darts) {
    if (visit.owed) {
      visit.owed = !isEitherBull(dart);
      visit.cleared = !visit.owed;
      continue;
    }
    const before = total + visit.points;
    visit.points += dart.score;
    const after = before + dart.score;
    if (after > INDY_500_TARGET) return { ...visit, ended: true, bust: true };
    visit.crossed ||= INDY_500_PIT_STOPS.some((t) => before < t && after >= t);
    if (after === INDY_500_TARGET) return { ...visit, ended: true };
  }
  return visit;
}

/** The stop a seat owes after a closed visit: the bust reverts it, a crossing owes one. */
function owedAfter(owedAtStart: boolean, visit: Indy500Visit): boolean {
  if (visit.bust) return owedAtStart;
  return visit.owed || visit.crossed;
}

/**
 * One seat's turns through the Visit points kernel, each with rules built
 * from the seat's pit state at the visit's start: game points come from
 * `walkIndy500Visit`, and a visit closes at three darts or at the dart that
 * busts or wins. The kernel's `goal` books the bust.
 */
function foldIndy500Seat(
  turns: readonly TurnFact[],
): Omit<Indy500SeatState, "participantRef" | "sideKey"> {
  let kernel = foldVisitPoints([], {
    dartsPerVisit: DARTS_PER_VISIT,
    points: () => 0,
  });
  let owed = false;
  let pitStops = 0;
  let open: Indy500Visit | null = null;
  for (const turn of turns) {
    const visit = walkIndy500Visit(kernel.points, owed, turn.darts);
    const closes = visit.ended || turn.darts.length >= DARTS_PER_VISIT;
    const rules: VisitPointsRules = {
      dartsPerVisit: closes ? turn.darts.length : DARTS_PER_VISIT,
      goal: INDY_500_TARGET,
      visitPoints: () => visit.points,
    };
    kernel = applyVisitPointsTurn(kernel, turn, rules);
    if (!closes) {
      open = visit;
      continue;
    }
    open = null;
    if (visit.cleared && !visit.bust) pitStops += 1;
    owed = owedAfter(owed, visit);
  }
  return {
    total: kernel.points,
    visits: kernel.visits,
    dartsThrown: kernel.dartsThrown,
    busts: kernel.busts,
    dartsInVisit: kernel.dartsInVisit,
    pitStops,
    owed: open ? open.owed : owed,
    owedAtVisitStart: owed,
    openPoints: open ? open.points : 0,
  };
}

/**
 * Folds the whole fact log into Indy 500's state: each seat's own turns,
 * independent of the others. The first seat on exactly 500 wins at once.
 */
export function foldIndy500State(
  facts: EngineFacts,
  config: Seated<Indy500Snapshot>,
): Indy500State {
  const seats: Indy500SeatState[] = config.seats.map((seat) => ({
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    ...foldIndy500Seat(
      facts.turns.filter((turn) => turn.participantRef === seat.participantRef),
    ),
  }));
  const outcome = exactTargetRaceOutcome(
    seats,
    INDY_500_TARGET,
    facts,
    config.seats,
  );
  return outcome;
}

function activeSeatOf(state: Indy500State): Indy500SeatState {
  return state.seats.find(
    (seat) => seat.participantRef === state.activeParticipantRef,
  )!;
}

/** The open visit's darts plus `observation`, scored on the board. */
function withDart(open: TurnFact | null, observation: DartObservation) {
  return [
    ...(open?.darts ?? []),
    {
      hitTargetNumber: observation.hitTargetNumber,
      hitZoneKey: observation.hitZoneKey,
      score: boardScore(observation.hitTargetNumber, observation.hitZoneKey),
    },
  ];
}

/**
 * Indy 500's rules for the dart engine shell over `PER_SEAT` stages
 * (`indy-500.md`): a visit is up to three darts and ends early at the dart
 * that busts or lands on exactly 500, which ends the game.
 */
const indy500Spec: DartGameSpec<Seated<Indy500Snapshot>, Indy500State> = {
  rulesetVersionKey: "INDY_500_V1",
  stageOwnership: "PER_SEAT",
  fold: foldIndy500State,
  refusal: (state) => (state.status === "IN_PROGRESS" ? null : GAME_ENDED),
  intent: () => NO_INTENT,
  isVisitOpen: (turn, state) => {
    if (turn.completedAt !== null || state.status !== "IN_PROGRESS")
      return false;
    const seat = state.seats.find(
      (candidate) => candidate.participantRef === turn.participantRef,
    )!;
    return (
      seat.dartsInVisit === turn.darts.length &&
      turn.darts.length < DARTS_PER_VISIT
    );
  },
  wouldComplete: (state, observation, _config, open) => {
    if (state.status !== "IN_PROGRESS") return false;
    const seat = activeSeatOf(state);
    const visit = walkIndy500Visit(
      seat.total,
      seat.owedAtVisitStart,
      withDart(open, observation),
    );
    return visit.ended && !visit.bust;
  },
};

/** Indy 500 engine (Pattern 18), built by the dart engine shell on the Visit points kernel. */
export class Indy500Engine extends dartGameEngineClass(indy500Spec) {}

export const indy500EngineFactory = dartGameEngineFactory(
  indy500Spec,
  Indy500Engine,
);

registerEngineFactory(indy500EngineFactory);

/**
 * What one closed visit did to its thrower, from the seat before and after:
 * `Bust`, `Pit` (a stop cleared, `Pit +40` with points after it), the points
 * it booked (`+60`) or `0`.
 */
export function indy500VisitResult(
  prior: Indy500SeatState,
  seat: Indy500SeatState,
): string {
  if (seat.busts > prior.busts) return "Bust";
  const booked = seat.total - prior.total;
  const points = booked > 0 ? `+${booked}` : "0";
  if (seat.pitStops > prior.pitStops)
    return booked > 0 ? `Pit ${points}` : "Pit";
  return points;
}
