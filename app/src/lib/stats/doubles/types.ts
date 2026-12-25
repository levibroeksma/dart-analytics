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

/** How a Doubles hero verdict is coloured. */
export type VerdictTone = "good" | "bad" | "neutral";

/** The hero of the Doubles section; `total` counts every dart, `comparison` is `null` until two full groups of darts exist. */
export type RoutineDoublesHero = {
  total: string;
  scope: string;
  rate: string;
  verdict: string;
  tone: VerdictTone;
  comparison: {
    distance: string;
    change: string;
    previousRate: string;
    previousDistance: string;
    marker: number | null;
    sentence: string;
  } | null;
  untilComparison: { count: string; width: number; sentence: string } | null;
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

/** One share of a whole, as text and as a bar width in percent. */
export type DoublesShare = { name: string; share: string; width: number };

/** One dart of the visit; `best` marks the dart with the highest hit rate. */
export type DartInVisit = {
  name: string;
  rate: string;
  width: number;
  best: boolean;
};
