import type {
  AimCountMetrics,
  AtcDartsPerTargetMetrics,
  Bobs27SurvivalMetrics,
  BustRateMetrics,
  CheckoutPathMetrics,
  CheckoutRateMetrics,
  ConfusionMetrics,
  DartExerciseKind,
  DoublePerformanceMetrics,
  EliminationMetrics,
  FivesMetrics,
  HeatmapMetrics,
  HeatStamp,
  LadderProgressMetrics,
  LegStatsMetrics,
  LooseDartsMetrics,
  MarksMetrics,
  MissDirectionMetrics,
  ScoringTrendMetrics,
  ShanghaiCountMetrics,
  StepResultMetric,
  TargetAccuracyMetrics,
  TrainingResultMetrics,
  TurnFact,
} from "@modules/types";
import type {
  ReplayPageSchemaData,
  RoutineHeaderSchemaData,
  RoutineSectionParams,
  RoutineStepSessionListResponseData,
} from "@client/api/types";
import type { CachedSeries } from "@client/types";
import type { BoardMarker, GameTypeKey, SeatFact, StatsTag } from "@lib/types";

/** Phase-1 through phase-4 insight sections (`10-Statistics/01-Section-Catalog.md` §1). */
export type SectionId =
  | "completion"
  | "volume"
  | "session-result"
  | "heatmap"
  | "target-accuracy"
  | "confusion"
  | "grouping"
  | "miss-direction"
  | "loose-darts"
  | "scoring-trend"
  | "ladder-progress"
  | "checkout-rate"
  | "double-performance"
  | "checkout-path"
  | "bust-rate"
  | "leg-stats"
  | "treble-rate"
  | "atc-darts-per-target"
  | "bobs27-survival"
  | "shanghai-count"
  | "marks"
  | "elimination"
  | "fives"
  | "training-result"
  | "large-target-accuracy"
  | "aim-drift"
  | "double-accuracy"
  | "double-preference"
  | "setup-success";

/**
 * The declared-intent zones a target key can name (`01-Section-Catalog.md`
 * §1.1). `NUMBER` and `BULL` are the two derived aim zones (phase-4 decision
 * 2): a whole-number or bull aim recovered from an engine's own reducer,
 * never written back as stored intent.
 */
export type IntentZoneKey =
  | "DOUBLE"
  | "TREBLE"
  | "INNER_SINGLE"
  | "OUTER_SINGLE"
  | "SINGLE"
  | "INNER_BULL"
  | "OUTER_BULL"
  | "NUMBER"
  | "BULL";

/** `<ZONE_KEY>:<number>` — the record key for every intent-cell metric (00-Overview.md §5, phase-2 decision 5). */
export type TargetKey = `${IntentZoneKey}:${number}`;

/** `WIRE:a-b` — an aim between two board-adjacent numbers, written with `a < b` (`formatWireKey`). */
export type WireKey = `WIRE:${number}-${number}`;

/** Any aim a stats record can be keyed by: a single target or a wire between two neighbours. */
export type AimKey = TargetKey | WireKey;

/** Where a section's numbers are computed (`00-Overview.md` §4). */
export type ComputeSite = "sql" | "server" | "client";

/** One `requires` entry: a tag every game must carry, or a tag any one of which suffices (`00-Overview.md` §2, phase-4 decision 5). */
export type Requirement = StatsTag | { anyOf: readonly StatsTag[] };

/** Bucket granularity for a time-series request (`00-Overview.md` §5). */
export type Bucket = "none" | "day" | "week" | "month" | "year";

/** `status` query value (`00-Overview.md` §5). */
export type StatusFilter = "completed" | "abandoned" | "all";

/** `context` query value (`00-Overview.md` §8). */
export type ContextFilter = "all" | "standalone" | "routine";

/** Whether a higher or lower `counted_score` is the better session result; `null` when the headline is not a pure function of the rule-free components (D367). */
export type ResultDirection = "higher" | "lower" | null;

