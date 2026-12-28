import { clockAccuracy, countDarts } from "@lib/game/around-the-clock-hits";
import {
  hasClockLives,
  showsReachedRow,
} from "@lib/game/around-the-clock-labels";
import { timedRunConfig } from "@lib/game/timed-run-play";
import {
  boardTargetLabel,
  targetAt,
} from "@modules/game/board-progression.module";
import { rulesOf } from "@modules/game/around-the-clock.engine.module";
import type { AroundTheClockEngineConfig } from "@lib/types";
import type {
  AroundTheClockRules,
  AroundTheClockSeatState,
  TurnFact,
} from "@modules/types";
import type { AroundTheClockSeatResult } from "./types";

/** Where a seat stood at the end: its target, or its segment on a Car Rally course. */
function reachedLabel(
  rules: AroundTheClockRules,
  seat: AroundTheClockSeatState,
): string {
  return rules.hitsPerTarget
    ? `${Math.min(seat.targetIndex + 1, rules.path.length)} of ${rules.path.length}`
    : boardTargetLabel(targetAt(rules.path, seat.targetIndex));
}

/** The target a seat ended on, for the runs whose results show it; else `null`. */
function targetAtEndOf(
  config: AroundTheClockEngineConfig,
  seat: AroundTheClockSeatState,
): string | null {
  const isShown =
    timedRunConfig(config) !== null ||
    hasClockLives(config) ||
    showsReachedRow(config);
  return isShown ? reachedLabel(rulesOf(config), seat) : null;
}

/** One seat's results: its lives, laps, accuracy and where it stood at the end. */
export function clockSeatResult(
  seat: AroundTheClockSeatState,
  turns: readonly TurnFact[],
  config: AroundTheClockEngineConfig,
): AroundTheClockSeatResult {
  const seatTurns = turns.filter(
    (turn) => turn.participantRef === seat.participantRef,
  );
  const out = seat.status === "OUT";
  return {
    ...(seat.lives === undefined ? {} : { lives: seat.lives }),
    ...(seat.lives === undefined && !out ? {} : { out }),
    laps: timedRunConfig(config) ? seat.laps : null,
    targetAtEnd: targetAtEndOf(config, seat),
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    turns: seatTurns.length,
    accuracy: clockAccuracy(config, seatTurns),
    totalDarts: countDarts(seatTurns),
  };
}
