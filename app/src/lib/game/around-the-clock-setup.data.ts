import { createPresetSetupController } from "@lib/game/setup-controller";
import {
  AROUND_THE_CLOCK_DEFAULT_MINUTES,
  clampAroundTheClockDuration,
} from "@lib/game/around-the-clock-duration";
import {
  defaultRallyCourse,
  RALLY_DEFAULT_LENGTH,
  rallyCourseOf,
} from "@lib/game/around-the-clock-course";
import { CLOCK_SEGMENTS } from "@lib/game/around-the-clock-options.data";
import { searchParamFromLocation } from "@lib/location";
import type { AroundTheClockSetupContext } from "./types";

const LIVES = 3;

/** The clock settings at their defaults, as the config stores them; every other variant holds them here. */
const CLOCK_WIRE_DEFAULTS = {
  path_direction: "LOW_TO_HIGH",
  odds_first: false,
  segment_rule: "ANY",
  difficulty: "EASY",
  on_fail: "STEP_BACK",
  lives: null,
  duration_type: "UNTIMED",
  duration_value: null,
};

type FormDefaults = Pick<
  AroundTheClockSetupContext,
  | "variant"
  | "pathDirection"
  | "oddsFirst"
  | "segmentRule"
  | "difficulty"
  | "onFail"
  | "durationType"
  | "durationValue"
  | "lives"
  | "bedRule"
  | "course"
  | "courseLength"
>;

function formDefaults(): FormDefaults {
  return {
    variant: "CLOCK",
    pathDirection: "LOW_TO_HIGH",
    oddsFirst: false,
    segmentRule: "ANY",
    difficulty: "EASY",
    onFail: "STEP_BACK",
    durationType: "UNTIMED",
    durationValue: null,
    lives: false,
    bedRule: "WEDGE",
    course: defaultRallyCourse(),
    courseLength: RALLY_DEFAULT_LENGTH,
  };
}

/** A timed run's minutes: blank reads as the default, the rest is clamped into range and written back to the form. */
function clampedMinutes(ctx: AroundTheClockSetupContext): number | null {
  const typed =
    ctx.durationValue === null || ctx.durationValue === ""
      ? AROUND_THE_CLOCK_DEFAULT_MINUTES
      : ctx.durationValue;
  const { value } = clampAroundTheClockDuration(typed);
  ctx.durationValue = value;
  return value;
}

function isAnalytics(ctx: AroundTheClockSetupContext): boolean {
  return ctx.$store.settings.captureModeKey === "ANALYTICS";
}

/** Whether the path runs in number order, the only order odds-first can split. */
function isNumberOrder(ctx: AroundTheClockSetupContext): boolean {
  return (
    ctx.pathDirection === "LOW_TO_HIGH" || ctx.pathDirection === "HIGH_TO_LOW"
  );
}

/** Whether a failed visit can end the game: a visit needs hits, and no clock or lives end the run. */
function canGameOver(ctx: AroundTheClockSetupContext): boolean {
  return (
    !ctx.lives && ctx.difficulty !== "EASY" && ctx.durationType === "UNTIMED"
  );
}

/** The segment rule to send: outer single needs ANALYTICS and falls back to any segment. */
function sentSegmentRule(
  ctx: AroundTheClockSetupContext,
): AroundTheClockSetupContext["segmentRule"] {
  return ctx.segmentRule === "OUTER_SINGLE" && !isAnalytics(ctx)
    ? "ANY"
    : ctx.segmentRule;
}

/**
 * The clock's own wire keys. A setting the form hides is sent at its default,
 * never refused: Nine Lives locks Easy and untimed, and outer single outside
 * ANALYTICS counts any segment.
 */
function clockOverrides(
  ctx: AroundTheClockSetupContext,
): Record<string, unknown> {
  const isTimed = !ctx.lives && ctx.durationType === "MINUTES";
  return {
    path_direction: ctx.pathDirection,
    odds_first: isNumberOrder(ctx) && ctx.oddsFirst,
    segment_rule: sentSegmentRule(ctx),
    difficulty: ctx.lives ? "EASY" : ctx.difficulty,
    on_fail: canGameOver(ctx) ? ctx.onFail : "STEP_BACK",
    lives: ctx.lives ? LIVES : null,
    duration_type: isTimed ? "MINUTES" : "UNTIMED",
    duration_value: isTimed ? clampedMinutes(ctx) : null,
  };
}

/** Every V5 wire key from the form, whichever variant is picked. */
function v5Overrides(ctx: AroundTheClockSetupContext): Record<string, unknown> {
  return {
    variant: ctx.variant,
    ...(ctx.variant === "CLOCK" ? clockOverrides(ctx) : CLOCK_WIRE_DEFAULTS),
    bed_rule: ctx.variant === "THREE_IN_A_BED" ? ctx.bedRule : null,
    course:
      ctx.variant === "CAR_RALLY"
        ? rallyCourseOf(ctx.course, ctx.courseLength)
        : null,
  };
}

/**
 * Around the Clock setup. Solo and guest games start V5 with the form's
 * settings; a seated DartBot starts V1, the only rules it can play, so seating
 * one resets the form.
 */
export function aroundTheClockSetup() {
  const controller = createPresetSetupController<AroundTheClockSetupContext>({
    gameTypeKey: "AROUND_THE_CLOCK",
    rulesetVersionKey: (ctx) =>
      ctx.bot ? "AROUND_THE_CLOCK_V1" : "AROUND_THE_CLOCK_V5",
    playHref: "/games/around-the-clock/play",
    label: "Around the Clock",
    configOverrides: (ctx) => (ctx.bot ? undefined : v5Overrides(ctx)),
  });
  return {
    ...formDefaults(),
    ...controller,
    async init(this: AroundTheClockSetupContext) {
      this.lives = searchParamFromLocation("lives") === String(LIVES);
      await controller.init.call(this);
    },
    addBot(this: AroundTheClockSetupContext) {
      controller.addBot.call(this);
      if (this.bot) Object.assign(this, formDefaults());
    },
    segmentOptions(this: AroundTheClockSetupContext) {
      return isAnalytics(this)
        ? CLOCK_SEGMENTS.analytics
        : CLOCK_SEGMENTS.recreational;
    },
    showsOddsFirst(this: AroundTheClockSetupContext): boolean {
      return isNumberOrder(this);
    },
    showsOnFail(this: AroundTheClockSetupContext): boolean {
      return canGameOver(this);
    },
  };
}
