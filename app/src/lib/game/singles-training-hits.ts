import {
  BULL_TARGET_NUMBER,
  numbersPath,
  targetAt,
} from "@modules/game/board-progression.module";
import {
  activeTargetOf,
  applySinglesTrainingDart,
  initialSinglesTrainingState,
  isTimedSingles,
} from "@modules/game/singles-training.engine.module";
import type { Seated } from "@lib/types";
import type {
  BoardTarget,
  DartFact,
  DartZoneKey,
  TurnFact,
} from "@modules/types";
import type { SinglesConfigSnapshot } from "./types";

type TargetHitCategory = "SINGLE" | "DOUBLE" | "TREBLE";

type RingCategories = Partial<Record<DartZoneKey, TargetHitCategory>>;

/** The ring each zone counts as, on a number and on the bull; a zone in neither is a miss. */
const RING_OF_ZONE: Record<"number" | "bull", RingCategories> = {
  number: {
    SINGLE: "SINGLE",
    INNER_SINGLE: "SINGLE",
    OUTER_SINGLE: "SINGLE",
    DOUBLE: "DOUBLE",
    TREBLE: "TREBLE",
  },
  bull: { OUTER_BULL: "SINGLE", INNER_BULL: "DOUBLE" },
};

/**
 * Which ring `dart` hit on `target`, or `null` when it landed on a different
 * number, a bounce-out/outer-ring zone, or missed the board entirely — the
 * same "on target" rule `scoresOn` reads, but independent of
 * configured point values so a 0-point ring still counts as a hit.
 */
export function targetHitCategory(
  target: BoardTarget,
  dart: DartFact,
): TargetHitCategory | null {
  const isBull = target.kind === "BULL";
  const number = isBull ? BULL_TARGET_NUMBER : target.number;
  if (dart.hitTargetNumber !== number) return null;
  return RING_OF_ZONE[isBull ? "bull" : "number"][dart.hitZoneKey] ?? null;
}

/**
 * The target each of `turns` was thrown at, and whether the visit ended a
 * timed run. An untimed run visits every target once, so a turn's own array
 * index names it; a timed run starts over, after a failed visit too, so its
 * targets are read off a replay of the one seat.
 */
export function replayVisits(
  turns: readonly TurnFact[],
  config: SinglesConfigSnapshot,
): { target: BoardTarget; endsRun: boolean }[] {
  const seated = config as Seated<SinglesConfigSnapshot>;
  if (!isTimedSingles(seated)) {
    const path = numbersPath(config.targetOrder);
    return turns.map((_, i) => ({ target: targetAt(path, i), endsRun: false }));
  }
  let seat = initialSinglesTrainingState(seated).seats[0];
  return turns.map((turn) => {
    const before = seat;
    for (const dart of turn.darts)
      seat = applySinglesTrainingDart(seated, seat, dart);
    return {
      target: activeTargetOf(before, seated),
      endsRun: seat.runs?.ended !== before.runs?.ended,
    };
  });
}

/**
 * Per-ring on-target hit counts across `turns`, plus `misses` for every dart
 * that did not hit its own turn's target — a bounce-out, an outer-ring hit,
 * or a different number all count as a miss here, never toward a ring they
 * didn't actually complete.
 */
export function targetHitCounts(
  turns: readonly TurnFact[],
  config: SinglesConfigSnapshot,
): { singles: number; doubles: number; trebles: number; misses: number } {
  const visits = replayVisits(turns, config);
  const categories = turns.flatMap(({ darts }, index) =>
    darts.map((dart) => targetHitCategory(visits[index].target, dart)),
  );
  const count = (wanted: TargetHitCategory | null) =>
    categories.filter((category) => category === wanted).length;
  return {
    singles: count("SINGLE"),
    doubles: count("DOUBLE"),
    trebles: count("TREBLE"),
    misses: count(null),
  };
}
