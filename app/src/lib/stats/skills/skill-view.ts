import { SKILL_GROUP_DARTS, SKILL_VERDICT_MM } from "@lib/stats/constants";
import type { DartInVisit, SkillHero, SkillWording } from "@lib/types";
import type {
  SkillComparison,
  SkillVerdict,
  SkillWindow,
} from "@modules/types";

type DartsAndHits = { darts: number; hits: number };

/** Shown for a figure without darts. */
export const NONE = "–";
const COMPARISON_DARTS = 2 * SKILL_GROUP_DARTS;

const VERDICTS = {
  BETTER: { verdict: "Better", tone: "good" },
  SAME: { verdict: "Same", tone: "neutral" },
  WORSE: { verdict: "Worse", tone: "bad" },
} as const satisfies Record<SkillVerdict, Pick<SkillHero, "verdict" | "tone">>;

const RATE_DISAGREES =
  "Your hit rate moved the other way. Distance decides, because it is the steadier measure.";

/** `value` kept between `low` and `high`. */
export function clamp(value: number, low: number, high: number): number {
  return Math.min(Math.max(value, low), high);
}

/** A count with its noun, plural unless one. */
export function counted(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? "" : "s"}`;
}

/** `part` of `whole` in percent; 0 of 0 is 0. */
export function percentOf(part: number, whole: number): number {
  return whole === 0 ? 0 : (100 * part) / whole;
}

/** `percentOf` with one decimal; a dash for 0 of 0. */
export function percentText(part: number, whole: number): string {
  return whole === 0 ? NONE : `${percentOf(part, whole).toFixed(1)}%`;
}

function millimetres(value: number | null): string {
  return value === null ? NONE : `${value.toFixed(1)} mm`;
}

/** The hit rate in percent. */
export function rateOf({ hits, darts }: DartsAndHits): number {
  return percentOf(hits, darts);
}

/** How far the latest group moved, "1.3 mm closer"; a move that rounds to 0.0 is no change. */
function changeText(closer: number | null): string {
  if (closer === null) return NONE;
  const size = Math.abs(closer).toFixed(1);
  if (size === "0.0") return "No change";
  return `${size} mm ${closer > 0 ? "closer" : "further"}`;
}

/** Whether the hit rate went the opposite way of the verdict. */
function rateDisagrees(
  verdict: SkillVerdict | null,
  latest: SkillWindow,
  previous: SkillWindow,
): boolean {
  const change = rateOf(latest) - rateOf(previous);
  return verdict === "BETTER" ? change < 0 : verdict === "WORSE" && change > 0;
}

/** The marker's place on the scale in percent: the verdict limits sit at 25 and 75. */
function markerAt(closer: number | null): number | null {
  return closer === null
    ? null
    : clamp(50 + (closer / SKILL_VERDICT_MM) * 25, 2, 98);
}

function comparisonOf(
  { latest, verdict }: SkillComparison,
  previous: SkillWindow,
  { distanceLabel, judgedOn }: SkillWording,
): SkillHero["comparison"] {
  const closer =
    latest.medianMm === null || previous.medianMm === null
      ? null
      : previous.medianMm - latest.medianMm;
  return {
    distanceLabel,
    distance: millimetres(latest.medianMm),
    change: changeText(closer),
    previousRate: percentText(previous.hits, previous.darts),
    previousDistance: millimetres(previous.medianMm),
    marker: markerAt(closer),
    sentence: rateDisagrees(verdict, latest, previous)
      ? RATE_DISAGREES
      : `Judged on ${judgedOn}. It counts as better from ${SKILL_VERDICT_MM} mm closer.`,
  };
}

function untilComparisonOf(
  darts: number,
  targets: string,
): SkillHero["untilComparison"] {
  const missing = Math.max(COMPARISON_DARTS - darts, 0);
  return {
    count: `${darts} / ${COMPARISON_DARTS}`,
    width: percentOf(darts, COMPARISON_DARTS),
    sentence: `${missing} more routine ${missing === 1 ? "dart" : "darts"} at ${targets}, and you can see whether you are improving.`,
  };
}

/** A skill section's hero: the latest hit rate and whether the darts land closer than before. */
export function skillHero(
  progress: SkillComparison & { darts: number },
  wording: SkillWording,
): SkillHero {
  const { latest, previous, verdict } = progress;
  const total = counted(progress.darts, "dart");
  const rate = percentText(latest.hits, latest.darts);
  if (previous === null) {
    return {
      scope: "All darts so far",
      total,
      rate,
      verdict: "Too few darts",
      tone: "neutral",
      comparison: null,
      untilComparison: untilComparisonOf(latest.darts, wording.targets),
    };
  }
  return {
    scope: `Last ${latest.darts} vs ${previous.darts} before`,
    total,
    rate,
    ...(verdict === null
      ? { verdict: "No distance", tone: "neutral" as const }
      : VERDICTS[verdict]),
    comparison: comparisonOf(progress, previous, wording),
    untilComparison: null,
  };
}

const DART_NAMES = ["1st", "2nd", "3rd"];

/** The hit rate of each dart in the visit; a bar is relative to the best dart. */
export function dartsInVisit(
  byDart: readonly (DartsAndHits & { dartNumber: number })[],
): DartInVisit[] {
  const top = Math.max(...byDart.map(rateOf));
  return byDart.map((dart) => ({
    name: DART_NAMES[dart.dartNumber - 1]!,
    rate: percentText(dart.hits, dart.darts),
    width: percentOf(rateOf(dart), top),
    best: top > 0 && rateOf(dart) === top,
  }));
}
