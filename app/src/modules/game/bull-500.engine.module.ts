import { BULL_500_DEFAULTS } from "@lib/game/rulesets/default-settings";
import type { Bull500EngineConfig, SeatFact } from "@lib/types";
import { isEitherBull } from "./board-progression.module";
import {
  dartGameEngineClass,
  dartGameEngineFactory,
  registerLaterVersions,
} from "./dart-engine-shell.module";
import { registerEngineFactory } from "./engine.registry";
import { endedRefusal } from "./turn-log.module";
import {
  foldVisitPoints,
  visitRaceVisitOpen,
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

/** What a Bull 500 config plays: the total to reach or pass, and the numbers that score once a visit is unlocked. */
type Bull500Rules = { target: number; liveNumbers: readonly number[] };

/** A config's rules. V1 and V2 store the live number as 20, V3 as a key (`19_20` for both). */
export function bull500RulesOf(config: Bull500EngineConfig): Bull500Rules {
  const { target, liveNumber } = { ...BULL_500_DEFAULTS, ...config };
  return { target, liveNumbers: String(liveNumber).split("_").map(Number) };
}

export const BULL_500_DARTS_PER_VISIT = 3;

/** Whether a bull (outer or inner) is among a visit's darts. */
export function bull500Unlocked(darts: readonly DartFact[]): boolean {
  return darts.some(isEitherBull);
}

/**
 * A visit's Bull 500 points: the first bull unlocks and scores nothing; each
 * later dart on a live number scores its board score; every other dart scores 0.
 */
export function bull500VisitPoints(
  darts: readonly DartFact[],
  liveNumbers: readonly number[],
): number {
  let unlocked = false;
  let points = 0;
  for (const dart of darts) {
    if (isEitherBull(dart)) {
      unlocked = true;
    } else if (unlocked && liveNumbers.includes(dart.hitTargetNumber ?? 0)) {
      points += dart.score;
    }
  }
  return points;
}

/** Bull 500 as Visit points rules: points come from the ordered darts. */
function visitRules({ liveNumbers }: Bull500Rules): VisitPointsRules {
  return {
    dartsPerVisit: BULL_500_DARTS_PER_VISIT,
    visitPoints: (darts) => bull500VisitPoints(darts, liveNumbers),
  };
}

function isClosed(turn: { darts: readonly DartFact[] }): boolean {
  return turn.darts.length >= BULL_500_DARTS_PER_VISIT;
}

/** Whether a session runs on a clock (`MINUTES`), starting a new run each time the target is reached. */
function isTimedBull500(config: Bull500EngineConfig): boolean {
  return "durationType" in config && config.durationType === "MINUTES";
}

/**
 * Splits a seat's turns into runs: a run ends at the closed visit that brings
 * it to the target, and the next turn opens the next run. The last
 * entry is the run on the board, complete or not; no turns is one empty run.
 */
export function bull500Runs(
  turns: readonly TurnFact[],
  { target, liveNumbers }: Bull500Rules,
): TurnFact[][] {
  const runs: TurnFact[][] = [[]];
  let total = 0;
  for (const turn of turns) {
    if (total >= target) {
      runs.push([]);
      total = 0;
    }
    runs.at(-1)!.push(turn);
    if (isClosed(turn)) total += bull500VisitPoints(turn.darts, liveNumbers);
  }
  return runs;
}

function timedRunsOf(
  runs: readonly TurnFact[][],
  rules: Bull500Rules,
): Bull500TimedRuns {
  const folded = runs.map((run) => foldVisitPoints(run, visitRules(rules)));
  const completed = folded.filter((run) => run.points >= rules.target);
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
  rules: Bull500Rules,
): Bull500SeatState {
  const kernel = foldVisitPoints(turns, visitRules(rules));
  const runs = isTimed ? bull500Runs(turns, rules) : null;
  const open = kernel.dartsInVisit > 0 ? turns.at(-1)! : null;
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    total: runs
      ? foldVisitPoints(runs.at(-1)!, visitRules(rules)).points
      : kernel.points,
    visits: kernel.visits,
    dartsThrown: kernel.dartsThrown,
    bestVisit: turns
      .filter(isClosed)
      .reduce(
        (best, turn) =>
          Math.max(best, bull500VisitPoints(turn.darts, rules.liveNumbers)),
        0,
      ),
    latestPoints: bull500VisitPoints(
      turns.at(-1)?.darts ?? [],
      rules.liveNumbers,
    ),
    scoringVisits: kernel.scoringVisits,
    openTotal: kernel.openTotal,
    dartsInVisit: kernel.dartsInVisit,
    unlocked: open !== null && bull500Unlocked(open.darts),
    ...(runs && { timed: timedRunsOf(runs, rules) }),
  };
}

/**
 * Folds the whole fact log into Bull 500's state: each seat's turns through
 * the Visit points kernel with the config's rules. Untimed, a seat whose closed
 * visits total the target or more has won; an open visit never decides
 * it. Timed, `total` is the run on the board, and the session is over once
 * the timer has expired with no visit open, with no winner.
 */
export function foldBull500State(
  facts: EngineFacts,
  config: Bull500EngineConfig,
  timerExpired = false,
): Bull500State {
  const isTimed = isTimedBull500(config);
  const rules = bull500RulesOf(config);
  const seats = config.seats.map((seat) =>
    foldBull500Seat(
      seat,
      facts.turns.filter((turn) => turn.participantRef === seat.participantRef),
      isTimed,
      rules,
    ),
  );
  const winner = isTimed
    ? undefined
    : seats.find((seat) => seat.total >= rules.target);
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

/**
 * Bull 500's rules for the dart engine shell over one `PER_SEAT` stage
 * (`bull-500.md`): three darts a visit, always all three, including the
 * visit that reaches the target or is open when a timed session's clock runs out.
 */
const bull500Spec: DartGameSpec<Bull500EngineConfig, Bull500State> = {
  rulesetVersionKey: "BULL_500_V1",
  rulesetVersionKeys: ["BULL_500_V2", "BULL_500_V3"],
  stageOwnership: "PER_SEAT",
  fold: foldBull500State,
  refusal: (state) => (state.status === "IN_PROGRESS" ? null : GAME_ENDED),
  isVisitOpen: visitRaceVisitOpen(BULL_500_DARTS_PER_VISIT),
};

/** Bull 500 engine (Pattern 18), built by the dart engine shell on the Visit points kernel. */
export class Bull500Engine extends dartGameEngineClass(bull500Spec) {}

export const bull500EngineFactory = dartGameEngineFactory(
  bull500Spec,
  Bull500Engine,
);

registerEngineFactory(bull500EngineFactory);
registerLaterVersions(bull500Spec, Bull500Engine);
