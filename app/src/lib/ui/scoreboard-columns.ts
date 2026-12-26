import type { ScoreboardContent } from "./types";

const COLUMNS: Record<ScoreboardContent, string> = {
  tiles: "phone-wide:grid-cols-scoreboard-wide",
  table: "phone-wide:grid-cols-scoreboard-rows",
  marks: "phone-wide:grid-cols-scoreboard-marks",
};

/**
 * A seat card's columns on a phone on its side: a table gets the wider one,
 * mark rows get two thirds of the card.
 */
export function scoreboardColumns(content: ScoreboardContent): string {
  return COLUMNS[content];
}
