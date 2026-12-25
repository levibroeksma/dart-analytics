import type { ChartConfiguration } from "chart.js";
import { DIMMED_BAR_ALPHA, withAlpha } from "./chart-alpha.module";
import type {
  ChartFormatter,
  ChartSeries,
  ChartSpec,
  ChartTheme,
  ChartTooltipHandler,
  CompactBarsChart,
  CompactBarsOverlay,
} from "./types";

const BAR_RADIUS = 8;
const BAR_SHARE = 0.84;
const LABEL_SIZE = 12;
const TICK_SIZE = 11;
/** The shortest bar that holds its own value. */
const MIN_LABEL_HEIGHT = 24;
const FOOT_GAP = 9;
const TOP_GAP = 5;
const LINE_WIDTH = 2;
const LINE_DASH = [5, 4];
const NO_VALUE = "–";

function drawLine(chart: CompactBarsChart, overlay: CompactBarsOverlay): void {
  if (overlay.line === null) return;
  const { ctx, chartArea, scales } = chart;
  const y = scales.y.getPixelForValue(overlay.line);
  ctx.strokeStyle = overlay.lineColor;
  ctx.lineWidth = LINE_WIDTH;
  ctx.setLineDash(LINE_DASH);
  ctx.beginPath();
  ctx.moveTo(chartArea.left, y);
  ctx.lineTo(chartArea.right, y);
  ctx.stroke();
}

function drawValues(
  chart: CompactBarsChart,
  overlay: CompactBarsOverlay,
): void {
  const { ctx, chartArea } = chart;
  ctx.font = overlay.font;
  ctx.textAlign = "center";
  chart.getDatasetMeta(0).data.forEach((bar, index) => {
    const value = overlay.values[index];
    const height = chartArea.bottom - bar.y;
    const above = value !== NO_VALUE && height < MIN_LABEL_HEIGHT;
    ctx.fillStyle =
      value === NO_VALUE ? overlay.mutedColor : overlay.valueColor;
    ctx.fillText(
      value,
      bar.x,
      above ? bar.y - TOP_GAP : chartArea.bottom - FOOT_GAP,
    );
  });
}

/**
 * Draws what Chart.js has no element for on a compact bar chart: the dashed
 * reference line across the full width, and each value at the foot of its
 * bar, or above a bar too short to hold it. Reads everything from its
 * options, so an updated chart redraws with the new values.
 */
export const compactBarsPlugin = {
  id: "compactBars",
  afterDatasetsDraw(
    chart: CompactBarsChart,
    _args: unknown,
    overlay: CompactBarsOverlay,
  ): void {
    chart.ctx.save();
    drawLine(chart, overlay);
    drawValues(chart, overlay);
    chart.ctx.restore();
  },
};

function overlayOf(
  spec: ChartSpec,
  series: ChartSeries,
  theme: ChartTheme,
  format: ChartFormatter,
): CompactBarsOverlay {
  return {
    values: series.data.map((value) =>
      value === null ? NO_VALUE : format(value),
    ),
    line: spec.referenceLine ?? null,
    lineColor: theme.palette.amber,
    valueColor: theme.foreground,
    mutedColor: theme.text,
    font: `600 ${LABEL_SIZE}px ${theme.labelFont}`,
  };
}

/** The Chart.js configuration of a `compact` bar chart: one accent series, no value axis or grid, values and reference line drawn by `compactBarsPlugin`. */
export function buildCompactConfig(
  spec: ChartSpec,
  theme: ChartTheme,
  animation: unknown,
  external?: ChartTooltipHandler,
): ChartConfiguration {
  const [series] = spec.series;
  const highlighted = new Set(series.highlighted);
  const values = series.data.filter((value) => value !== null);
  return {
    type: "bar",
    data: {
      labels: spec.labels,
      datasets: [
        {
          label: series.label,
          data: series.data,
          backgroundColor: series.data.map((_, index) =>
            highlighted.has(index)
              ? theme.accent
              : withAlpha(theme.accent, DIMMED_BAR_ALPHA),
          ),
          borderRadius: BAR_RADIUS,
          borderSkipped: false,
          categoryPercentage: 1,
          barPercentage: BAR_SHARE,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation,
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: { display: false },
        title: { display: false },
        tooltip: { enabled: false, external },
        compactBars: overlayOf(spec, series, theme, spec.format ?? String),
      },
      scales: {
        x: {
          grid: { display: false },
          border: { display: false },
          ticks: {
            color: theme.text,
            font: { family: theme.labelFont, size: TICK_SIZE, weight: 500 },
            maxRotation: 0,
          },
        },
        y: {
          display: false,
          min: 0,
          max: Math.max(...values, spec.referenceLine ?? 0),
        },
      },
    },
    plugins: [compactBarsPlugin],
  } as unknown as ChartConfiguration;
}
