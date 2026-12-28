import { playPreviewSegments } from "@lib/game/play-visit";
import { accuracyDisplay } from "@lib/game/play-visit-stats";
import { targetAt } from "@modules/game/board-progression.module";
import {
  applyAroundTheClockDart,
  isClockHit,
} from "@modules/game/around-the-clock-dart.module";
import {
  initialAroundTheClockState,
  rulesOf,
} from "@modules/game/around-the-clock-rules.module";
import type { AroundTheClockEngineConfig } from "@lib/types";
import type { DartFact, DartObservation, TurnFact } from "@modules/types";
import type { AroundTheClockPreviewSegment } from "./types";

function dartObservation(dart: DartFact): DartObservation {
  return {
    hitTargetNumber: dart.hitTargetNumber,
    hitZoneKey: dart.hitZoneKey,
    locationX: dart.locationX,
    locationY: dart.locationY,
  };
}

/**
 * Replays every dart in fact-log order through the target-progression
 * rules, in step with the engine's own `deriveState`, and records whether
 * each one actually advanced the target. The tap input (`recordTap`)
 * always aims at whichever target is active, so every non-MISS tap is a
 * genuine hit — but a VISUAL_BOARD dart lands wherever the player touched
 * the board, so `hitZoneKey !== "MISS"` alone cannot tell a hit on the
 * active target from a hit on the wrong number. A Three in a Bed seat that
 * cleared its path keeps replaying: its tiebreak darts aim at the bull.
 */
function replayHits(
  config: AroundTheClockEngineConfig,
  turns: readonly TurnFact[],
): boolean[] {
  const rules = rulesOf(config);
  let state = initialAroundTheClockState(config).seats[0];
  const hits: boolean[] = [];
  for (const turn of turns) {
    for (const dart of turn.darts) {
      if (state.status !== "IN_PROGRESS" && !rules.bedRule) break;
      const observation = dartObservation(dart);
      const target = targetAt(rules.path, state.targetIndex);
      hits.push(isClockHit(rules, target, observation));
      state = applyAroundTheClockDart(state, observation, rules);
    }
  }
  return hits;
}

/** The open (or last) visit's darts, a hit for each that advanced the seat's target. */
export function clockPreviewSegments(
  config: AroundTheClockEngineConfig,
  turns: readonly TurnFact[],
  hiddenTurnKey: string | null,
): AroundTheClockPreviewSegment[] {
  const priorDarts = countDarts(turns.slice(0, -1));
  const hits = replayHits(config, turns);
  return playPreviewSegments(turns, hiddenTurnKey, (_dart, i) =>
    hits[priorDarts + i] ? "hit" : "miss",
  );
}

/** A seat's darts thrown over its own turns. */
export function countDarts(turns: readonly TurnFact[]): number {
  return turns.reduce((total, turn) => total + turn.darts.length, 0);
}

/** The share of a seat's darts that advanced its target; `0.00%` before config loads. */
export function clockAccuracy(
  config: AroundTheClockEngineConfig | null,
  turns: readonly TurnFact[],
): string {
  if (!config) return "0.00%";
  const hits = replayHits(config, turns).filter(Boolean).length;
  return accuracyDisplay(hits, countDarts(turns));
}
