import { tagsForGameType } from "@lib/stats/section-registry";
import { parseTargetKey, parseWireKey } from "@lib/stats/target-key";
import type {
  AimKey,
  GameTypeKey,
  IntentZoneKey,
  SectionMeta,
  StatsTag,
} from "@lib/types";

/** The zones an inferred 501 aim can carry (`InferredAim`), each paired with its number by `parseTargetKey`'s own range rules. */
const INFERRED_AIM_ZONES: readonly IntentZoneKey[] = [
  "TREBLE",
  "SINGLE",
  "DOUBLE",
  "INNER_BULL",
  "OUTER_BULL",
];

/** Whether `value` is a key an inferred 501 aim can resolve to: `TREBLE:n`, `SINGLE:n`, `DOUBLE:n`, `INNER_BULL:25`, `OUTER_BULL:25` or a board-adjacent `WIRE:a-b`. */
function isInferredAimKey(value: string): value is AimKey {
  if (parseWireKey(value) !== null) return true;
  const parsed = parseTargetKey(value);
  return parsed !== null && INFERRED_AIM_ZONES.includes(parsed.zone);
}

/** `sectionTarget`'s result: the parsed target, or `{ error }`. */
type SectionTargetResult =
  | {
      target: { number: number; zone: IntentZoneKey } | null;
      inferredAim: AimKey | null;
    }
  | { error: string };

/** An `intent-stored` game's target: any `TargetKey`. */
function storedTarget(targetParam: string): SectionTargetResult {
  const stored = parseTargetKey(targetParam);
  if (stored === null) {
    return { error: "target must be a TargetKey on this game" };
  }
  return { target: stored, inferredAim: null };
}

/** An `intent-inferred` game's target: an inferred aim key. */
function inferredTarget(targetParam: string): SectionTargetResult {
  if (!isInferredAimKey(targetParam)) {
    return { error: "target must be an inferred aim key on this game" };
  }
  return { target: null, inferredAim: targetParam };
}

/** An `intent-derived` game's target: `NUMBER:n` or `BULL:25`. */
function derivedTarget(targetParam: string): SectionTargetResult {
  const parsed = parseTargetKey(targetParam);
  if (parsed === null || (parsed.zone !== "NUMBER" && parsed.zone !== "BULL")) {
    return { error: "target must be NUMBER:n or BULL:25 on this game" };
  }
  return { target: parsed, inferredAim: null };
}

/** Parses `targetParam` by the first intent tag the game carries, stored before inferred before derived. */
function targetForTags(
  tags: ReadonlySet<StatsTag>,
  targetParam: string,
): SectionTargetResult {
  if (tags.has("intent-stored")) return storedTarget(targetParam);
  if (tags.has("intent-inferred")) return inferredTarget(targetParam);
  if (!tags.has("intent-derived")) {
    return { error: "target requires an intent-stored game" };
  }
  return derivedTarget(targetParam);
}

/**
 * Resolves the `target` query param against a section's declared `params`
 * and the game's tags (phase-2 decision 5); `{ error }` on either mismatch,
 * `{ target: null }` when the caller sent none.
 */
export function sectionTarget(
  meta: SectionMeta,
  gameTypeKey: GameTypeKey,
  targetParam: string | undefined,
): SectionTargetResult {
  if (targetParam === undefined) return { target: null, inferredAim: null };
  if (!meta.params.includes("target")) {
    return { error: "this section does not accept target" };
  }
  return targetForTags(tagsForGameType(gameTypeKey), targetParam);
}
