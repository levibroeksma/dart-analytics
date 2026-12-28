import { clockAccuracy } from "@lib/game/around-the-clock-hits";
import { seatLabelReadouts, seatReadouts } from "@lib/game/play-screen.data";
import { boardTargetLabel } from "@modules/game/board-progression.module";
import { dartsInBed } from "@modules/game/track-policies";
import {
  activeTargetOf,
  rulesOf,
} from "@modules/game/around-the-clock.engine.module";
import type { AroundTheClockEngineConfig } from "@lib/types";
import type { AroundTheClockSeatState, TurnFact } from "@modules/types";
import type { AroundTheClockPlayContext } from "./types";

type Context = AroundTheClockPlayContext;

/** Hits the seat still needs in its open visit (`2 to hit`), or its darts in one bed (`1 of 3 in bed`); blank on Easy, where any hit advances. */
function hitsToGo(
  seat: AroundTheClockSeatState,
  config: AroundTheClockEngineConfig,
): string {
  const { hitsRequired, bedRule } = rulesOf(config);
  if (bedRule)
    return `${dartsInBed(seat.bed?.rings ?? [], bedRule)} of 3 in bed`;
  if (hitsRequired === 0) return "";
  return `${Math.max(hitsRequired - seat.hitsThisVisit, 0)} to hit`;
}

/** Hits the seat still needs to clear its Car Rally segment, kept between visits; blank in every other game. */
function hitsToClear(
  seat: AroundTheClockSeatState,
  config: AroundTheClockEngineConfig,
): string {
  const needed = rulesOf(config).hitsPerTarget?.[seat.targetIndex];
  if (needed === undefined) return "";
  return `${needed - (seat.hitsOnTarget ?? 0)} to hit`;
}

function ownTurns(seat: AroundTheClockSeatState, context: Context): TurnFact[] {
  return context.$store.game.turns.filter(
    (turn) => turn.participantRef === seat.participantRef,
  );
}

/** A reader over the seat and the loaded config; a folded seat always has one. */
function withConfig(
  read: (
    seat: AroundTheClockSeatState,
    config: AroundTheClockEngineConfig,
  ) => string,
) {
  return (seat: AroundTheClockSeatState, context: Context) =>
    read(seat, context.$store.game.configSnapshot!);
}

/** The Around the Clock tiles, each per seat and for the active seat. */
export const aroundTheClockReadouts = {
  ...seatLabelReadouts<Context, AroundTheClockSeatState, "currentTarget">({
    currentTarget: withConfig((seat, config) =>
      boardTargetLabel(activeTargetOf(seat, config)),
    ),
  }),

  ...seatReadouts<Context, AroundTheClockSeatState, "turnsSoFar">(
    { turnsSoFar: (seat, context) => String(ownTurns(seat, context).length) },
    "0",
  ),

  ...seatReadouts<Context, AroundTheClockSeatState, "accuracy">(
    {
      accuracy: (seat, context) =>
        clockAccuracy(
          context.$store.game.configSnapshot,
          ownTurns(seat, context),
        ),
    },
    "0.00%",
  ),

  ...seatReadouts<
    Context,
    AroundTheClockSeatState,
    "livesLeft" | "hitsToGo" | "hitsToClear"
  >({
    livesLeft: (seat) => String(seat.lives ?? ""),
    hitsToGo: withConfig(hitsToGo),
    hitsToClear: withConfig(hitsToClear),
  }),
};
