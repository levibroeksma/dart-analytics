import {
  clockProgressParts,
  clockTitle,
} from "@lib/game/around-the-clock-labels";
import { joinSubtitle } from "@lib/game/play-subtitle";
import type { AroundTheClockEngineConfig } from "@lib/types";
import { rulesOf } from "@modules/game/around-the-clock-rules.module";
import { foldAroundTheClockState } from "@modules/game/around-the-clock.engine.module";
import type { EngineFacts, SessionProgress } from "@modules/types";
import { activeOf, big, labelAt } from "./progress-kit";

function aroundTheClock(
  config: AroundTheClockEngineConfig,
  facts: EngineFacts,
): SessionProgress {
  const seat = activeOf(foldAroundTheClockState(facts, config, false));
  const { path } = rulesOf(config);
  const isVariant = "variant" in config && config.variant !== "CLOCK";
  return {
    detail: joinSubtitle([
      isVariant ? clockTitle(config) : "",
      ...clockProgressParts(config, seat),
      seat?.lives === undefined ? "" : `${seat.lives} lives`,
    ]),
    big: big(labelAt(path, seat?.targetIndex), "TARGET"),
  };
}

/** Session summaries of Around the Clock and its variants, by ruleset version. */
export const aroundTheClockProgress = {
  AROUND_THE_CLOCK_V1: aroundTheClock,
  AROUND_THE_CLOCK_V2: aroundTheClock,
  AROUND_THE_CLOCK_V3: aroundTheClock,
  AROUND_THE_CLOCK_V5: aroundTheClock,
};
