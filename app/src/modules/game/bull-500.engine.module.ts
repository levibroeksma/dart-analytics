import type { Bull500EngineConfig, SeatFact } from "@lib/types";
import { isEitherBull } from "./board-progression.module";
import {
  dartGameEngineClass,
  dartGameEngineFactory,
} from "./dart-engine-shell.module";
import { registerEngineFactory } from "./engine.registry";
import { endedRefusal } from "./turn-log.module";
import {
  foldVisitPoints,
  visitRaceVisitOpen,
  visitRaceWouldComplete,
} from "./visit-points-kernel.module";
import { activeSeat } from "./seat-rota.module";
import type { DartGameSpec, VisitPointsRules } from "./interfaces";
import type {
  Bull500SeatState,
  Bull500State,
  Bull500TimedRuns,
  DartFact,
  EngineFacts,
  TurnFact,
} from "./types";

const GAME_ENDED = endedRefusal("game has ended");

/** The running total a seat must reach, or pass, to finish. */
export const BULL_500_TARGET = 500;

/** The one number that scores once a visit is unlocked. */
export const BULL_500_LIVE_NUMBER = 20;

const DARTS_PER_VISIT = 3;

/** Whether a bull (outer or inner) is among a visit's darts. */
export function bull500Unlocked(darts: readonly DartFact[]): boolean {
  return darts.some(isEitherBull);
}

/**
 * A visit's Bull 500 points: the first bull unlocks and scores nothing; each
 * later dart on the 20 scores its board score; every other dart scores 0.
 */
export function bull500VisitPoints(darts: readonly DartFact[]): number {
  let unlocked = false;
  let points = 0;
  for (const dart of darts) {
    if (isEitherBull(dart)) {
      unlocked = true;
    } else if (unlocked && dart.hitTargetNumber === BULL_500_LIVE_NUMBER) {
      points += dart.score;
    }
  }
  return points;
}

/** Bull 500 V1 as Visit points rules: points come from the ordered darts. */
export const BULL_500_RULES: VisitPointsRules = {
  dartsPerVisit: DARTS_PER_VISIT,
  visitPoints: bull500VisitPoints,
};

function isClosed(turn: { darts: readonly DartFact[] }): boolean {
  return turn.darts.length >= DARTS_PER_VISIT;
}

/** Whether a session runs on a clock (V2 `MINUTES`), starting a new run after each 500. */
export function isTimedBull500(config: Bull500EngineConfig): boolean {
  return "durationType" in config && config.durationType === "MINUTES";
}

/**
 * Splits a seat's turns into runs: a run ends at the closed visit that brings
 * it to `BULL_500_TARGET`, and the next turn opens the next run. The last
 * entry is the run on the board, complete or not; no turns is one empty run.
 */
export function bull500Runs(turns: readonly TurnFact[]): TurnFact[][] {
  const runs: TurnFact[][] = [[]];
  let total = 0;
  for (const turn of turns) {
    if (total >= BULL_500_TARGET) {
      runs.push([]);
      total = 0;
    }
    runs.at(-1)!.push(turn);
    if (isClosed(turn)) total += bull500VisitPoints(turn.darts);
  }
  return runs;
}

function timedRunsOf(runs: readonly TurnFact[][]): Bull500TimedRuns {
  const folded = runs.map((run) => foldVisitPoints(run, BULL_500_RULES));
  const completed = folded.filter((run) => run.points >= BULL_500_TARGET);
  return {
    run: runs.length,
    completed: completed.length,
    bestVisits:
      completed.length === 0
        ? null
        : Math.min(...completed.map((run) => run.visits)),
    bestTotal: Math.max(...folded.map((run) => run.points)),
  };
}

