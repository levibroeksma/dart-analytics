import {
  GAME_TYPE_BY_RULESET,
  STATS_TAGS,
} from "@lib/game/rulesets/capabilities";
import { MIN_ROW_SAMPLE, MIN_TARGET_SAMPLE } from "@lib/stats/constants";
import { tallyDoublesTraining } from "@lib/stats/doubles/doubles-training-rows";
import { loadGameSection } from "@lib/stats/load-game-section";
import { sectionsForGame } from "@lib/stats/section-registry";
import { heatmapWindow } from "@lib/stats/sections/score-trend-window";
import { sumAimRows } from "@lib/stats/x01/aim-rows";
import { doublesCard } from "@lib/stats/x01/doubles-card";
import type {
  GameTypeKey,
  MissSide,
  RulesetVersionKey,
  SectionId,
  StatTipRow,
} from "@lib/types";
import type {
  AimCountMetrics,
  MissDirectionMetrics,
  TargetAccuracyMetrics,
} from "@modules/types";

const TIP_RANGE = "90d";

const SIDE_FIX: Readonly<Record<MissSide, string>> = {
  left: "to the right",
  right: "to the left",
  high: "lower",
  low: "higher",
};
const SIDES = Object.keys(SIDE_FIX) as MissSide[];

function sumOf(values: readonly number[]): number {
  return values.reduce((sum, value) => sum + value, 0);
}

function byRate(a: StatTipRow, b: StatTipRow): number {
  return a.hits * b.darts - b.hits * a.darts;
}

/** The hardest and the best target among those with `MIN_TARGET_SAMPLE` darts; none while every rate is equal. */
function rateTips(rows: readonly StatTipRow[], finishing: boolean): string[] {
  const measured = rows
    .filter((row) => row.darts >= MIN_TARGET_SAMPLE)
    .sort(byRate);
  const hardest = measured[0];
  const best = measured.at(-1);
  if (!hardest || !best || byRate(hardest, best) === 0) return [];
  const noun = finishing ? "double" : "target";
  const [avoid, trust] = finishing
    ? ["Leave another one when you can.", "Leave it when you can."]
    : ["Take your time there.", "Throw every dart like that."];
  return [
    `${hardest.label} is your hardest ${noun} lately: ${hardest.hits} hits in ${hardest.darts} darts. ${avoid}`,
    `${best.label} is your best ${noun} lately: ${best.hits} hits in ${best.darts} darts. ${trust}`,
  ];
}

/** The side that takes over half of the target's misses, from `MIN_ROW_SAMPLE` misses. */
function leaningSide(row: StatTipRow): MissSide | null {
  const total = sumOf(Object.values(row.sides));
  if (total < MIN_ROW_SAMPLE) return null;
  return SIDES.find((side) => row.sides[side] * 2 > total) ?? null;
}

/** The leaning side of the target with the most darts missed to one side. */
function sideTips(rows: readonly StatTipRow[]): string[] {
  const [top] = rows
    .flatMap((row) => {
      const side = leaningSide(row);
      return side === null ? [] : [{ row, side, darts: row.sides[side] }];
    })
    .sort((a, b) => b.darts - a.darts);
  if (!top) return [];
  return [
    `Most of your misses at ${top.row.label} go ${top.side}. Aim a touch ${SIDE_FIX[top.side]}.`,
  ];
}

/**
 * The tips a player's own numbers support: the hardest target, the best
 * target and the side most misses fall on. `finishing` words them for a
 * checkout game, where the player picks the double. A tip the sample is too
 * small for is left out.
 */
export function statTips(
  rows: readonly StatTipRow[],
  finishing: boolean,
): string[] {
  return [...rateTips(rows, finishing), ...sideTips(rows)];
}

async function metricsOf<M>(
  gameTypeKey: GameTypeKey,
  sectionId: SectionId,
  range: { from: string; to: string },
) {
  const series = await loadGameSection<M>(gameTypeKey, sectionId, {
    ...range,
    bucket: "none",
  });
  return series.buckets;
}

/** 501's rows, from the aims inferred at a finish; sector 0 is up, clockwise in eighths. */
async function inferredRows(range: {
  from: string;
  to: string;
}): Promise<StatTipRow[]> {
  const buckets = await metricsOf<AimCountMetrics>(
    "501",
    "double-accuracy",
    range,
  );
  return doublesCard(sumAimRows(buckets)).rows.map(
    ({ label, darts, hits, sectors }) => ({
      label,
      darts,
      hits,
      sides: {
        high: sectors[0],
        right: sumOf(sectors.slice(1, 4)),
        low: sectors[4],
        left: sumOf(sectors.slice(5)),
      },
    }),
  );
}

async function targetRows(
  gameTypeKey: GameTypeKey,
  accuracyId: SectionId,
  range: { from: string; to: string },
  withMisses: boolean,
): Promise<StatTipRow[]> {
  const [accuracy, misses] = await Promise.all([
    metricsOf<TargetAccuracyMetrics>(gameTypeKey, accuracyId, range),
    withMisses
      ? metricsOf<MissDirectionMetrics>(gameTypeKey, "miss-direction", range)
      : [],
  ]);
  const keys = new Set(accuracy.flatMap(({ metrics }) => Object.keys(metrics)));
  return tallyDoublesTraining({ accuracy, misses, loose: [] }, keys).map(
    ({ label, darts, hits, left, right, high, low }) => ({
      label,
      darts,
      hits,
      sides: { left, right, high, low },
    }),
  );
}

async function rowsFor(
  gameTypeKey: GameTypeKey,
  now: Date,
): Promise<StatTipRow[]> {
  const range = heatmapWindow(TIP_RANGE, now);
  const offered = sectionsForGame(gameTypeKey);
  if (offered.includes("double-accuracy")) return inferredRows(range);
  const accuracyId = (["target-accuracy", "double-performance"] as const).find(
    (id) => offered.includes(id),
  );
  if (!accuracyId) return [];
  const withMisses = offered.includes("miss-direction");
  return targetRows(gameTypeKey, accuracyId, range, withMisses);
}

/**
 * The statistics tips for a ruleset or routine game-step key, over the last
 * 90 days. A key without per-target statistics, or a failed read, gives none:
 * the fixed tips stand on their own.
 */
export async function loadStatTips(
  key: string | null | undefined,
  now: Date = new Date(),
): Promise<string[]> {
  const ruleset = key?.replace(/^GAME:/, "") as RulesetVersionKey;
  const gameTypeKey = GAME_TYPE_BY_RULESET[ruleset];
  if (!gameTypeKey) return [];
  try {
    const rows = await rowsFor(gameTypeKey, now);
    return statTips(rows, STATS_TAGS[ruleset].includes("checkout"));
  } catch {
    return [];
  }
}
