import { tallyScoreBands } from "@lib/game/play-visit-stats";
import { countsAsScoring } from "@lib/game/rulesets/score-training-variants";
import type { PlayerVisitFactRow, ScoreBandCounts } from "./types";

/** The real dart count where it's known, else the visit's configured max, else 3. */
export function effectiveDartsForVisit(row: PlayerVisitFactRow): number {
  if (row.dartCount > 0) return row.dartCount;
  return row.configuredMaxDartsPerTurn ?? 3;
}

export function totalDartsThrown(rows: readonly PlayerVisitFactRow[]): number {
  return rows.reduce((sum, row) => sum + effectiveDartsForVisit(row), 0);
}

/** The visits a scoring figure may read: every visit but those of a Score Training variant that does not aim for a high score. */
export function scoringVisits(
  rows: readonly PlayerVisitFactRow[],
): PlayerVisitFactRow[] {
  return rows.filter(
    (row) =>
      row.gameTypeKey !== "SCORE_TRAINING" ||
      countsAsScoring(row.configuration),
  );
}

const SCORE_BANDS = [
  { min: 100, key: "hundredPlus" },
  { min: 120, key: "oneTwentyPlus" },
  { min: 140, key: "oneFortyPlus" },
  { min: 180, key: "oneEighties" },
] as const;

export function scoreBandCounts(
  rows: readonly PlayerVisitFactRow[],
): ScoreBandCounts {
  return tallyScoreBands(
    rows.map((row) => row.totalScore),
    SCORE_BANDS,
  );
}

export function medianVisitScore(rows: readonly PlayerVisitFactRow[]): number {
  if (rows.length === 0) return 0;
  const sorted = rows.map((row) => row.totalScore).sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

function groupBySession(
  rows: readonly PlayerVisitFactRow[],
): Map<string, PlayerVisitFactRow[]> {
  const bySession = new Map<string, PlayerVisitFactRow[]>();
  for (const row of rows) {
    const list = bySession.get(row.sessionId) ?? [];
    list.push(row);
    bySession.set(row.sessionId, list);
  }
  return bySession;
}

/**
 * Whether a visit counts in career scoring figures: every other game's does,
 * a 501 visit only under straight in, double out and no clock. A snapshot
 * without the rule keys counts as standard.
 */
export function isStandardRulesVisit(row: PlayerVisitFactRow): boolean {
  if (row.gameTypeKey !== "501") return true;
  const rules = row.configuration;
  return (
    (rules?.check_in ?? "STRAIGHT_IN") === "STRAIGHT_IN" &&
    (rules?.check_out ?? "DOUBLE_OUT") === "DOUBLE_OUT" &&
    (rules?.duration_type ?? "MATCH") === "MATCH"
  );
}

const STANDARD_FIVE_OH_ONE_START = 501;

function isStandardFiveOhOne(row: PlayerVisitFactRow): boolean {
  return (
    row.gameTypeKey === "501" &&
    row.configuration?.starting_score === STANDARD_FIVE_OH_ONE_START
  );
}

/** Best per-session 3-dart average over 501 games that start from 501. */
export function highestGameAverage(
  rows: readonly PlayerVisitFactRow[],
): number {
  let highest = 0;
  for (const sessionRows of groupBySession(
    rows.filter(isStandardFiveOhOne),
  ).values()) {
    const totalScore = sessionRows.reduce(
      (sum, row) => sum + row.totalScore,
      0,
    );
    const totalDarts = sessionRows.reduce(
      (sum, row) => sum + effectiveDartsForVisit(row),
      0,
    );
    if (totalDarts === 0) continue;
    highest = Math.max(highest, (totalScore / totalDarts) * 3);
  }
  return highest;
}

export function firstNineCareerAverage(
  rows: readonly PlayerVisitFactRow[],
): number {
  const pooled: number[] = [];
  for (const sessionRows of groupBySession(rows).values()) {
    const firstThree = [...sessionRows]
      .sort((a, b) => a.turnSequence - b.turnSequence)
      .slice(0, 3);
    pooled.push(...firstThree.map((row) => row.totalScore));
  }
  if (pooled.length === 0) return 0;
  return pooled.reduce((sum, score) => sum + score, 0) / pooled.length;
}
