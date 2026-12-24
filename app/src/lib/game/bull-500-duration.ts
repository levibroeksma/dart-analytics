import { clampToBounds } from "./duration-clamp";

/** Minutes a timed Bull 500 starts with when none is typed. */
export const BULL_500_DEFAULT_MINUTES = 10;

/** Bull 500 V2's timed-mode bounds, shared by the schema, the setup form and the routine hook. */
export function bull500DurationBounds(): { min: number; max: number } {
  return { min: 3, max: 30 };
}

/** The minutes a timed start sends: blank reads as the default, anything else is floored and clamped into the bounds. */
export function bull500Minutes(typed: unknown): number {
  const isBlank = typed === null || typed === "";
  return clampToBounds(
    bull500DurationBounds(),
    isBlank ? BULL_500_DEFAULT_MINUTES : typed,
  ).value;
}
