import { clampToBounds } from "./duration-clamp";

/** Minutes a marks game against the clock may run, shared by the schema, the setup form and the routine hook. */
export function marksDurationBounds(): { min: number; max: number } {
  return { min: 3, max: 30 };
}

/** Minutes used when the setup field holds no value. */
export const MARKS_DEFAULT_MINUTES = 10;

/** The minutes a setup field asks for: blank reads as the default, the rest is floored and clamped into range. */
export function marksMinutesOf(value: number | string | null): number {
  if (value === null || value === "") return MARKS_DEFAULT_MINUTES;
  return clampToBounds(marksDurationBounds(), Number(value)).value;
}
