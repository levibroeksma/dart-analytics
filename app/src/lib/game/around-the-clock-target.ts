import { activeSeatStateOf } from "@lib/game/play-screen.data";
import { activeTargetOf } from "@modules/game/around-the-clock.engine.module";
import type { AroundTheClockEngineConfig } from "@lib/types";
import type {
  AroundTheClockSeatState,
  BoardTarget,
  ClockTarget,
} from "@modules/types";
import type { AroundTheClockPlayContext } from "./types";

/** The DartBot's target, on the paths it plays: none has an outer bull. */
export function clockBotTargetOf(
  seat: AroundTheClockSeatState,
  config: AroundTheClockEngineConfig,
): BoardTarget {
  const target = activeTargetOf(seat, config);
  if (target.kind === "OUTER_BULL") {
    throw new Error("the DartBot plays no path with an outer bull target");
  }
  return target;
}

/** The active seat's target; null before the config loads. */
function activeTarget(context: AroundTheClockPlayContext): ClockTarget | null {
  const seat = context.activeSeatState();
  return seat && activeTargetOf(seat, context.$store.game.configSnapshot!);
}

/** The active seat and what its target tells the tap keys. */
export const aroundTheClockTarget = {
  activeSeatState(
    this: AroundTheClockPlayContext,
  ): AroundTheClockSeatState | null {
    return activeSeatStateOf(this.state()) ?? null;
  },

  isBullVisit(this: AroundTheClockPlayContext): boolean {
    const target = activeTarget(this);
    return target !== null && !("number" in target);
  },

  /** The active target's number alone (`20` for `T20`), for the S/D/T keys; blank on a bull. */
  currentTargetNumber(this: AroundTheClockPlayContext): string {
    const target = activeTarget(this);
    return target && "number" in target ? String(target.number) : "";
  },
};
