import { DOUBLES_GROUP_DARTS, DOUBLES_VERDICT_MM } from "@lib/stats/constants";
import { describeDrift } from "@lib/stats/x01/drift-describe";
import type {
  BestDoubleFigure,
  BestDoubles,
  DartInVisit,
  DoubleListRow,
  DoublesDriftView,
  DoublesShare,
  DoublesSort,
  PreferredDoublesView,
  RoutineDoublesHero,
} from "@lib/types";
import type {
  DoublesProgress,
  DoublesVerdict,
  DoublesWindow,
} from "@modules/types";

type DoubleRow = DoublesProgress["doubles"][number];

const NONE = "–";
const COMPARISON_DARTS = 2 * DOUBLES_GROUP_DARTS;
const BULL_FINISH = 50;
const PREFERRED_ROWS = 3;
const DRIFT_CIRCLE_MM = 38;
const DRIFT_MARK_MM = 36;

const VERDICTS = {
  BETTER: { verdict: "Better", tone: "good" },
  SAME: { verdict: "Same", tone: "neutral" },
  WORSE: { verdict: "Worse", tone: "bad" },
} as const satisfies Record<
  DoublesVerdict,
  Pick<RoutineDoublesHero, "verdict" | "tone">
>;

const JUDGED_ON_DISTANCE = `Judged on distance. It counts as better from ${DOUBLES_VERDICT_MM} mm closer.`;
const RATE_DISAGREES =
  "Your hit rate moved the other way. Distance decides, because it is the steadier measure.";

function clamp(value: number, low: number, high: number): number {
  return Math.min(Math.max(value, low), high);
}

