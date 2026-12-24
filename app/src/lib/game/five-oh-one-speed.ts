import { clampToBounds } from "./duration-clamp";

/** Speed 501's clock bounds, shared by `FiveOhOneV3Config` and the setup stepper. */
export const SPEED_MINUTES_MIN = 3;
export const SPEED_MINUTES_MAX = 30;
export const SPEED_MINUTES_DEFAULT = 10;

/** Clamps the typed minutes into the clock's bounds; a blank field gives the minimum. */
export function clampSpeedMinutes(value: unknown): {
  value: number;
  clamped: boolean;
} {
  return clampToBounds(
    { min: SPEED_MINUTES_MIN, max: SPEED_MINUTES_MAX },
    value,
  );
}
