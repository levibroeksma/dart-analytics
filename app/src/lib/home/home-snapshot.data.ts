import {
  fetchStatisticsHome,
  fetchStatisticsOverview,
} from "@client/api/statistics";
import { BOARD_RADII_MM } from "@lib/game/board/board-geometry.module";
import { heatStamps } from "@modules/stats/sections/heatmap-density.module";
import type { ChartSpec } from "@modules/types";
import type {
  StatisticsHomeResponseData,
  StatisticsOverviewResponseData,
} from "@routes/types";
import type {
  CareerTile,
  DailyAverage,
  HomeHero,
  HomeLanding,
  HomeSnapshotContext,
} from "@lib/types";

const BOARD_SPAN_MM = BOARD_RADII_MM.surroundOuter * 2;

const WEEKDAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

/**
 * The three career tiles. Titles are fixed; `null` (not loaded, or the load
 * failed) leaves every value a dash. A zero average means no games yet.
 */
export function careerTiles(
  overview: StatisticsOverviewResponseData | null,
): CareerTile[] {
  const average = overview?.highestGameAverage ?? 0;
  const checkout = overview?.highestCheckout ?? null;
  return [
    {
      key: "BEST AVG",
      value: average > 0 ? average.toFixed(1) : "—",
      hint: "Career",
    },
    {
      key: "TOP OUT",
      value: checkout === null ? "—" : String(checkout.value),
      hint: checkout === null ? "Career" : `Hit ${checkout.timesHit}×`,
    },
    {
      key: "DARTS",
      value:
        overview === null
          ? "—"
          : overview.totalDartsThrown.toLocaleString("en-US"),
      hint: "Career",
    },
  ];
}

/** The hero stat: first-9 average and its change over 30 days; a dash and no change line without data. */
export function heroFromStats(
  home: StatisticsHomeResponseData | null,
): HomeHero {
  const current = home?.firstNine.current ?? null;
  const delta = home?.firstNine.delta ?? null;
  const text = delta === null ? null : Math.abs(delta).toFixed(1);
  const shown = text !== null && text !== "0.0" ? text : null;
  return {
    label: "FIRST-9 AVERAGE",
    value: current === null ? "—" : current.toFixed(1),
    delta: shown ?? "",
    direction: delta !== null && delta < 0 ? "Down" : "Up",
    showDelta: shown !== null,
    window: "last 30 days",
  };
}

/** The seven daily averages labelled by weekday letter; empty without stats. */
export function dailyFromStats(
  home: StatisticsHomeResponseData | null,
): DailyAverage[] {
  if (home === null) return [];
  return home.daily.map((day) => {
    const name = WEEKDAYS[day.weekday - 1] ?? "";
    return { day: name.charAt(0), name, value: day.value };
  });
}

/** The landing card: the last 30 days' cells as heat stamps; none without cells. */
export function landingFromStats(
  home: StatisticsHomeResponseData | null,
): HomeLanding {
  const cells = home?.landing.cells ?? [];
  return {
    window: "LAST 30 DAYS",
    stamps:
      home === null || cells.length === 0
        ? []
        : heatStamps(
            { cellMm: home.landing.cellMm, target: null, cells },
            BOARD_SPAN_MM,
          ),
  };
}

/** An average to one decimal, or a dash without one. */
function averageText(value: number | null): string {
  return value === null ? "—" : value.toFixed(1);
}

function peakValue(days: DailyAverage[]): number | null {
  const values = days.flatMap((d) => (d.value === null ? [] : [d.value]));
  return values.length === 0 ? null : Math.max(...values);
}

/** The highest daily average to one decimal, or a dash with no measured days. */
export function dailyPeak(days: DailyAverage[]): string {
  return averageText(peakValue(days));
}

/** The daily-average chart: one bar per day, every day sharing the highest value highlighted, the week average as the line. `null` with no measured day. */
export function dailyChart(
  days: DailyAverage[],
  weekAverage: number | null,
): ChartSpec | null {
  const peak = peakValue(days);
  if (peak === null) return null;
  const measured = days
    .filter((day) => day.value !== null)
    .map((day) => `${day.name} ${averageText(day.value)}`)
    .join(", ");
  return {
    kind: "bar",
    compact: true,
    labels: days.map((day) => day.day),
    series: [
      {
        key: "average",
        label: "Average",
        data: days.map((day) => day.value),
        highlighted: days.flatMap((day, index) =>
          day.value === peak ? [index] : [],
        ),
      },
    ],
    referenceLine: weekAverage ?? undefined,
    ariaLabel: `Daily average, last 7 days: ${measured}. Week average ${averageText(weekAverage)}.`,
  };
}

/**
 * Homepage stat sections. `init()` reads `GET /api/statistics/overview` for
 * the career tiles and `GET /api/statistics/home` for the hero, daily chart
 * and landing heatmap; each stays empty if its own read fails. `loading`
 * holds until both reads settle.
 */
export function homeSnapshot(): HomeSnapshotContext {
  return {
    loading: true,
    hero: heroFromStats(null),
    careerTiles: careerTiles(null),
    average: averageText(null),
    peak: dailyPeak([]),
    dailyChart: null,
    landing: landingFromStats(null),

    async init(this: HomeSnapshotContext) {
      const [overview, home] = await Promise.allSettled([
        fetchStatisticsOverview(),
        fetchStatisticsHome(Intl.DateTimeFormat().resolvedOptions().timeZone),
      ]);
      this.careerTiles = careerTiles(
        overview.status === "fulfilled" && overview.value
          ? overview.value
          : null,
      );
      const stats =
        home.status === "fulfilled" && home.value ? home.value : null;
      this.hero = heroFromStats(stats);
      const days = dailyFromStats(stats);
      const weekAverage = stats?.weekAverage ?? null;
      this.average = averageText(weekAverage);
      this.peak = dailyPeak(days);
      this.dailyChart = dailyChart(days, weekAverage);
      this.landing = landingFromStats(stats);
      this.loading = false;
    },
  };
}
