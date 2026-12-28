import { boardTargetLabel } from "@modules/game/board-progression.module";
import { rulesOf } from "@modules/game/around-the-clock.engine.module";
import type { AroundTheClockEngineConfig } from "@lib/types";
import type { AroundTheClockSeatState, ClockTarget } from "@modules/types";

const VARIANT_TITLES = {
  CLOCK: "Around the Clock",
  THREE_IN_A_BED: "Three in a Bed",
  CHASE_THE_DRAGON: "Chase the Dragon",
  CAR_RALLY: "Car Rally",
} as const;

/** Whether the run is played with lives (Nine Lives). */
export function hasClockLives(config: AroundTheClockEngineConfig): boolean {
  return "lives" in config && config.lives !== null;
}

/** Whether an untimed run without lives can end with a seat short of its path's end. */
export function showsReachedRow(config: AroundTheClockEngineConfig): boolean {
  const { gameOver, race, bedRule } = rulesOf(config);
  return Boolean(gameOver || race || bedRule);
}

/** The name of the game a snapshot plays: its variant, or Nine Lives when lives are on. */
export function clockTitle(config: AroundTheClockEngineConfig): string {
  if (hasClockLives(config)) return "Nine Lives";
  return "variant" in config
    ? VARIANT_TITLES[config.variant]
    : VARIANT_TITLES.CLOCK;
}

/** Whether the seat is in its Three in a Bed tiebreak: it cleared the path and the match goes on. */
function isBedTiebreak(
  config: AroundTheClockEngineConfig,
  seat: Pick<AroundTheClockSeatState, "status">,
): boolean {
  return (
    rulesOf(config).bedRule !== undefined &&
    config.seats.length > 1 &&
    seat.status === "COMPLETE"
  );
}

/** A path's first and last target before its bull (`1 → 20`, `T10 → T20`). */
function pathSpan(path: readonly ClockTarget[]): string {
  const labels = path
    .filter(({ kind }) => kind !== "BULL" && kind !== "OUTER_BULL")
    .map(boardTargetLabel);
  return `${labels[0]} → ${labels.at(-1)}`;
}

/** Where a seat stands before the state holds it. */
const PATH_START = {
  targetIndex: 0,
  laps: 0,
  status: "IN_PROGRESS",
} as const;

/**
 * Where a seat stands, as subtitle parts: the lap and path ends of a clock
 * (`Lap 2`, `1 → 20`), the segment of a Car Rally course (`Segment 3 of 10`),
 * the path ends of the other variants, or `Tiebreak`.
 */
export function clockProgressParts(
  config: AroundTheClockEngineConfig,
  seat: AroundTheClockSeatState | null | undefined,
): string[] {
  const { path, hitsPerTarget } = rulesOf(config);
  const at = seat ?? PATH_START;
  if (hitsPerTarget) {
    const segment = Math.min(at.targetIndex + 1, path.length);
    return [`Segment ${segment} of ${path.length}`];
  }
  if (isBedTiebreak(config, at)) return ["Tiebreak"];
  if ("variant" in config && config.variant !== "CLOCK") {
    return [pathSpan(path)];
  }
  return [`Lap ${at.laps + 1}`, pathSpan(path)];
}
