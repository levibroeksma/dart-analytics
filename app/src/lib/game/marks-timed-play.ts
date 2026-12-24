import { runPlayAgain, variantsPlayAgain } from "@lib/game/play-lifecycle";
import {
  resetTimerForPlayAgain,
  timedPlayData,
} from "@lib/game/play-screen.data";
import {
  startTimedRun,
  timedRunActions,
  timedRunConfig,
} from "@lib/game/timed-run-play";
import { bestMarksRun, marksTotals } from "@modules/game/marks-close.module";
import type { GameEngine } from "@modules/interfaces";
import type { DartObservation, MarksSeatState } from "@modules/types";
import type {
  ExpirableEngine,
  MarksRunsResult,
  TimedMarksPlayContext,
} from "./types";

/** One seat's results against the clock: runs closed out, the best one's darts, totals over every run and the dart each objective closed on in the best run (in the open one when none is finished). */
export function marksRunsResult(
  seat: MarksSeatState,
): MarksRunsResult | Record<string, never> {
  if (!seat.runs) return {};
  const best = bestMarksRun(seat);
  const { darts, trebles } = marksTotals(seat);
  return {
    runs: seat.runs.finished.length,
    bestRun: best === null ? null : best.darts,
    darts,
    trebles,
    dartsToClose: [...(best ?? seat).closedAtDart],
  };
}

/** The clock of a marks page that can play against time: its timer, pause, reads and expiry finish. */
export function marksClockActions() {
  return { ...timedPlayData(), ...timedRunActions() };
}

/**
 * Replays a marks game under the session's own ruleset key: an untimed one
 * with no overrides, a timed one with its minutes and a fresh countdown.
 */
export function playMarksAgain<
  TEngine extends ExpirableEngine & GameEngine<DartObservation, unknown>,
>(
  context: TimedMarksPlayContext<TEngine>,
  gameTypeKey: string,
  narrowEngine: (engine: GameEngine<unknown, unknown>) => TEngine | null,
): Promise<void> {
  const key = context.$store.game.rulesetVersionKey;
  if (!key) return Promise.resolve();
  const timed = timedRunConfig(context.$store.game.configSnapshot);
  return runPlayAgain(
    context,
    gameTypeKey,
    key,
    narrowEngine,
    timed ? variantsPlayAgain(key) : undefined,
    () => resetTimerForPlayAgain(context),
    (engine) => startTimedRun(context, engine),
  );
}
