/** The side of a target a dart lands on, in the board's own frame. */
export type MissSide = "left" | "right" | "high" | "low";

/** One target as the statistics tips read it: darts aimed at it, hits, and its misses per side. */
export type StatTipRow = {
  label: string;
  darts: number;
  hits: number;
  sides: Record<MissSide, number>;
};
