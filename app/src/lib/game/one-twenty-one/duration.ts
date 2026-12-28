import type {
  CountdownConfig,
  OneTwentyOneDurationType,
  OneTwentyOnePlayContext,
} from "@lib/types";

/**
 * Normalizes either ruleset version's config into `durationType`, mirroring
 * the engine's own `durationOf()` — `121_V1`'s snapshot carries no duration
 * fields at all, so it always reads `TARGET`.
 */
export function durationTypeOf(
  config: OneTwentyOnePlayContext["$store"]["game"]["configSnapshot"],
): OneTwentyOneDurationType {
  if (config && "durationType" in config) return config.durationType;
  return "TARGET";
}

export function durationValueOf(
  config: OneTwentyOnePlayContext["$store"]["game"]["configSnapshot"],
): number | null {
  if (config && "durationType" in config && config.durationType !== "TARGET") {
    return config.durationValue ?? null;
  }
  return null;
}

/** The config's countdown fields, in the shape `play-countdown.ts` reads. */
export function countdownConfigOf(
  config: NonNullable<
    OneTwentyOnePlayContext["$store"]["game"]["configSnapshot"]
  >,
): CountdownConfig {
  return {
    durationType: durationTypeOf(config),
    durationValue: durationValueOf(config),
  };
}
