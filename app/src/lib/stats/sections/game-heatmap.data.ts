import { GAME_TYPE_BY_RULESET } from "@lib/game/rulesets/capabilities";
import { BOARD_RADII_MM } from "@lib/game/board/board-geometry.module";
import { X01_LAYOUTS } from "@lib/stats/constants";
import { heatmapTargetOptions } from "@lib/stats/heatmap-targets";
import { loadGameSection } from "@lib/stats/load-game-section";
import { heatmapWindow } from "@lib/stats/sections/score-trend-window";
import { variationParam } from "@lib/stats/variation";
import { fetchAimOptions } from "@lib/stats/x01/aim-options-fetch";
import { heatStamps } from "@modules/stats/sections/heatmap-density.module";
import type {
  AimKey,
  HeatmapTargetOption,
  RulesetVersionKey,
  SeriesBucket,
  TrendRangeKey,
} from "@lib/types";
import type { HeatStamp, HeatmapMetrics } from "@modules/types";

type PageScope = {
  $data: { rangeKey: TrendRangeKey; game: string; variation: number };
};

type WatchesRange = {
  $watch(
    key: "rangeKey" | "game" | "target" | "variation",
    callback: () => void,
  ): void;
  target: AimKey | null;
  load(): Promise<void>;
  loadAimOptions(): Promise<void>;
  reload(): void;
};

const BOARD_SPAN_MM = BOARD_RADII_MM.surroundOuter * 2;

/**
 * The heatmap section of a game's `/statistics` layout: fetches `heatmap` for
 * the page-level `game` (a ruleset version key, resolved to its game type) on
 * mount and on every change of it, `rangeKey` or `variation`, over the period's current
 * span only, and derives the density stamps the board canvas draws. Games with
 * stored intent (`HEATMAP_TARGET_GAMES`) also get a `target` picker: one
 * request per target, "All targets" (`null`) sends none.
 */
export function gameHeatmapSection() {
  let ticket = 0;
  let optionsTicket = 0;
  return {
    loading: true,
    error: null as string | null,
    bucket: null as SeriesBucket<HeatmapMetrics> | null,
    target: null as AimKey | null,
    aimOptions: [] as HeatmapTargetOption[],
    optionsPending: true,

    get period(): TrendRangeKey {
      return (this as unknown as PageScope).$data.rangeKey;
    },

    get gameTypeKey() {
      const key = (this as unknown as PageScope).$data.game;
      return GAME_TYPE_BY_RULESET[key as RulesetVersionKey];
    },

    get isX01(): boolean {
      return X01_LAYOUTS.has((this as unknown as PageScope).$data.game);
    },

    /** True on 501 while the aim options are still loading: the picker shows a placeholder of its size. */
    get optionsLoading(): boolean {
      return this.isX01 && this.optionsPending;
    },

    get targetOptions(): HeatmapTargetOption[] {
      return this.isX01
        ? this.aimOptions
        : heatmapTargetOptions(this.gameTypeKey);
    },

    /** A game change clears the target: the previous game's target may not exist in the next one. */
    init(this: WatchesRange) {
      this.$watch("rangeKey", () => this.reload());
      this.$watch("target", () => void this.load());
      this.$watch("variation", () => this.reload());
      this.$watch("game", () => {
        void this.loadAimOptions();
        if (this.target === null) void this.load();
        else this.target = null;
      });
      void this.load();
      void this.loadAimOptions();
    },

    reload(this: Pick<WatchesRange, "load" | "loadAimOptions">) {
      void this.load();
      void this.loadAimOptions();
    },

    /** On 501, reads the aim options for the period and variation and drops a picked aim that is no longer among them. */
    async loadAimOptions(now: Date = new Date()) {
      const mine = ++optionsTicket;
      if (!this.isX01) {
        this.aimOptions = [];
        this.optionsPending = false;
        return;
      }
      this.optionsPending = true;
      const scope = (this as unknown as PageScope).$data;
      const options = await fetchAimOptions(
        this.period,
        scope.variation,
        now,
      ).catch(() => [] as HeatmapTargetOption[]);
      if (mine !== optionsTicket) return;
      this.aimOptions = options;
      this.optionsPending = false;
      if (!options.some((option) => option.value === this.target))
        this.target = null;
    },

    async load(now: Date = new Date()) {
      const mine = ++ticket;
      this.loading = true;
      this.error = null;
      this.bucket = null;
      const gameTypeKey = this.gameTypeKey;
      if (gameTypeKey === undefined) {
        this.loading = false;
        return;
      }
      try {
        const window = heatmapWindow(this.period, now);
        const series = await loadGameSection<HeatmapMetrics>(
          gameTypeKey,
          "heatmap",
          {
            from: window.from,
            to: window.to,
            bucket: "none",
            variation: variationParam(
              gameTypeKey,
              (this as unknown as PageScope).$data.variation,
            ),
            ...(this.target === null ? {} : { target: this.target }),
          },
        );
        if (mine !== ticket) return;
        this.bucket = series.buckets[0] ?? null;
      } catch (cause) {
        if (mine !== ticket) return;
        this.error = cause instanceof Error ? cause.message : "load failed";
      } finally {
        if (mine === ticket) this.loading = false;
      }
    },

    get stamps(): HeatStamp[] {
      return this.bucket === null
        ? []
        : heatStamps(this.bucket.metrics, BOARD_SPAN_MM);
    },

    get isEmpty(): boolean {
      return this.stamps.length === 0;
    },
  };
}
