import { doublesPathTargetLabel } from "@lib/game/doubles-path-play";
import { accuracyDisplay } from "@lib/game/play-visit-stats";
import { timedRunConfig } from "@lib/game/timed-run-play";
import { doublesPath, targetAt } from "@modules/game/board-progression.module";
import {
  bestDoublesRun,
  doublesRuns,
} from "@modules/game/doubles-training.engine.module";
import type { DoublesTrainingSnapshot } from "@lib/types";
import type {
  BoardTarget,
  DoublesRun,
  DoublesTrainingSeatState,
} from "@modules/types";
import type {
  DoublesTrainingSeatResult,
  DoublesTrainingTimedResult,
} from "./types";

/** The double a seat throws at, along the session's own target order. */
export function doublesTargetOf(
  seat: DoublesTrainingSeatState,
  config: DoublesTrainingSnapshot,
): BoardTarget {
  return targetAt(doublesPath(config.targetOrder), seat.targetIndex);
}

/** The seat's double as its tile reads it (`D16`, `BULL`). */
export function doublesTargetLabel(
  seat: DoublesTrainingSeatState,
  config: DoublesTrainingSnapshot,
): string {
  return doublesPathTargetLabel(doublesTargetOf(seat, config));
}

/** A timed seat's runs: how many it completed, the best in its mode's measure, where it stood and its darts. */
function timedStatsFor(
  seat: DoublesTrainingSeatState,
  config: DoublesTrainingSnapshot,
  dartsThrown: number,
): DoublesTrainingTimedResult {
  const runs = doublesRuns(seat.outcomes, config.mode);
  const best = bestDoublesRun(runs, config.mode);
  const bestLabel = (run: DoublesRun) =>
    config.mode === "EASY" ? `${run.hits} hits` : `${run.darts} darts`;
  return {
    runs: runs.length,
    bestRun: best && bestLabel(best),
    reached: doublesTargetLabel(seat, config),
    dartsThrown,
  };
}

/** One seat's results: its visits by the dart that hit, and a timed seat's runs. */
export function doublesTrainingSeatResult(
  config: DoublesTrainingSnapshot | null,
  seat: DoublesTrainingSeatState,
): DoublesTrainingSeatResult {
  const hitOutcomes = seat.outcomes.filter((outcome) => outcome.hit);
  const hitsOnDart = (dart: number) =>
    hitOutcomes.filter((outcome) => outcome.hitDartNumber === dart).length;
  const dartsThrown = seat.outcomes.reduce(
    (sum, outcome) => sum + (outcome.hitDartNumber ?? 3),
    0,
  );
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    hits: hitOutcomes.length,
    on1st: hitsOnDart(1),
    on2nd: hitsOnDart(2),
    on3rd: hitsOnDart(3),
    accuracy: accuracyDisplay(hitOutcomes.length, dartsThrown),
    misses: seat.outcomes.length - hitOutcomes.length,
    ...(seat.status === "LOST" ? { gameOver: true as const } : {}),
    ...(config && timedRunConfig(config)
      ? timedStatsFor(seat, config, dartsThrown)
      : {}),
  };
}
