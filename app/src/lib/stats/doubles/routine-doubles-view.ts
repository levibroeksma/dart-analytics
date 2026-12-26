import {
  clamp,
  counted,
  NONE,
  percentOf,
  percentText,
  rateOf,
  skillHero,
} from "@lib/stats/skills/skill-view";
import { describeDrift } from "@lib/stats/x01/drift-describe";
import type {
  BestDoubleFigure,
  BestDoubles,
  DoubleListRow,
  DoublesDriftView,
  DoublesSort,
  PreferredDoublesView,
  SkillHero,
  SkillShare,
} from "@lib/types";
import type { DoublesProgress } from "@modules/types";

type DoubleRow = DoublesProgress["doubles"][number];

const BULL_FINISH = 50;
const PREFERRED_ROWS = 3;
const DRIFT_CIRCLE_MM = 38;
const DRIFT_MARK_MM = 36;

/** The hero: the latest hit rate and whether the darts land closer than before. */
export function doublesHero(progress: DoublesProgress): SkillHero {
  return skillHero(progress, {
    distanceLabel: "Distance",
    judgedOn: "distance",
    targets: "doubles",
  });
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
export function missShares({ misses }: DoublesProgress): SkillShare[] {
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
