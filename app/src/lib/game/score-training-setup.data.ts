import { durationSetupController } from "@lib/game/duration-setup.data";
import { SCORE_TRAINING_TARGET_MAX } from "@lib/game/rulesets/types";
import {
  isTimedVariant,
  variantModePair,
  variantVisits,
} from "@lib/game/rulesets/score-training-variants";
import {
  clampScoreTrainingDuration,
  scoreTrainingDurationBounds,
} from "@lib/game/score-training-duration";
import type {
  ScoreTrainingDurationType,
  ScoreTrainingSetupContext,
} from "./types";

const FALLBACK_DURATION: Record<ScoreTrainingDurationType, number> = {
  ROUNDS: 10,
  MINUTES: 5,
};

const DEFAULT_TARGET = 500;

function hasOpponent(ctx: ScoreTrainingSetupContext): boolean {
  return ctx.guests.length > 0 || ctx.bot !== null;
}

/** The visits a session is created with: Streak's fixed count, an even count for Up Down. */
function visitsFor(ctx: ScoreTrainingSetupContext, value: number): number {
  if (ctx.variant === "STREAK") return variantVisits("STREAK") ?? value;
  if (ctx.variant !== "UP_DOWN") return value;
  return Math.min(
    value + (value % 2),
    scoreTrainingDurationBounds("ROUNDS").max,
  );
}

/** The typed target as a whole number, or null when it is not digits only within the bounds. */
function parsedTarget(typed: ScoreTrainingSetupContext["targetScore"]) {
  const digits = String(typed ?? "").trim();
  const target = /^\d+$/.test(digits) ? Number(digits) : 0;
  return target >= 1 && target <= SCORE_TRAINING_TARGET_MAX ? target : null;
}

function targetScoreFor(ctx: ScoreTrainingSetupContext): number | null {
  return ctx.targetOn && ctx.canSetTarget()
    ? parsedTarget(ctx.targetScore)
    : null;
}

/** What the chosen variant, opponent and target allow: read by the form and by Start. */
const setupRules = {
  /** What the player still has to do before Start, or null when nothing is missing. */
  startHint(this: ScoreTrainingSetupContext): string | null {
    if (this.variant === "UP_DOWN" && !hasOpponent(this))
      return "Add a guest or DartBot to play Up Down.";
    if (this.targetOn && this.canSetTarget() && targetScoreFor(this) === null)
      return `Enter a target from 1 to ${SCORE_TRAINING_TARGET_MAX}, digits only.`;
    return null;
  },

  canStart(this: ScoreTrainingSetupContext) {
    return this.startHint() === null;
  },

  isTimed(this: ScoreTrainingSetupContext) {
    return isTimedVariant(this.variant);
  },

  canSetTarget(this: ScoreTrainingSetupContext) {
    return this.variant !== "UP_DOWN" && !hasOpponent(this);
  },
};

/**
 * The Score Training setup: the shared duration picker plus a scoring variant
 * and a solo target score. A variant defined by a visit count leaves Time, and
 * Up Down starts only against an opponent.
 */
export function scoreTrainingSetup() {
  const base = durationSetupController<
    ScoreTrainingDurationType,
    ScoreTrainingSetupContext
  >({
    gameTypeKey: "SCORE_TRAINING",
    rulesetVersionKey: "SCORE_TRAINING_V2",
    playHref: "/games/score-training/play",
    fallback: FALLBACK_DURATION,
    clamp: clampScoreTrainingDuration,
    sessionSpec: (ctx, value) => ({
      overrides: {
        duration_value: visitsFor(ctx, value),
        variant: ctx.variant,
        target_score: targetScoreFor(ctx),
      },
      modePair: variantModePair(ctx.variant),
    }),
  });

  return {
    ...base,
    ...setupRules,
    variant: "STANDARD" as ScoreTrainingSetupContext["variant"],
    targetOn: false,
    targetScore: DEFAULT_TARGET as ScoreTrainingSetupContext["targetScore"],

    async init(this: ScoreTrainingSetupContext) {
      this.$watch("variant", () => this.selectVariant());
      await base.init.call(this);
      this.durationValue = variantVisits(this.variant) ?? this.durationValue;
    },

    selectVariant(this: ScoreTrainingSetupContext) {
      this.selectMode(
        isTimedVariant(this.variant) ? this.durationType : "ROUNDS",
      );
    },

    selectMode(
      this: ScoreTrainingSetupContext,
      type: ScoreTrainingDurationType,
    ) {
      base.selectMode.call(this, type);
      this.durationValue = variantVisits(this.variant) ?? this.durationValue;
    },

    async start(this: ScoreTrainingSetupContext) {
      if (!this.canStart()) return;
      await base.start.call(this);
    },
  };
}
