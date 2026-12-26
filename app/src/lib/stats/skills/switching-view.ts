import {
  clamp,
  counted,
  NONE,
  percentOf,
  percentText,
  rateOf,
  skillHero,
} from "@lib/stats/skills/skill-view";
import { describeDrift } from "@lib/stats/x01/drift-describe";
import type {
  FullVisitsView,
  LandedTrebles,
  RandomTargetsFigure,
  SkillHero,
  SkillWording,
  SwitchingDriftRow,
} from "@lib/types";
import { BULL_TARGET_NUMBER } from "@modules/game/board-progression.module";
import type {
  RandomTargetsProgress,
  SwitchingAim,
  SwitchingAimProgress,
  SwitchingBed,
} from "@modules/types";

const BED_PREFIX = { segment: "", double: "D", treble: "T" } as const;
const DRIFT_TRACK_MM = 30;
const DRIFT_POINT_MM = 13;

const WORDING: Record<SwitchingAim, SkillWording> = {
  segment: {
    distanceLabel: "Sideways",
    judgedOn: "distance to the middle of the segment",
    targets: "segments",
  },
  double: {
    distanceLabel: "Distance",
    judgedOn: "distance",
    targets: "doubles",
  },
  treble: {
    distanceLabel: "Distance",
    judgedOn: "distance",
    targets: "trebles",
  },
};

/** What counts as a hit, per aim. */
export const HIT_RULES: Record<SwitchingAim, string> = {
  segment: "The right number counts, in any ring",
  double: "Only the exact double counts",
  treble: "Only the exact treble counts",
};

/** The hero of one aim. */
export function switchingHero(
  progress: SwitchingAimProgress,
  aim: SwitchingAim,
): SkillHero {
  return skillHero(progress, WORDING[aim]);
}

/** The trebles among the latest segment hits; `null` for the other aims. */
export function landedTrebles(
  { latest }: SwitchingAimProgress,
  aim: SwitchingAim,
): LandedTrebles | null {
  if (aim !== "segment" || latest.hits === 0) return null;
  return {
    count: `${latest.trebles}`,
    detail: `of ${counted(latest.hits, "hit")}`,
  };
}

function targetName(number: number): string {
  return number === BULL_TARGET_NUMBER ? "the bull" : `the ${number}`;
}

/** Names the targets when each dart of the visit nearly always had its own; else `null`. */
export function dartTargetsNote(
  { byDart }: SwitchingAimProgress,
  aim: SwitchingAim,
): string | null {
  const targets = byDart.map(({ target }) => target).filter((t) => t !== null);
  const distinct = new Set(targets).size === byDart.length;
  if (aim !== "segment" || targets.length < byDart.length || !distinct) {
    return null;
  }
  const [first, second, third] = targets.map(targetName);
  return `Dart 1 was nearly always at ${first}, dart 2 at ${second} and dart 3 at ${third}.`;
}

function byDarts(a: SwitchingBed, b: SwitchingBed): number {
  return b.darts - a.darts || b.number - a.number;
}

function byRate(a: SwitchingBed, b: SwitchingBed): number {
  return rateOf(b) - rateOf(a) || byDarts(a, b);
}

function sidewaysText(
  mm: number,
  { left, right }: NonNullable<SwitchingBed["sides"]>,
): string {
  const rounded = Math.round(Math.abs(mm));
  const towards = mm < 0 ? left : right;
  return rounded === 0
    ? "in the middle"
    : `${rounded} mm to the ${towards.number}`;
}

function driftText({ drift, sides }: SwitchingBed): string {
  if (drift === null) return NONE;
  return sides ? sidewaysText(drift.x, sides) : describeDrift(drift.x, drift.y);
}

function sideLabel({
  number,
  misses,
}: NonNullable<SwitchingBed["sides"]>["left"]): string {
  return `${number}: ${misses} ${misses === 1 ? "miss" : "misses"}`;
}

function trackOf({ drift, sides }: SwitchingBed): SwitchingDriftRow["track"] {
  if (drift === null || sides === null) return null;
  return {
    marker: clamp(50 + percentOf(drift.x, 2 * DRIFT_TRACK_MM), 2, 98),
    left: sideLabel(sides.left),
    right: sideLabel(sides.right),
  };
}

function pointOf({ drift, sides }: SwitchingBed): SwitchingDriftRow["point"] {
  if (drift === null || sides !== null) return null;
  return {
    x: clamp(drift.x, -DRIFT_POINT_MM, DRIFT_POINT_MM),
    y: clamp(drift.y, -DRIFT_POINT_MM, DRIFT_POINT_MM),
  };
}

/** Every target of one aim with its drift: segments by darts thrown, doubles and trebles by hit rate. */
export function switchingDrift(
  { beds }: SwitchingAimProgress,
  aim: SwitchingAim,
): SwitchingDriftRow[] {
  return [...beds].sort(aim === "segment" ? byDarts : byRate).map((bed) => ({
    name:
      bed.number === BULL_TARGET_NUMBER
        ? "Bull"
        : `${BED_PREFIX[aim]}${bed.number}`,
    rate: percentText(bed.hits, bed.darts),
    detail: `${bed.hits} of ${bed.darts}`,
    text: driftText(bed),
    track: trackOf(bed),
    point: pointOf(bed),
  }));
}

/** How often all three darts of a visit hit; `null` without a visit to count. */
export function fullVisits({
  visits,
}: SwitchingAimProgress): FullVisitsView | null {
  if (visits === null) return null;
  const total = visits.reduce((sum, count) => sum + count, 0);
  const full = visits.at(-1) ?? 0;
  return {
    rate: percentText(full, total),
    detail: `${full} of ${counted(total, "visit")}`,
    rows: visits
      .map((count, hits) => ({
        name: counted(hits, "hit"),
        visits: count,
        width: percentOf(count, total),
      }))
      .reverse(),
  };
}

/** The Random Targets card's three figures; none before its first dart. */
export function randomTargetsFigures({
  single,
  bull,
  visits,
  fullVisits: full,
}: RandomTargetsProgress): RandomTargetsFigure[] {
  if (single.darts + bull.darts + visits === 0) return [];
  const figure = (label: string, part: number, whole: number) => ({
    label,
    rate: percentText(part, whole),
    detail: `${part} of ${whole}`,
  });
  return [
    figure("Single", single.hits, single.darts),
    figure("Bull", bull.hits, bull.darts),
    figure("Full visits", full, visits),
  ];
}