function counted(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? "" : "s"}`;
}

/** `part` of `whole` in percent; 0 of 0 is 0. */
function percentOf(part: number, whole: number): number {
  return whole === 0 ? 0 : (100 * part) / whole;
}

function percentText(part: number, whole: number): string {
  return whole === 0 ? NONE : `${percentOf(part, whole).toFixed(1)}%`;
}

function millimetres(value: number | null): string {
  return value === null ? NONE : `${value.toFixed(1)} mm`;
}

function rateOf({ hits, darts }: { hits: number; darts: number }): number {
  return percentOf(hits, darts);
}

/** How far the latest group moved, "1.3 mm closer"; a move that rounds to 0.0 is no change. */
function changeText(closer: number | null): string {
  if (closer === null) return NONE;
  const size = Math.abs(closer).toFixed(1);
  if (size === "0.0") return "No change";
  return `${size} mm ${closer > 0 ? "closer" : "further"}`;
}

/** Whether the hit rate went the opposite way of the verdict. */
function rateDisagrees(
  verdict: DoublesVerdict | null,
  latest: DoublesWindow,
  previous: DoublesWindow,
): boolean {
  const change = rateOf(latest) - rateOf(previous);
  return verdict === "BETTER" ? change < 0 : verdict === "WORSE" && change > 0;
}

/** The marker's place on the scale in percent: the verdict limits sit at 25 and 75. */
function markerAt(closer: number | null): number | null {
  return closer === null
    ? null
    : clamp(50 + (closer / DOUBLES_VERDICT_MM) * 25, 2, 98);
}

function comparisonOf(
  { latest, verdict }: DoublesProgress,
  previous: DoublesWindow,
): RoutineDoublesHero["comparison"] {
  const closer =
    latest.medianMm === null || previous.medianMm === null
      ? null
      : previous.medianMm - latest.medianMm;
  return {
    distance: millimetres(latest.medianMm),
    change: changeText(closer),
    previousRate: percentText(previous.hits, previous.darts),
    previousDistance: millimetres(previous.medianMm),
    marker: markerAt(closer),
    sentence: rateDisagrees(verdict, latest, previous)
      ? RATE_DISAGREES
      : JUDGED_ON_DISTANCE,
  };
}

function untilComparisonOf(
  darts: number,
): RoutineDoublesHero["untilComparison"] {
  const missing = Math.max(COMPARISON_DARTS - darts, 0);
  return {
    count: `${darts} / ${COMPARISON_DARTS}`,
    width: percentOf(darts, COMPARISON_DARTS),
    sentence: `${missing} more routine ${missing === 1 ? "dart" : "darts"} at doubles, and you can see whether you are improving.`,
  };
}

/** The hero: the latest hit rate and whether the darts land closer than before. */
export function doublesHero(progress: DoublesProgress): RoutineDoublesHero {
  const { latest, previous, verdict } = progress;
  const total = counted(progress.darts, "dart");
  const rate = percentText(latest.hits, latest.darts);
  if (previous === null) {
    return {
      scope: "All darts so far",
      total,
      rate,
      verdict: "Too few darts",
      tone: "neutral",
      comparison: null,
      untilComparison: untilComparisonOf(latest.darts),
    };
  }
  return {
    scope: `Last ${latest.darts} vs ${previous.darts} before`,
    total,
    rate,
    ...(verdict === null
      ? { verdict: "No distance", tone: "neutral" as const }
      : VERDICTS[verdict]),
    comparison: comparisonOf(progress, previous),
    untilComparison: null,
  };
}

function byRate(a: DoubleRow, b: DoubleRow): number {
  return rateOf(b) - rateOf(a) || b.darts - a.darts || a.number - b.number;
}

function byHits(a: DoubleRow, b: DoubleRow): number {
  return b.hits - a.hits || rateOf(b) - rateOf(a) || a.number - b.number;
}

function byLowestRate(a: DoubleRow, b: DoubleRow): number {
  return rateOf(a) - rateOf(b) || b.darts - a.darts || a.number - b.number;
}

function rateFigure(row: DoubleRow): BestDoubleFigure {
  return {
    name: `D${row.number}`,
    value: percentText(row.hits, row.darts),
    detail: `${row.hits} of ${row.darts}`,
  };
}

function hitsFigure(row: DoubleRow): BestDoubleFigure {
  return {
    name: `D${row.number}`,
    value: counted(row.hits, "hit"),
    detail: counted(row.darts, "dart"),
  };
}

/** The double with the highest hit rate, the one hit most and the one with the lowest hit rate. */
export function bestDoubles({ doubles }: DoublesProgress): BestDoubles {
  const hit = doubles.filter((row) => row.hits > 0);
  const [highest] = [...hit].sort(byRate);
  const [most] = [...hit].sort(byHits);
  const [lowest] = [...doubles].sort(byLowestRate);
  const none = { name: NONE, value: "No hits yet", detail: "" };
  return {
    highest: highest ? rateFigure(highest) : none,
    most: most ? hitsFigure(most) : none,
    lowest: lowest ? rateFigure(lowest) : none,
  };
}

/** Every double thrown at, best first; a bar is relative to the first row. */
export function doubleList(
  { doubles }: DoublesProgress,
  sort: DoublesSort,
): DoubleListRow[] {
  const order = sort === "rate" ? byRate : byHits;
  const size = sort === "rate" ? rateOf : (row: DoubleRow) => row.hits;
  const rows = [...doubles].sort(order);
  return rows.map((row) => ({
    name: `D${row.number}`,
    detail: `${row.hits} of ${row.darts}`,
    rate: percentText(row.hits, row.darts),
    width: percentOf(size(row), size(rows[0]!)),
  }));
}

/** The three doubles left first most often, each with its share of the attempts and its own hit rate. */
export function preferredView({
  preferred,
  doubles,
}: DoublesProgress): PreferredDoublesView {
  const top = preferred.doubles.slice(0, PREFERRED_ROWS);
  const hitRateOf = (finish: number) => {
    const row = doubles.find((double) => 2 * double.number === finish);
    return row ? percentText(row.hits, row.darts) : NONE;
  };
  return {
    rows: top.map(({ finish, attempts }) => ({
      name: finish === BULL_FINISH ? "Bull" : `D${finish / 2}`,
      share: percentText(attempts, preferred.attempts),
      hitRate: hitRateOf(finish),
      width: percentOf(attempts, top[0]!.attempts),
    })),
    caption: `${counted(preferred.attempts, "time")} you left yourself a double`,
  };
}

/** Where the latest group lands around the double. */
export function doublesDrift({
  latest,
  previous,
}: DoublesProgress): DoublesDriftView {
  const { medianMm, driftX, driftY } = latest;
  const scope = previous === null ? "All darts" : `Last ${latest.darts}`;
  if (medianMm === null || driftX === null || driftY === null) {
    return { scope, text: NONE, spread: "No landing points yet", mark: null };
  }
  return {
    scope,
    text: describeDrift(driftX, driftY),
    spread: `Half your darts land within ${Math.round(medianMm)} mm of the double`,
    mark: {
      radius: Math.min(medianMm, DRIFT_CIRCLE_MM),
      x: clamp(driftX, -DRIFT_MARK_MM, DRIFT_MARK_MM),
      y: clamp(driftY, -DRIFT_MARK_MM, DRIFT_MARK_MM),
    },
  };
}

/** The misses split by the side of the double ring they landed on. */
export function missShares({ misses }: DoublesProgress): DoublesShare[] {
  const { outside, inside, other } = misses;
  const total = outside + inside + other;
  return [
    { name: "Outside", darts: outside },
    { name: "Inside", darts: inside },
    { name: "Other", darts: other },
  ].map(({ name, darts }) => ({
    name,
    share: percentText(darts, total),
    width: percentOf(darts, total),
  }));
}

const DART_NAMES = ["1st", "2nd", "3rd"];

/** The hit rate of each dart in the visit; a bar is relative to the best dart. */
export function dartsInVisit({ byDart }: DoublesProgress): DartInVisit[] {
  const top = Math.max(...byDart.map(rateOf));
  return byDart.map((dart) => ({
    name: DART_NAMES[dart.dartNumber - 1]!,
    rate: percentText(dart.hits, dart.darts),
    width: percentOf(rateOf(dart), top),
    best: top > 0 && rateOf(dart) === top,
  }));
}
