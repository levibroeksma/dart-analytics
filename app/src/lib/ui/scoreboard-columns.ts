import type { ScoreboardContent } from "./types";

const COLUMNS: Record<ScoreboardContent, string> = {
  tiles:
    "phone-wide:grid-cols-scoreboard-wide tablet-wide:grid-cols-1 tablet-wide:grid-rows-fill",
  table:
    "phone-wide:grid-cols-scoreboard-rows tablet-wide:grid-cols-1 tablet-wide:grid-rows-fill",
  marks:
    "phone-wide:grid-cols-scoreboard-marks tablet-wide:grid-cols-1 tablet-wide:grid-rows-score tablet-wide:gap-y-5 tablet-wide:marks-numerals",
};

const UNDER_SCORE =
  "tablet-wide:border-t tablet-wide:border-l-0 tablet-wide:pt-5 tablet-wide:pl-0";

const FIGURES: Record<ScoreboardContent, string> = {
  tiles: `${UNDER_SCORE} tablet-wide:grid tablet-wide:grid-cols-stat-tiles`,
  table: `${UNDER_SCORE} tablet:*:zoom-115 tablet-wide:*:zoom-145`,
  marks: UNDER_SCORE,
};

/**
 * A seat card's columns on a phone on its side: a table gets the wider one,
 * mark rows get two thirds of the card. On a tablet in landscape all of them
 * go below the score.
 */
export function scoreboardColumns(content: ScoreboardContent): string {
  return COLUMNS[content];
}

/**
 * The figures' box beside the score. On a tablet in landscape it lies below
 * the score: tiles side by side, a table drawn larger, or mark rows.
 */
export function scoreboardFigures(content: ScoreboardContent): string {
  return FIGURES[content];
}
