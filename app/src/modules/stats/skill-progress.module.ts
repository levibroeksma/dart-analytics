import { SKILL_GROUP_DARTS, SKILL_VERDICT_MM } from "@lib/stats/constants";
import type {
  SkillComparison,
  SkillVerdict,
  SkillWindow,
} from "@modules/types";

/** The darts of a visit, first to third. */
export const VISIT_DARTS = [1, 2, 3] as const;

/** The middle value, the mean of the two middle ones for an even count, `null` for none. */
export function median(values: readonly number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = sorted.length >> 1;
  return sorted.length % 2 === 1
    ? sorted[middle]!
    : (sorted[middle - 1]! + sorted[middle]!) / 2;
}

function verdictOf(
  latest: SkillWindow,
  previous: SkillWindow,
): SkillVerdict | null {
  if (latest.medianMm === null || previous.medianMm === null) return null;
  const closer = previous.medianMm - latest.medianMm;
  if (closer >= SKILL_VERDICT_MM) return "BETTER";
  return closer <= -SKILL_VERDICT_MM ? "WORSE" : "SAME";
}

/**
 * The latest group of a skill's darts against the group before it, each
 * summed up by `windowOf`. `rows` are newest first; below two full groups
 * every row is the latest group and there is nothing to compare with.
 */
export function compareGroups<Row, Window extends SkillWindow>(
  rows: readonly Row[],
  windowOf: (rows: readonly Row[]) => Window,
): SkillComparison<Window> {
  if (rows.length < 2 * SKILL_GROUP_DARTS) {
    return { latest: windowOf(rows), previous: null, verdict: null };
  }
  const latest = windowOf(rows.slice(0, SKILL_GROUP_DARTS));
  const previous = windowOf(
    rows.slice(SKILL_GROUP_DARTS, 2 * SKILL_GROUP_DARTS),
  );
  return { latest, previous, verdict: verdictOf(latest, previous) };
}
