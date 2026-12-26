import type { SeriesBucket } from "@lib/types";
import type {
  LooseDartsMetrics,
  MissDirectionMetrics,
  TargetAccuracyMetrics,
} from "@modules/types";

/** One double's (or the bull's) row of the Doubles Training card: hits, miss directions, wire bands and near-miss split. */
export type DoublesTrainingRow = {
  aim: string;
  label: string;
  darts: number;
  hits: number;
  rate: number | null;
  left: number;
  right: number;
  high: number;
  low: number;
  inside: number;
  within: number;
  outside: number;
  nearMiss: number;
  loose: number;
};

/** The three section results the Doubles Training card joins by target key. */
export type DoublesTrainingInput = {
  accuracy: readonly SeriesBucket<TargetAccuracyMetrics>[];
  misses: readonly SeriesBucket<MissDirectionMetrics>[];
  loose: readonly SeriesBucket<LooseDartsMetrics>[];
};

/** The Doubles Training card: rows with darts, the favourite double and the total darts. */
export type DoublesTrainingCard = {
  favourite: DoublesTrainingRow | null;
  darts: number;
  rows: DoublesTrainingRow[];
};

/** One figure of the Best double card: the double and its two captions. */
export type BestDoubleFigure = { name: string; value: string; detail: string };

/** The Best double card's three figures. */
export type BestDoubles = Record<
  "highest" | "most" | "lowest",
  BestDoubleFigure
>;

/** The order of the Best double list. */
export type DoublesSort = "rate" | "hits";

/** One double of the Best double list; `width` is its bar in percent. */
export type DoubleListRow = {
  name: string;
  detail: string;
  rate: string;
  width: number;
};

/** The Preferred double card: up to three doubles and how many attempts they are read from. */
export type PreferredDoublesView = {
  rows: { name: string; share: string; hitRate: string; width: number }[];
  caption: string;
};

/** The Drift card; `mark` is `null` without a landing point, else the spread circle and the centre in millimetres. */
export type DoublesDriftView = {
  scope: string;
  text: string;
  spread: string;
  mark: { radius: number; x: number; y: number } | null;
};
