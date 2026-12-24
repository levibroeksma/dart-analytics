import {
  formatRemaining,
  maybeResumeCountdown,
  startCountdown,
} from "@lib/game/play-countdown";
import type { CountdownConfig, TimedRunContext } from "./types";

type TimedConfig<TConfig> = TConfig & { durationValue: number };

/** The snapshot of a run against the clock, or null for an untimed one or a version without a duration. */
export function timedRunConfig<TConfig extends object>(
  config: TConfig | null,
): TimedConfig<TConfig> | null {
  if (!config || !("durationType" in config)) return null;
  const { durationType, durationValue } = config as TConfig & CountdownConfig;
  if (durationType !== "MINUTES" || durationValue === null) return null;
  return { ...config, durationValue };
}

/**
 * A timed run resumes its countdown after `playInit`. Expiry lands in the
 * store flag the `$watch` reads: a run whose open visit is already closed
 * finishes there; one mid-visit finishes on that visit's last dart, via
 * `playCommitDart`'s own `isComplete()` check.
 */
export async function resumeTimedRun(context: TimedRunContext): Promise<void> {
  const timed = timedRunConfig(context.$store.game.configSnapshot);
  if (!timed || !context.engine || context.finished) return;
  context.timer = maybeResumeCountdown(
    context.$store.game,
    timed as CountdownConfig,
    context.engine,
  );
  context.$watch("$store.game.timerExpired", () => context.finishIfExpired());
  await context.finishIfExpired();
}

/** Starts a play-again session's countdown; an untimed run has none. */
export function startTimedRun(
  context: TimedRunContext,
  engine: NonNullable<TimedRunContext["engine"]>,
): void {
  const timed = timedRunConfig(context.$store.game.configSnapshot);
  if (!timed) return;
  context.timer = startCountdown(
    context.$store.game,
    timed.durationValue,
    engine,
  );
}

/** The clock reads and the expiry finish of a page that can play a timed run. */
export function timedRunActions() {
  return {
    isTimed(this: TimedRunContext): boolean {
      return timedRunConfig(this.$store.game.configSnapshot) !== null;
    },

    remainingLabel(this: TimedRunContext): string {
      return formatRemaining(this.$store.game.timerRemainingMs);
    },

    async finishIfExpired(this: TimedRunContext): Promise<void> {
      if (this.finished || !this.engine?.isComplete()) return;
      this.finished = true;
      this.completionStatus = "pending";
      await this.uploadAndCompleteSession();
    },
  };
}
