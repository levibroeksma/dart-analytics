import type { ChartSpec, HeatStamp } from "@modules/types";

/** Homepage hero stat: label, headline value and its change over a window; `showDelta` false hides the change line. */
export type HomeHero = {
  label: string;
  value: string;
  delta: string;
  direction: "Up" | "Down";
  showDelta: boolean;
  window: string;
};

/** One career tile: mono key, display value, muted hint. */
export type CareerTile = { key: string; value: string; hint: string };

/** One weekday's average for the daily-average card; `day` is its letter, `value` is `null` with no darts. */
export type DailyAverage = { day: string; name: string; value: number | null };

/** The landing heatmap card: its window label and canvas stamps. */
export type HomeLanding = { window: string; stamps: HeatStamp[] };

/** The `homeSnapshot()` Alpine scope. */
export type HomeSnapshotContext = {
  loading: boolean;
  hero: HomeHero;
  careerTiles: CareerTile[];
  average: string;
  peak: string;
  dailyChart: ChartSpec | null;
  landing: HomeLanding;
  init(this: HomeSnapshotContext): Promise<void>;
};