function foldBull500Seat(
  seat: SeatFact,
  turns: readonly TurnFact[],
  isTimed: boolean,
): Bull500SeatState {
  const kernel = foldVisitPoints(turns, BULL_500_RULES);
  const runs = isTimed ? bull500Runs(turns) : null;
  const open = kernel.dartsInVisit > 0 ? turns.at(-1)! : null;
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    total: runs
      ? foldVisitPoints(runs.at(-1)!, BULL_500_RULES).points
      : kernel.points,
    visits: kernel.visits,
    dartsThrown: kernel.dartsThrown,
    bestVisit: turns
      .filter(isClosed)
      .reduce(
        (best, turn) => Math.max(best, bull500VisitPoints(turn.darts)),
        0,
      ),
    scoringVisits: kernel.scoringVisits,
    openTotal: kernel.openTotal,
    dartsInVisit: kernel.dartsInVisit,
    unlocked: open !== null && bull500Unlocked(open.darts),
    ...(runs && { timed: timedRunsOf(runs) }),
  };
}

/**
 * Folds the whole fact log into Bull 500's state: each seat's turns through
 * the Visit points kernel with `BULL_500_RULES`. Untimed, a seat whose closed
 * visits total `BULL_500_TARGET` or more has won; an open visit never decides
 * it. Timed, `total` is the run on the board, and the session is over once
 * the timer has expired with no visit open, with no winner.
 */
export function foldBull500State(
  facts: EngineFacts,
  config: Bull500EngineConfig,
  timerExpired = false,
): Bull500State {
  const isTimed = isTimedBull500(config);
  const seats = config.seats.map((seat) =>
    foldBull500Seat(
      seat,
      facts.turns.filter((turn) => turn.participantRef === seat.participantRef),
      isTimed,
    ),
  );
  const winner = isTimed
    ? undefined
    : seats.find((seat) => seat.total >= BULL_500_TARGET);
  const isTimeUp =
    isTimed && timerExpired && seats.every((seat) => seat.dartsInVisit === 0);
  return {
    activeParticipantRef: activeSeat(facts, config.seats, "PER_SEAT")
      .participantRef,
    status: winner || isTimeUp ? "COMPLETE" : "IN_PROGRESS",
    winningSideKey: winner?.sideKey ?? null,
    timerExpired,
    seats,
  };
}

const reachesTarget = visitRaceWouldComplete(
  DARTS_PER_VISIT,
  (total, darts) => total + bull500VisitPoints(darts) >= BULL_500_TARGET,
);

/** Timed, any dart that closes a visit after expiry ends the session. */
const closesVisit = visitRaceWouldComplete(DARTS_PER_VISIT, () => true);

/**
 * Bull 500's rules for the dart engine shell over one `PER_SEAT` stage
 * (`bull-500.md`): three darts a visit, always all three, including the
 * visit that reaches 500 or is open when a timed session's clock runs out.
 */
const bull500Spec: DartGameSpec<Bull500EngineConfig, Bull500State> = {
  rulesetVersionKey: "BULL_500_V1",
  rulesetVersionKeys: ["BULL_500_V2"],
  stageOwnership: "PER_SEAT",
  fold: foldBull500State,
  refusal: (state) => (state.status === "IN_PROGRESS" ? null : GAME_ENDED),
  isVisitOpen: visitRaceVisitOpen(DARTS_PER_VISIT),
  wouldComplete: (state, observation, config, open) =>
    isTimedBull500(config)
      ? state.timerExpired && closesVisit(state, observation, config, open)
      : reachesTarget(state, observation, config, open),
};

/** Bull 500 engine (Pattern 18), built by the dart engine shell on the Visit points kernel. */
export class Bull500Engine extends dartGameEngineClass(bull500Spec) {}

export const bull500EngineFactory = dartGameEngineFactory(
  bull500Spec,
  Bull500Engine,
);

export const bull500V2EngineFactory = dartGameEngineFactory(
  bull500Spec,
  Bull500Engine,
  "BULL_500_V2",
);

registerEngineFactory(bull500EngineFactory);
registerEngineFactory(bull500V2EngineFactory);
