import { INDY_500_DEFAULTS } from "@lib/game/rulesets/default-settings";
import type { Indy500EngineConfig, Indy500V2Snapshot } from "@lib/types";
import { isEitherBull } from "./board-progression.module";
import {
  dartGameEngineClass,
  dartGameEngineFactory,
  registerLaterVersions,
} from "./dart-engine-shell.module";
import { registerEngineFactory } from "./engine.registry";
import { foldEachSeat } from "./seat-state.module";
import { NO_INTENT, endedRefusal } from "./turn-log.module";
import {
  applyVisitPointsTurn,
  targetRaceOutcome,
  foldVisitPoints,
} from "./visit-points-kernel.module";
import type { DartGameSpec, VisitPointsRules } from "./interfaces";
import type {
  DartFact,
  EngineFacts,
  Indy500SeatState,
  Indy500State,
  TurnFact,
} from "./types";

/** A config's rules: V1 plays the defaults. */
export const indy500RulesOf = (
  config: Indy500EngineConfig,
): Indy500V2Snapshot => ({ ...INDY_500_DEFAULTS, ...config });

const DARTS_PER_VISIT = 3;

const GAME_ENDED = endedRefusal("game has ended");

/** One visit walked dart by dart from the seat's total and pit state at its start. */
type Indy500Visit = {
  /** Game points the darts walked so far are worth; past the goal on a bust. */
  points: number;
  /** A stop still owed after these darts. */
  owed: boolean;
  /** A hit on the pit stop target cleared the stop owed at the visit's start. */
  cleared: boolean;
  /** These darts crossed at least one threshold. */
  crossed: boolean;
  /** A dart passed the target (bust) or landed on it exactly (win). */
  ended: boolean;
  bust: boolean;
};

type WalkedDart = Pick<DartFact, "hitTargetNumber" | "hitZoneKey" | "score">;

/** Whether a dart clears an owed stop: either bull, or the chosen double. */
const clearsStop = (
  dart: WalkedDart,
  pitStop: Indy500V2Snapshot["pitStop"],
): boolean =>
  pitStop === "BULL"
    ? isEitherBull(dart)
    : dart.hitZoneKey === "DOUBLE" && dart.hitTargetNumber === pitStop;

/**
 * Walks a visit's darts in throwing order (`indy-500.md`): while a stop is
 * owed only the pit stop target counts, clearing it for 0; after that each
 * dart scores its board score. A dart that would pass the race's target busts
 * and ends the visit; one that lands on it exactly ends it too. Reaching a
 * multiple of `pitInterval` owes a stop from the next visit, so the crossing
 * visit's later darts still score.
 */
export function walkIndy500Visit(
  total: number,
  owed: boolean,
  darts: readonly WalkedDart[],
  { target, pitInterval, pitStop }: Indy500V2Snapshot,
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
      visit.owed = !clearsStop(dart, pitStop);
      visit.cleared = !visit.owed;
      continue;
    }
    const before = total + visit.points;
    visit.points += dart.score;
    const after = before + dart.score;
    if (after > target) return { ...visit, ended: true, bust: true };
    if (after === target) return { ...visit, ended: true };
    visit.crossed ||=
      Math.floor(after / pitInterval) > Math.floor(before / pitInterval);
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
  race: Indy500V2Snapshot,
): Omit<Indy500SeatState, "participantRef" | "sideKey"> {
  let kernel = foldVisitPoints([], {
    dartsPerVisit: DARTS_PER_VISIT,
    points: () => 0,
  });
  let owed = false;
  let pitStops = 0;
  let open: Indy500Visit | null = null;
  for (const turn of turns) {
    const visit = walkIndy500Visit(kernel.points, owed, turn.darts, race);
    const closes = visit.ended || turn.darts.length >= DARTS_PER_VISIT;
    const rules: VisitPointsRules = {
      dartsPerVisit: closes ? turn.darts.length : DARTS_PER_VISIT,
      goal: race.target,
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
 * independent of the others. The first seat on exactly the target wins at once.
 */
export function foldIndy500State(
  facts: EngineFacts,
  config: Indy500EngineConfig,
): Indy500State {
  const race = indy500RulesOf(config);
  const seats = foldEachSeat<Indy500SeatState>(facts, config.seats, (turns) =>
    foldIndy500Seat(turns, race),
  );
  return targetRaceOutcome(seats, race.target, facts, config.seats);
}

/**
 * Indy 500's rules for the dart engine shell over `PER_SEAT` stages
 * (`indy-500.md`): a visit is up to three darts and ends early at the dart
 * that busts or lands on exactly the target, which ends the game.
 */
const indy500Spec: DartGameSpec<Indy500EngineConfig, Indy500State> = {
  rulesetVersionKey: "INDY_500_V1",
  rulesetVersionKeys: ["INDY_500_V2"],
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
};

/** Indy 500 engine (Pattern 18), built by the dart engine shell on the Visit points kernel. */
export class Indy500Engine extends dartGameEngineClass(indy500Spec) {}

export const indy500EngineFactory = dartGameEngineFactory(
  indy500Spec,
  Indy500Engine,
);

registerEngineFactory(indy500EngineFactory);
registerLaterVersions(indy500Spec, Indy500Engine);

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
