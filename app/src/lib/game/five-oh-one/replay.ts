import type { FiveOhOneAnySnapshot } from "@lib/types";

/**
 * The play-again override: the V1 leg target, the V2 match format, or the V3
 * match format with its in rule, out rule and clock. Seats never ride the wire.
 */
export function fiveOhOneReplayWire(
  config: FiveOhOneAnySnapshot,
): Record<string, unknown> {
  if ("legsToWin" in config) {
    return {
      starting_score: config.startingScore,
      legs_to_win: config.legsToWin,
    };
  }
  const format = {
    starting_score: config.startingScore,
    legs: config.legs,
    sets: config.sets,
    win_by_two: config.winByTwo,
  };
  if (!("durationType" in config)) return format;
  return {
    ...format,
    check_in: config.checkIn,
    check_out: config.checkOut,
    duration_type: config.durationType,
    duration_value: config.durationValue,
  };
}