/** One insight section's registry entry (`00-Overview.md` §2). */
export interface SectionMeta {
  id: SectionId;
  version: number;
  requires: readonly Requirement[];
  computeSite: ComputeSite;
  bucketable: boolean;
  includesAbandoned: boolean;
  configSensitive: readonly string[];
  /** Optional query parameters this section accepts beyond the shared ones (phase-2 decision 5); `[]` for every section that accepts none. */
  params: readonly "target"[];
  /** Overrides `computeSite` with the first entry whose tag the game carries (`sectionSite`, phase-4 decision 5); absent tags fall through to `computeSite`. */
  siteByTag?: Partial<Record<StatsTag, ComputeSite>>;
  /** Like `siteByTag`, consulted first when the request carries a `target` (`sectionSite`'s `hasTarget`). */
  siteByTagWhenFiltered?: Partial<Record<StatsTag, ComputeSite>>;
  /** Narrows this section to named games on top of `requires` (phase-4 decision 10); absent means every game whose tags satisfy `requires`. */
  games?: readonly GameTypeKey[];
  /** Drops this section from the named games' pages even when `requires` and `games` admit it (x01 inferred-aim design §5); absent means no game is excluded. */
  excludedGames?: readonly GameTypeKey[];
}

/**
 * Run- or step-surface routine section ids (D372 decision 6) — disjoint
 * from `SectionId`, which stays game-only so no game page can list one.
 */
export type RoutineSectionId =
  "routine-volume" | "routine-completion" | "step-volume" | "step-result";

/**
 * One routine-tab section's registry entry: `SectionMeta`'s fields with
 * `id` narrowed to `RoutineSectionId`, `requires` fixed to `[]` (no game
 * ever gates a routine section), plus `surface`, which page the section
 * appears on (D372 decision 6).
 */
export type RoutineSectionMeta = Omit<SectionMeta, "id" | "requires"> & {
  id: RoutineSectionId;
  requires: readonly [];
  surface: "routine" | "step";
};

/** One bucket of a `Series<M>` result (`00-Overview.md` §5.2). */
export interface SeriesBucket<M> {
  start: string;
  end: string;
  closed: boolean;
  sampleSize: number;
  metrics: M;
}

/** A bucketed section result (`00-Overview.md` §5.2, `range` per D367 decision 2). */
export interface Series<M> {
  sectionId: SectionId;
  sectionVersion: number;
  dataVersion: string;
  bucket: Bucket;
  tz: string | null;
  range: { from: string; to: string };
  buckets: SeriesBucket<M>[];
}

/**
 * `Series<M>`'s shape for the Routines tab: everything is identical except
 * `sectionId`, which names one of the routine's own sections rather than a
 * game's. Kept as its own type instead of widening `Series.sectionId`'s
 * union, so a game route can never be handed a routine section id by
 * mistake and vice versa.
 */
export type RoutineSeries<M> = Omit<Series<M>, "sectionId"> & {
  sectionId: RoutineSectionId;
};

/**
 * The section ids whose metrics can fold server-side (`00-Overview.md` §4,
 * phase-3 decision 1): phase 3's checkout family, always server, plus the
 * four phase-4 derived-intent sections (server only on a game whose
 * `siteByTag` resolves them there, `sectionSite`) and the three phase-4
 * game-specific sections (always server). Exhaustive over every id
 * `mergeMetrics` must handle — a section added here with no `MERGERS` entry
 * is a type error, not a silent gap.
 */
export type ServerSectionId =
  | "ladder-progress"
  | "checkout-rate"
  | "double-performance"
  | "checkout-path"
  | "bust-rate"
  | "leg-stats"
  | "target-accuracy"
  | "confusion"
  | "miss-direction"
  | "loose-darts"
  | "atc-darts-per-target"
  | "bobs27-survival"
  | "shanghai-count"
  | "marks"
  | "elimination"
  | "fives"
  | "training-result"
  | "heatmap"
  | "large-target-accuracy"
  | "aim-drift"
  | "double-accuracy"
  | "double-preference"
  | "setup-success";

