import type { ChartConfiguration } from "chart.js";
export type ToggleOption = { value: string; label: string; disabled?: boolean };
export type Orientation = "horizontal" | "vertical";
export type Pill = { w: number; h: number; x: number; y: number };

export type ToggleOpts = {
  options: ToggleOption[];
  orientation: Orientation;
  initial?: string;
  onPillChange?: (pill: Pill) => void;
};

export type WakeLockStatus =
  "idle" | "unsupported" | "requesting" | "held" | "released" | "blocked";

export type WakeLockEvent = {
  status: WakeLockStatus;
  detail?: string;
  at: number;
};

export type TintName =
  | "sky"
  | "violet"
  | "rose"
  | "teal"
  | "emerald"
  | "amber"
  | "orange"
  | "fuchsia"
  | "blue";

type ChartKind = "line" | "bar" | "doughnut";

export type ChartFormatter = (value: number) => string;

/** One chart series; `as` draws it as the other kind inside a line or bar chart (a line over bars), `highlightLast` dims every bar but the last. */
export type ChartSeries = {
  key: string;
  label: string;
  data: (number | null)[];
  color?: TintName;
  sliceColors?: TintName[];
  as?: "line" | "bar";
  highlightLast?: boolean;
};

export type ChartSpec = {
  kind: ChartKind;
  labels: string[];
  series: ChartSeries[];
  ariaLabel: string;
  format?: ChartFormatter;
};

export type ChartTheme = {
  palette: Record<TintName, string>;
  order: TintName[];
  surface: string;
  text: string;
  grid: string;
  font: string;
  tooltipClass: string;
  reducedMotion: boolean;
};

export type ChartInstance = {
  data: { labels?: unknown; datasets: unknown[] };
  options: unknown;
  update(): void;
  destroy(): void;
};

export type ChartCtor = new (
  canvas: HTMLCanvasElement,
  config: ChartConfiguration,
) => ChartInstance;

export type ChartDeps = { loadChartJs: () => Promise<ChartCtor> };

type ChartTooltipModel = {
  opacity: number;
  caretX: number;
  caretY: number;
  title: string[];
  dataPoints: {
    label?: string;
    dataIndex?: number;
    dataset: {
      label?: string;
      backgroundColor?: unknown;
      borderColor?: unknown;
    };
    parsed: { y: number | null } | number;
  }[];
};

export type ChartTooltipHandler = (context: {
  tooltip: ChartTooltipModel;
}) => void;

export type ChartThemeEnv = {
  readVar(name: string): string;
  readFont(): string;
  readPixel(css: string): readonly number[];
  prefersReducedMotion(): boolean;
};

/** The slice of `CanvasRenderingContext2D` the heatmap drawer touches; a test fakes exactly this. */
export type HeatCanvasContext = Pick<
  CanvasRenderingContext2D,
  | "fillStyle"
  | "clearRect"
  | "createRadialGradient"
  | "beginPath"
  | "arc"
  | "fill"
  | "getImageData"
  | "putImageData"
>;
