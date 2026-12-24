import {
  formatRemaining,
  maybeResumeCountdown,
  restartCountdown,
} from "@lib/game/play-countdown";
import { runPlayAgain, variantsPlayAgain } from "@lib/game/play-lifecycle";
import {
  resetTimerForPlayAgain,
  timedPlayData,
} from "@lib/game/play-screen.data";
import { bestMarksRun, marksTotals } from "@modules/game/marks-close.module";
import type { MarksTimedSnapshot, Seated } from "@lib/types";
import type { GameEngine } from "@modules/interfaces";
import type { DartObservation, MarksSeatState } from "@modules/types";
import type {
  ExpirableEngine,
  MarksRunsResult,
  TimedMarksPlayContext,
} from "./types";

type MarksTimedConfig = Seated<MarksTimedSnapshot>;

/** The snapshot of a marks game against the clock, or null for an untimed one. */
export function marksTimedConfig(
  config: object | null,
): MarksTimedConfig | null {
  return config && "durationType" in config
    ? (config as MarksTimedConfig)
    : null;
}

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

/**
 * The page's `afterInit` step: a timed game resumes its countdown. Expiry
 * lands in the store flag the `$watch` reads: with no visit open the game
 * finishes there, else on the open visit's last dart.
 */
export async function resumeMarksCountdown<
  TEngine extends ExpirableEngine & GameEngine<DartObservation, unknown>,
>(context: TimedMarksPlayContext<TEngine>): Promise<void> {
  const timed = marksTimedConfig(context.$store.game.configSnapshot);
  if (!timed || !context.engine || context.finished) return;
  context.timer = maybeResumeCountdown(
    context.$store.game,
    timed,
    context.engine,
  );
  context.$watch("$store.game.timerExpired", () => context.finishIfExpired());
  await context.finishIfExpired();
}

/** `timedPlayData()` plus the methods a timed marks page adds to it. */
export function marksClockActions() {
  return {
    ...timedPlayData(),

    isTimed(this: TimedMarksPlayContext): boolean {
      return marksTimedConfig(this.$store.game.configSnapshot) !== null;
    },

    remainingLabel(this: TimedMarksPlayContext): string {
      return formatRemaining(this.$store.game.timerRemainingMs);
    },

    async finishIfExpired(this: TimedMarksPlayContext) {
      if (this.finished || !this.engine?.isComplete()) return;
      this.finished = true;
      this.completionStatus = "pending";
      await this.uploadAndCompleteSession();
    },
  };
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
  const timed = marksTimedConfig(context.$store.game.configSnapshot);
  return runPlayAgain(
    context,
    gameTypeKey,
    key,
    narrowEngine,
    timed ? variantsPlayAgain(key) : undefined,
    () => resetTimerForPlayAgain(context),
    (engine) => restartCountdown(context, timed, engine),
  );
}
