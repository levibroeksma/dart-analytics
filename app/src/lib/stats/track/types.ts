import type { DoublesTrainingRow } from "../doubles/types";

/** How the Track games table is ordered: by target, or by hit rate lowest first. */
export type TrackSort = "target" | "rate";

/** The Track games card: its rows plus the best, most failed and weakest targets among rows of enough darts. */
export type TrackGamesCard = {
  best: DoublesTrainingRow | null;
  worst: DoublesTrainingRow | null;
  weakest: DoublesTrainingRow[];
  darts: number;
  rows: DoublesTrainingRow[];
};

/** One summary tile above the Track games table. */
export type TrackTile = { title: string; value: string; detail: string };

/** Whether a tile's change is an improvement: `neutral` with no change to show. */
export type TileTone = "good" | "bad" | "neutral";

/** A comparison tile with its change coloured: `change` is the detail's signed change with an arrow, or `null` when there is none. */
export type TonedTile = TrackTile & { tone: TileTone; change: string | null };