/** Each server section's own metrics shape, keyed by its id — what `mergeMetrics` (`lib/stats/merge-metrics.ts`) folds over. */
export type ServerSectionMetrics = {
  "ladder-progress": LadderProgressMetrics;
  "checkout-rate": CheckoutRateMetrics;
  "double-performance": DoublePerformanceMetrics;
  "checkout-path": CheckoutPathMetrics;
  "bust-rate": BustRateMetrics;
  "leg-stats": LegStatsMetrics;
  "target-accuracy": TargetAccuracyMetrics;
  confusion: ConfusionMetrics;
  "miss-direction": MissDirectionMetrics;
  "loose-darts": LooseDartsMetrics;
  "atc-darts-per-target": AtcDartsPerTargetMetrics;
  "bobs27-survival": Bobs27SurvivalMetrics;
  "shanghai-count": ShanghaiCountMetrics;
  marks: MarksMetrics;
  elimination: EliminationMetrics;
  fives: FivesMetrics;
  "training-result": TrainingResultMetrics;
  "large-target-accuracy": AimCountMetrics;
  "aim-drift": AimCountMetrics;
  "double-accuracy": AimCountMetrics;
  "double-preference": AimCountMetrics;
  "setup-success": AimCountMetrics;
  heatmap: HeatmapMetrics;
};

/** A calendar date with no time-of-day or zone attached — the unit every chunk-window boundary is computed in. */
export type CivilDate = { year: number; month: number; day: number };

/** One chunked request's span (`00-Overview.md` §4, phase-3 decision 2). */
export type ChunkWindow = { from: string; to: string };

/**
 * A replay's decoded snapshot (`snapshotOf`), seated: a seatless snapshot of
 * a one-participant session carries the one seat `foldReplay` synthesized
 * for it (D371 decision 8).
 */
export type ReplaySnapshot = Record<string, unknown> & {
  seats: readonly SeatFact[];
};

/**
 * Why a replay shows its stored facts only (D371 decision 8, D372 decision
 * 11). `NO_EXERCISE_ENGINE` is a non-game step whose
 * `exerciseRulesetVersionKey` names no registered dart exercise engine.
 */
export type ReplaySkipReason =
  | "NO_SNAPSHOT"
  | "NO_ENGINE"
  | "SEATLESS_MULTI"
  | "ENGINE_THREW"
  | "NO_EXERCISE_ENGINE";

/**
 * One loaded turn as a presenter reads it: the turn as its engine folded
 * it, the session state after the turn before it (`before`, the state
 * before any turn for the first), and the state after it (`after`).
 */
export type ReplayStep = {
  turn: TurnFact;
  before: unknown;
  after: unknown;
};

/**
 * A session's replayed states (`foldReplay`). `stateAfter(k)` is the state
 * after turn `k`, `-1` the state before any turn; `steps[k]` pairs turn `k`
 * with the states either side of it. A skipped fold says why instead.
 */
export type ReplayFold =
  | {
      ok: true;
      snapshot: ReplaySnapshot;
      steps: readonly ReplayStep[];
      stateAfter: (turnIndex: number) => unknown;
    }
  | { ok: false; reason: ReplaySkipReason };

/** Whether one dart of a turn hit the target it was thrown at. */
export type ReplayMark = "hit" | "miss";

/** One derived value a replay turn row shows beside its stored darts. */
export type ReplayCell =
  | { kind: "value"; label: string; value: string }
  | { kind: "flag"; label: string }
  | { kind: "marks"; label: string; marks: readonly ReplayMark[] };

/** One seat's value in a replay's session line. */
export type ReplaySessionEntry = {
  participantId: string;
  label: string;
  value: string;
};

/** One seat's score after each visit it threw, in play order. */
export type ReplayCurve = {
  participantId: string;
  points: readonly number[];
};

/** What a replay shows for the whole session (D371 decision 8's table). */
export type ReplaySessionLine = {
  entries: readonly ReplaySessionEntry[];
  curves: readonly ReplayCurve[];
};

/**
 * One game's view of its replayed states, reading each state the way that
 * game's play page does (D371 decision 8).
 */
