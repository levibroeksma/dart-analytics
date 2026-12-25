import { clampToBounds } from "./duration-clamp";

/** The DURATION choices of a game that plays untimed or against the clock. */
export const TIMED_RUN_DURATIONS = [
  { value: "UNTIMED", label: "Untimed" },
  { value: "MINUTES", label: "Timed" },
];

/**
 * A timed run's minute bounds, shared by the config schemas, the setup forms
 * and the routine hooks of Around the Clock, Singles Training, Shanghai,
 * Baseball Darts and the marks games. MINUTES is the only clampable mode.
 */
export function timedRunMinuteBounds(): { min: number; max: number } {
  return { min: 3, max: 30 };
}

/** Minutes used when a timed run has no typed value. */
export const TIMED_RUN_DEFAULT_MINUTES = 10;

/**
 * Floors finite numbers, then clamps into the inclusive minute bounds.
 * Non-finite / non-number inputs clamp to the minimum.
 */
export function clampTimedRunMinutes(value: unknown): {
  value: number;
  clamped: boolean;
} {
  return clampToBounds(timedRunMinuteBounds(), value);
}

/** A timed run's minutes from a setup form: blank reads as the default, the rest is clamped into range and written back to the form. */
export function takeTimedRunMinutes(form: {
  durationValue: number | string | null;
}): number {
  const typed =
    form.durationValue === null || form.durationValue === ""
      ? TIMED_RUN_DEFAULT_MINUTES
      : form.durationValue;
  const { value } = clampTimedRunMinutes(typed);
  form.durationValue = value;
  return value;
}
