import type { ScoreboardContent } from "./types";

const COLUMNS: Record<ScoreboardContent, string> = {
  tiles: "phone-wide:grid-cols-scoreboard-wide",
  table: "phone-wide:grid-cols-scoreboard-rows",
  marks: "phone-wide:grid-cols-2",
};

/**
 * A seat card's columns on a phone on its side: a table gets the wider one,
 * mark rows share the card equally with the score.
 */
export function scoreboardColumns(content: ScoreboardContent): string {
  return COLUMNS[content];
}