export type ReplayPresenter = {
  turn(step: ReplayStep, snapshot: ReplaySnapshot): ReplayCell[];
  session(
    steps: readonly ReplayStep[],
    snapshot: ReplaySnapshot,
  ): ReplaySessionLine;
};

/** Why the replay page shows no session: the route's `NOT_FOUND` gate (a missing id included), or any other failure. */
export type ReplayLoadError = "NOT_FOUND" | "FAILED";

/** One stored dart as a replay row labels it (`T20`, `25`, `MISS`). */
export type ReplayDartView = { dartNumber: number; label: string };

/**
 * One loaded turn as the replay page shows it: its seat, its stored darts
 * and visit total, and the presenter's cells -- none when the fold was
 * skipped or the game has no presenter.
 */
export type ReplayTurnView = {
  index: number;
  seat: string;
  darts: readonly ReplayDartView[];
  total: number;
  cells: readonly ReplayCell[];
};

/** The selected turn as the replay's turn scrubber shows it: its row, its stage heading (`Set 1 · Leg 3`; `null` for a session's lone `EXERCISE_BLOCK`), its place among the loaded turns, and the scrubber's label joining them (`Leg 1 · Turn 3 / 7`, plus the seat when several play). */
export type ReplaySelectedTurn = ReplayTurnView & {
  heading: string | null;
  position: number;
  count: number;
  label: string;
};

/** One bar of the replay's turn chart: the turn's total as a percent of a 180 visit, and whether it is the selected turn or a 100+ visit. */
export type ReplayTurnBar = {
  index: number;
  heightPercent: number;
  tone: "selected" | "ton" | "plain";
};

/** One seat's summary over the loaded turns, from stored facts only: 3-dart average, total scored, 100+ visits and best visit. */
export type ReplaySeatSummary = {
  participantId: string;
  seat: string;
  average: string;
  total: number;
  tons: number;
  best: number;
};

/** Which layer the replay board shows: the selected turn's darts, or every loaded dart as a density heatmap. */
export type ReplayBoardView = "TURNS" | "HEATMAP";

/** The range part of a game section request; `target` only for `heatmap`. */
export type GameSectionRange = {
  from: string;
  to: string;
  bucket: Bucket;
  tz?: string;
  target?: string;
  variation?: number;
};

export type TrendRangeKey = "30d" | "90d" | "1y" | "all";
export type TrendBucket = Exclude<Bucket, "none">;

/** A score-trend request; `boundary` starts the current period, `null` when there is no previous period. */
export type TrendWindow = {
  from: string;
  to: string;
  bucket: TrendBucket;
  tz: string;
  boundary: string | null;
};

export type TrendAverages = {
  threeDart: number | null;
  firstNine: number | null;
};

/** The Score Training personal best: the highest single-session 3-dart average and when it was set. */
export type TrendPersonalBest = {
  average: number;
  completedAt: string;
};

export type TrendPeriods = {
  previous: SeriesBucket<ScoringTrendMetrics>[];
  current: SeriesBucket<ScoringTrendMetrics>[];
};
export * from "./sections/types";
export * from "./doubles/types";
export * from "./skills/types";
export * from "./x01/types";

/** Where a replay's back link returns on `/statistics`: the Routines tab's routine and, when known, its step. */
export type RoutinesLocation = { routineKey: string; stepKey: string | null };

/** One entry of the heatmap target picker; `null` is "All targets" (or "All aims" on 501). */
export type HeatmapTargetOption = { value: AimKey | null; label: string };
export * from "./track/types";
export * from "./ace/types";
export * from "./checkout/types";
export * from "./marks/types";
export * from "./elimination/types";
export * from "./fives/types";

/** The replayed session's header, as the replay route sends it on page 1. */
export type LoadedReplayHeader = NonNullable<ReplayPageSchemaData["header"]>;

/** One stored turn of a replay page. */
export type LoadedReplayTurn = ReplayPageSchemaData["turns"][number];

/** One stage of a replayed session. */
export type LoadedReplayStage = LoadedReplayHeader["stages"][number];

/** A routine or step section as the Routines tab holds it; `null` when it could not be read. */
export type RoutineSeriesView = CachedSeries<unknown> | null;

/** The Routines tab's date range and bucket size. */
export type RoutineStatsRange = RoutineSectionParams & { bucket: Bucket };

/** One step of a routine's statistics header. */
export type RoutineStepDescriptor = RoutineHeaderSchemaData["steps"][number];

/** One row of a step's session list. */
export type RoutineStepSession =
  RoutineStepSessionListResponseData["items"][number];

/** Two step metrics divided out; `rate` is `null` over a zero denominator. */
export type StepRate = {
  numerator: string;
  denominator: string;
  rate: number | null;
};

/** A step's headline metric: its total and its best single session. */
export type StepHeadline = {
  key: string;
  total: number | null;
  personalBest: number | null;
};

/** The loaded data of an open replay: what `replayReadouts` reads. */
export type ReplayState = {
  header: LoadedReplayHeader | null;
  turns: LoadedReplayTurn[];
  nextCursor: string | null;
  fold: ReplayFold | null;
  error: ReplayLoadError | null;
  selectedIndex: number | null;
};

/** What the replay page derives for the whole session. */
export type ReplaySessionReadouts = {
  caption(tz: string): string;
  readonly presenter: ReplayPresenter | null;
  readonly exerciseTitle: string | null;
  readonly derivedAvailable: boolean;
  readonly errorMessage: string;
  participantName(participantId: string): string;
  readonly seatSummaries: ReplaySeatSummary[];
  readonly sessionLine: ReplaySessionLine | null;
};

/** What the replay page derives turn by turn. */
export type ReplayTurnReadouts = {
  turnView(index: number): ReplayTurnView;
  readonly selectedTurn: ReplaySelectedTurn | null;
  readonly turnBars: ReplayTurnBar[];
  readonly averageBarPercent: number;
  readonly heatStamps: HeatStamp[];
  readonly selectedMarkers: BoardMarker[];
};

/** Everything the replay page derives from `ReplayState`. */
export type ReplayReadouts = ReplaySessionReadouts & ReplayTurnReadouts;

/** The loaded data of the Routines tab: what `routineReadouts` reads. */
export type RoutineStatsState = {
  header: RoutineHeaderSchemaData | null;
  stepKey: string | null;
  showEarlierSteps: boolean;
  routineSections: Partial<Record<RoutineSectionId, RoutineSeriesView>>;
  stepSections: Record<string, RoutineSeriesView>;
};

/** Everything the Routines tab derives from `RoutineStatsState`. */
export type RoutineReadouts = {
  readonly currentSteps: RoutineStepDescriptor[];
  readonly earlierSteps: RoutineStepDescriptor[];
  readonly shownEarlierSteps: RoutineStepDescriptor[];
  readonly selectedStep: RoutineStepDescriptor | null;
  readonly stepKind: "game" | "exercise" | "dartless" | null;
  readonly routineVolumeTotals: RoutineVolumeTotals | null;
  readonly routineCompletionTotals: RoutineCompletionTotals | null;
  readonly abandonPoints: { steps: number; runs: number }[];
  readonly stepVolumeTotals: StepVolumeTotals | null;
  readonly selectedExerciseKind: DartExerciseKind | null;
  readonly stepResultTotals: StepResultMetric | null;
  readonly stepRates: StepRate[];
  readonly stepHeadline: StepHeadline | null;
};

/** A routine's `routine-volume` buckets summed, in minutes for display. */
export type RoutineVolumeTotals = {
  runs: number;
  minutes: number;
  shortestMinutes: number | null;
  longestMinutes: number | null;
  darts: number;
};

/** A routine's run counts by how the run ended. */
export type RoutineCompletionTotals = {
  completed: number;
  abandoned: number;
  neverStarted: number;
};

/** A step's `step-volume` buckets summed, in minutes for display. */
export type StepVolumeTotals = {
  sessions: number;
  minutes: number;
  darts: number;
};
