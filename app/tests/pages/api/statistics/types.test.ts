import { emptyFivesMetrics } from "@modules/stats/sections/fives.module";
import { emptyEliminationMetrics } from "@modules/stats/sections/elimination.module";
import { describe, it, expect } from "vitest";
import { SWITCHING } from "../../../lib/stats/skills/switching-fixture";
import {
  StatisticsOverviewResponse,
  StatisticsHomeQuery,
  TimeZoneQuery,
  StatisticsHomeResponse,
  StatisticsRangeQuery,
  SessionListQuery,
  DoublesProgressResponse,
  SwitchingProgressResponse,
  GameVariationsResponse,
  MAX_BUCKETS,
  GameSessionListResponse,
  CompletionSeriesResponse,
  VolumeSeriesResponse,
  SessionResultSeriesResponse,
  TargetAccuracySeriesResponse,
  ConfusionSeriesResponse,
  LooseDartsSeriesResponse,
  GroupingSeriesResponse,
  MissDirectionSeriesResponse,
  HeatmapSeriesResponse,
  CheckoutRateSeriesResponse,
  DoublePerformanceSeriesResponse,
  LargeTargetAccuracySeriesResponse,
  AimDriftSeriesResponse,
  DoubleAccuracySeriesResponse,
  DoublePreferenceSeriesResponse,
  SetupSuccessSeriesResponse,
  CheckoutPathSeriesResponse,
  BustRateSeriesResponse,
  LegStatsSeriesResponse,
  LadderProgressSeriesResponse,
  ScoringTrendSeriesResponse,
  TrebleRateSeriesResponse,
  AtcDartsPerTargetSeriesResponse,
  Bobs27SurvivalSeriesResponse,
  ShanghaiCountSeriesResponse,
  EliminationSeriesResponse,
  FivesSeriesResponse,
  MarksSeriesResponse,
  TrainingResultSeriesResponse,
  ReplayQuery,
  ReplaySessionIdParam,
  ReplayHeaderSchema,
  ReplayTurnSchema,
  ReplayPageSchema,
  RoutineStatsQuery,
  RoutineSessionsQuery,
  RoutineNoQuery,
  TrainedRoutineSchema,
  TrainedRoutineListResponse,
  RoutineStepDescriptorSchema,
  RoutineHeaderSchema,
  RoutineVolumeSeriesResponse,
  RoutineCompletionSeriesResponse,
  StepVolumeSeriesResponse,
  StepResultSeriesResponse,
  RoutineStepSessionListResponse,
} from "@routes/types";

describe("StatisticsOverviewResponse", () => {
  it("parses a full response with no data yet", () => {
    const result = StatisticsOverviewResponse.safeParse({
      totalGamesPlayed: 0,
      totalPlayTimeSeconds: 0,
      favoriteGameTypeKey: null,
      longestPlayStreakDays: 0,
      currentPlayStreakDays: 0,
      totalDartsThrown: 0,
      hundredPlusCount: 0,
      oneTwentyPlusCount: 0,
      oneFortyPlusCount: 0,
      oneEightiesCount: 0,
      medianVisitScore: 0,
      highestGameAverage: 0,
      firstNineCareerAverage: 0,
      scoringAverageExcludingDoubles: 0,
      bestLegDarts: null,
      averageDartsPerLeg: null,
      checkoutPercentage: null,
      highestCheckout: null,
    });
    expect(result.success).toBe(true);
  });

  it("parses a full response with real history", () => {
    const result = StatisticsOverviewResponse.safeParse({
      totalGamesPlayed: 12,
      totalPlayTimeSeconds: 3600,
      favoriteGameTypeKey: "501",
      longestPlayStreakDays: 3,
      currentPlayStreakDays: 1,
      totalDartsThrown: 300,
      hundredPlusCount: 10,
      oneTwentyPlusCount: 5,
      oneFortyPlusCount: 2,
      oneEightiesCount: 1,
      medianVisitScore: 45,
      highestGameAverage: 65.5,
      firstNineCareerAverage: 50.2,
      scoringAverageExcludingDoubles: 48.1,
      bestLegDarts: 15,
      averageDartsPerLeg: 18.5,
      checkoutPercentage: 0.4,
      highestCheckout: {
        value: 100,
        timesHit: 2,
        sessionId: "0190a000-0000-7000-8000-000000000001",
      },
    });
    expect(result.success).toBe(true);
  });

  it("rejects a checkoutPercentage outside 0..1", () => {
    const result = StatisticsOverviewResponse.safeParse({
      totalGamesPlayed: 0,
      totalPlayTimeSeconds: 0,
      favoriteGameTypeKey: null,
      longestPlayStreakDays: 0,
      currentPlayStreakDays: 0,
      totalDartsThrown: 0,
      hundredPlusCount: 0,
      oneTwentyPlusCount: 0,
      oneFortyPlusCount: 0,
      oneEightiesCount: 0,
      medianVisitScore: 0,
      highestGameAverage: 0,
      firstNineCareerAverage: 0,
      scoringAverageExcludingDoubles: 0,
      bestLegDarts: null,
      averageDartsPerLeg: null,
      checkoutPercentage: 1.5,
      highestCheckout: null,
    });
    expect(result.success).toBe(false);
  });
});

describe("StatisticsRangeQuery", () => {
  it("accepts a valid month query with tz", () => {
    const result = StatisticsRangeQuery.safeParse({
      from: "2026-01-01T00:00:00+01:00",
      to: "2026-09-01T00:00:00+01:00",
      bucket: "month",
      tz: "Europe/Amsterdam",
    });
    expect(result.success).toBe(true);
  });

  it("accepts bucket=none without tz", () => {
    const result = StatisticsRangeQuery.safeParse({
      from: "2026-01-01T00:00:00+01:00",
      to: "2026-09-01T00:00:00+01:00",
    });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.bucket).toBe("none");
  });

  it("rejects a missing from", () => {
    const result = StatisticsRangeQuery.safeParse({
      to: "2026-09-01T00:00:00+01:00",
    });
    expect(result.success).toBe(false);
  });

  it("rejects from >= to", () => {
    const result = StatisticsRangeQuery.safeParse({
      from: "2026-09-01T00:00:00+01:00",
      to: "2026-01-01T00:00:00+01:00",
    });
    expect(result.success).toBe(false);
  });

  it("rejects an offset-style tz", () => {
    const result = StatisticsRangeQuery.safeParse({
      from: "2026-01-01T00:00:00+01:00",
      to: "2026-09-01T00:00:00+01:00",
      bucket: "month",
      tz: "+01:00",
    });
    expect(result.success).toBe(false);
  });

  it("rejects an unknown tz", () => {
    const result = StatisticsRangeQuery.safeParse({
      from: "2026-01-01T00:00:00+01:00",
      to: "2026-09-01T00:00:00+01:00",
      bucket: "month",
      tz: "Mars/Base",
    });
    expect(result.success).toBe(false);
  });

  it("rejects bucket=month with no tz", () => {
    const result = StatisticsRangeQuery.safeParse({
      from: "2026-01-01T00:00:00+01:00",
      to: "2026-09-01T00:00:00+01:00",
      bucket: "month",
    });
    expect(result.success).toBe(false);
  });

  it("rejects an inputMode other than VISUAL_BOARD", () => {
    const result = StatisticsRangeQuery.safeParse({
      from: "2026-01-01T00:00:00+01:00",
      to: "2026-09-01T00:00:00+01:00",
      inputMode: "QUICK_SCORE",
    });
    expect(result.success).toBe(false);
  });

  it("rejects a bucket=day span estimated over the cap", () => {
    const result = StatisticsRangeQuery.safeParse({
      from: "2026-01-01T00:00:00Z",
      to: "2026-07-20T00:00:00Z",
      bucket: "day",
      tz: "UTC",
    });
    expect(result.success).toBe(false);
  });

  it("accepts a bucket=month span of 10 years", () => {
    const result = StatisticsRangeQuery.safeParse({
      from: "2016-01-01T00:00:00Z",
      to: "2026-01-01T00:00:00Z",
      bucket: "month",
      tz: "UTC",
    });
    expect(result.success).toBe(true);
  });

  it("accepts a valid target", () => {
    const result = StatisticsRangeQuery.safeParse({
      from: "2026-01-01T00:00:00+01:00",
      to: "2026-09-01T00:00:00+01:00",
      target: "DOUBLE:16",
    });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.target).toBe("DOUBLE:16");
  });

  it("rejects an out-of-range target, naming target", () => {
    const result = StatisticsRangeQuery.safeParse({
      from: "2026-01-01T00:00:00+01:00",
      to: "2026-09-01T00:00:00+01:00",
      target: "DOUBLE:21",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.path).toEqual(["target"]);
    }
  });

  it("accepts a board-adjacent wire target", () => {
    const result = StatisticsRangeQuery.safeParse({
      from: "2026-01-01T00:00:00+01:00",
      to: "2026-09-01T00:00:00+01:00",
      target: "WIRE:6-10",
    });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.target).toBe("WIRE:6-10");
  });

  it("rejects a wire target between non-adjacent numbers, naming target", () => {
    const result = StatisticsRangeQuery.safeParse({
      from: "2026-01-01T00:00:00+01:00",
      to: "2026-09-01T00:00:00+01:00",
      target: "WIRE:6-11",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.path).toEqual(["target"]);
    }
  });

  it("omits target when not given", () => {
    const result = StatisticsRangeQuery.safeParse({
      from: "2026-01-01T00:00:00+01:00",
      to: "2026-09-01T00:00:00+01:00",
    });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.target).toBeUndefined();
  });
});

describe("SessionListQuery", () => {
  it("rejects limit=0", () => {
    const result = SessionListQuery.safeParse({
      from: "2026-01-01T00:00:00+01:00",
      to: "2026-09-01T00:00:00+01:00",
      limit: 0,
    });
    expect(result.success).toBe(false);
  });

  it("defaults limit to 25", () => {
    const result = SessionListQuery.safeParse({
      from: "2026-01-01T00:00:00+01:00",
      to: "2026-09-01T00:00:00+01:00",
    });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.limit).toBe(25);
  });
});

describe("MAX_BUCKETS", () => {
  it("is 120", () => {
    expect(MAX_BUCKETS).toBe(120);
  });
});

describe("statistics response schemas", () => {
  it("parses a session list response", () => {
    const result = GameSessionListResponse.safeParse({
      items: [
        {
          sessionId: "018f1e2a-0000-7000-8000-000000000000",
          rulesetVersionKey: "501_V1",
          statusKey: "COMPLETED",
          contextKey: "STANDALONE",
          neverStarted: false,
          startedAt: "2026-01-01T00:00:00Z",
          completedAt: "2026-01-01T00:05:00Z",
          durationSeconds: 300,
          turnCount: 10,
          dartCount: 30,
          countedScore: 501,
        },
      ],
      nextCursor: null,
      totalCount: 1,
      dataVersion: "v1:1:0",
    });
    expect(result.success).toBe(true);
  });

  it("rejects a session list response without totalCount", () => {
    const result = GameSessionListResponse.safeParse({
      items: [],
      nextCursor: null,
      dataVersion: "v1:0:0",
    });
    expect(result.success).toBe(false);
  });

  it("parses a completion series response", () => {
    const result = CompletionSeriesResponse.safeParse({
      sectionId: "completion",
      sectionVersion: 1,
      dataVersion: "v1:1:0",
      bucket: "month",
      tz: "Europe/Amsterdam",
      range: { from: "2026-01-01T00:00:00Z", to: "2026-02-01T00:00:00Z" },
      buckets: [
        {
          start: "2026-01-01T00:00:00Z",
          end: "2026-02-01T00:00:00Z",
          closed: true,
          sampleSize: 5,
          metrics: {
            completed: 3,
            abandoned: 1,
            neverStarted: 1,
            abandonedTurns: 4,
          },
        },
      ],
    });
    expect(result.success).toBe(true);
  });

  it("parses a volume series response", () => {
    const result = VolumeSeriesResponse.safeParse({
      sectionId: "volume",
      sectionVersion: 1,
      dataVersion: "v1:1:0",
      bucket: "none",
      tz: null,
      range: { from: "2026-01-01T00:00:00Z", to: "2026-02-01T00:00:00Z" },
      buckets: [
        {
          start: "2026-01-01T00:00:00Z",
          end: "2026-02-01T00:00:00Z",
          closed: true,
          sampleSize: 5,
          metrics: {
            sessions: { standalone: 4, routine: 1 },
            darts: { standalone: 120, routine: 30 },
            durationSeconds: { standalone: 1200, routine: 300 },
          },
        },
      ],
    });
    expect(result.success).toBe(true);
  });

  it("session-result requires bestAverage, nullable, as a points/darts pair with a date", () => {
    const slice = {
      sessions: 1,
      countedScoreSum: 300,
      dartSum: 15,
      turnSum: 5,
      countedScoreMin: 300,
      countedScoreMax: 300,
      bestLowSessionId: "018f1e2a-0000-7000-8000-000000000001",
      bestHighSessionId: "018f1e2a-0000-7000-8000-000000000001",
    };
    const response = (metrics: unknown) => ({
      sectionId: "session-result",
      sectionVersion: 2,
      dataVersion: "v1:1:0",
      bucket: "none",
      tz: null,
      range: { from: "2026-01-01T00:00:00Z", to: "2026-02-01T00:00:00Z" },
      buckets: [
        {
          start: "2026-01-01T00:00:00Z",
          end: "2026-02-01T00:00:00Z",
          closed: true,
          sampleSize: 1,
          metrics: { "501_V1": metrics },
        },
      ],
    });
    expect(SessionResultSeriesResponse.safeParse(response(slice)).success).toBe(
      false,
    );
    expect(
      SessionResultSeriesResponse.safeParse(
        response({ ...slice, bestAverage: null }),
      ).success,
    ).toBe(true);
    expect(
      SessionResultSeriesResponse.safeParse(
        response({
          ...slice,
          bestAverage: {
            sessionId: "018f1e2a-0000-7000-8000-000000000001",
            points: 300,
            darts: 15,
            completedAt: "2026-01-15T10:00:00Z",
          },
        }),
      ).success,
    ).toBe(true);
  });

  it("parses a session-result series response", () => {
    const result = SessionResultSeriesResponse.safeParse({
      sectionId: "session-result",
      sectionVersion: 1,
      dataVersion: "v1:1:0",
      bucket: "month",
      tz: "Europe/Amsterdam",
      range: { from: "2026-01-01T00:00:00Z", to: "2026-02-01T00:00:00Z" },
      buckets: [
        {
          start: "2026-01-01T00:00:00Z",
          end: "2026-02-01T00:00:00Z",
          closed: true,
          sampleSize: 5,
          metrics: {
            "501_V1": {
              sessions: 5,
              countedScoreSum: 2505,
              dartSum: 150,
              turnSum: 50,
              countedScoreMin: 400,
              countedScoreMax: 601,
              bestLowSessionId: "018f1e2a-0000-7000-8000-000000000001",
              bestHighSessionId: "018f1e2a-0000-7000-8000-000000000002",
              bestAverage: {
                sessionId: "018f1e2a-0000-7000-8000-000000000002",
                points: 601,
                darts: 30,
                completedAt: "2026-01-15T10:00:00Z",
              },
            },
          },
        },
      ],
    });
    expect(result.success).toBe(true);
  });
});

describe("board section series responses", () => {
  it("parses a target-accuracy series response", () => {
    const result = TargetAccuracySeriesResponse.safeParse({
      sectionId: "target-accuracy",
      sectionVersion: 1,
      dataVersion: "v1:1:0",
      bucket: "month",
      tz: "Europe/Amsterdam",
      range: { from: "2026-01-01T00:00:00Z", to: "2026-02-01T00:00:00Z" },
      buckets: [
        {
          start: "2026-01-01T00:00:00Z",
          end: "2026-02-01T00:00:00Z",
          closed: true,
          sampleSize: 30,
          metrics: { "DOUBLE:16": { attempts: 30, hits: 9 } },
        },
      ],
    });
    expect(result.success).toBe(true);
  });

  it("parses a target-accuracy series response with skippedSessions (derived, server site)", () => {
    const result = TargetAccuracySeriesResponse.safeParse({
      sectionId: "target-accuracy",
      sectionVersion: 1,
      dataVersion: "v1:1:0",
      bucket: "month",
      tz: "Europe/Amsterdam",
      range: { from: "2026-01-01T00:00:00Z", to: "2026-02-01T00:00:00Z" },
      skippedSessions: 2,
      buckets: [
        {
          start: "2026-01-01T00:00:00Z",
          end: "2026-02-01T00:00:00Z",
          closed: true,
          sampleSize: 30,
          metrics: { "NUMBER:20": { attempts: 30, hits: 9 } },
        },
      ],
    });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.skippedSessions).toBe(2);
  });

  it("parses a confusion series response with a MISS hit key", () => {
    const result = ConfusionSeriesResponse.safeParse({
      sectionId: "confusion",
      sectionVersion: 1,
      dataVersion: "v1:1:0",
      bucket: "none",
      tz: null,
      range: { from: "2026-01-01T00:00:00Z", to: "2026-02-01T00:00:00Z" },
      buckets: [
        {
          start: "2026-01-01T00:00:00Z",
          end: "2026-02-01T00:00:00Z",
          closed: true,
          sampleSize: 6,
          metrics: {
            "DOUBLE:16": { "DOUBLE:16": 3, "DOUBLE:8": 2, MISS: 1 },
          },
        },
      ],
    });
    expect(result.success).toBe(true);
  });

  it("parses a loose-darts series response", () => {
    const result = LooseDartsSeriesResponse.safeParse({
      sectionId: "loose-darts",
      sectionVersion: 1,
      dataVersion: "v1:1:0",
      bucket: "month",
      tz: "Europe/Amsterdam",
      range: { from: "2026-01-01T00:00:00Z", to: "2026-02-01T00:00:00Z" },
      buckets: [
        {
          start: "2026-01-01T00:00:00Z",
          end: "2026-02-01T00:00:00Z",
          closed: true,
          sampleSize: 30,
          metrics: {
            "DOUBLE:16": { onTarget: 9, nearMiss: 12, loose: 9 },
          },
        },
      ],
    });
    expect(result.success).toBe(true);
  });

  it("parses a grouping series response", () => {
    const result = GroupingSeriesResponse.safeParse({
      sectionId: "grouping",
      sectionVersion: 1,
      dataVersion: "v1:1:0",
      bucket: "month",
      tz: "Europe/Amsterdam",
      range: { from: "2026-01-01T00:00:00Z", to: "2026-02-01T00:00:00Z" },
      buckets: [
        {
          start: "2026-01-01T00:00:00Z",
          end: "2026-02-01T00:00:00Z",
          closed: true,
          sampleSize: 30,
          metrics: {
            "DOUBLE:16": {
              n: 30,
              sumX: 12.5,
              sumY: -8.2,
              sumXX: 400.1,
              sumYY: 380.4,
              sumXY: -20.3,
            },
          },
        },
      ],
    });
    expect(result.success).toBe(true);
  });

  it("parses a miss-direction series response", () => {
    const result = MissDirectionSeriesResponse.safeParse({
      sectionId: "miss-direction",
      sectionVersion: 1,
      dataVersion: "v1:1:0",
      bucket: "none",
      tz: null,
      range: { from: "2026-01-01T00:00:00Z", to: "2026-02-01T00:00:00Z" },
      buckets: [
        {
          start: "2026-01-01T00:00:00Z",
          end: "2026-02-01T00:00:00Z",
          closed: true,
          sampleSize: 21,
          metrics: {
            "DOUBLE:16": [
              { sector: 0, radial: "WITHIN", darts: 5 },
              { sector: 4, radial: "OUTSIDE", darts: 2 },
            ],
          },
        },
      ],
    });
    expect(result.success).toBe(true);
  });

  it("parses a heatmap series response", () => {
    const result = HeatmapSeriesResponse.safeParse({
      sectionId: "heatmap",
      sectionVersion: 1,
      dataVersion: "v1:1:0",
      bucket: "none",
      tz: null,
      range: { from: "2026-01-01T00:00:00Z", to: "2026-02-01T00:00:00Z" },
      buckets: [
        {
          start: "2026-01-01T00:00:00Z",
          end: "2026-02-01T00:00:00Z",
          closed: true,
          sampleSize: 500,
          metrics: {
            cellMm: 5,
            target: "DOUBLE:16",
            cells: [
              [0, 0, 12],
              [1, -1, 4],
            ],
          },
        },
      ],
    });
    expect(result.success).toBe(true);
  });

  it("rejects a heatmap cell with a non-integer index", () => {
    const result = HeatmapSeriesResponse.safeParse({
      sectionId: "heatmap",
      sectionVersion: 1,
      dataVersion: "v1:1:0",
      bucket: "none",
      tz: null,
      range: { from: "2026-01-01T00:00:00Z", to: "2026-02-01T00:00:00Z" },
      buckets: [
        {
          start: "2026-01-01T00:00:00Z",
          end: "2026-02-01T00:00:00Z",
          closed: true,
          sampleSize: 1,
          metrics: {
            cellMm: 5,
            target: null,
            cells: [[0.5, 0, 1]],
          },
        },
      ],
    });
    expect(result.success).toBe(false);
  });
});

describe("checkout family series responses", () => {
  it("parses a checkout-rate series response", () => {
    const result = CheckoutRateSeriesResponse.safeParse({
      sectionId: "checkout-rate",
      sectionVersion: 1,
      dataVersion: "v1:1:0",
      bucket: "month",
      tz: "Europe/Amsterdam",
      range: { from: "2026-01-01T00:00:00Z", to: "2026-02-01T00:00:00Z" },
      buckets: [
        {
          start: "2026-01-01T00:00:00Z",
          end: "2026-02-01T00:00:00Z",
          closed: true,
          sampleSize: 4,
          metrics: { "170": { chances: 4, finished: 1 } },
        },
      ],
    });
    expect(result.success).toBe(true);
  });

  it("rejects a checkout-rate metrics key that is not a plain integer", () => {
    const result = CheckoutRateSeriesResponse.safeParse({
      sectionId: "checkout-rate",
      sectionVersion: 1,
      dataVersion: "v1:1:0",
      bucket: "none",
      tz: null,
      range: { from: "2026-01-01T00:00:00Z", to: "2026-02-01T00:00:00Z" },
      buckets: [
        {
          start: "2026-01-01T00:00:00Z",
          end: "2026-02-01T00:00:00Z",
          closed: true,
          sampleSize: 1,
          metrics: { abc: { chances: 1, finished: 0 } },
        },
      ],
    });
    expect(result.success).toBe(false);
  });

  it("parses a large-target-accuracy series response with an AMBIGUOUS row", () => {
    const result = LargeTargetAccuracySeriesResponse.safeParse({
      sectionId: "large-target-accuracy",
      sectionVersion: 1,
      dataVersion: "v1:1:0",
      bucket: "none",
      tz: null,
      range: { from: "2026-01-01T00:00:00Z", to: "2026-02-01T00:00:00Z" },
      buckets: [
        {
          start: "2026-01-01T00:00:00Z",
          end: "2026-02-01T00:00:00Z",
          closed: true,
          sampleSize: 4,
          metrics: {
            "TREBLE:20|NEAREST": { darts: 3, trebles: 1 },
            AMBIGUOUS: { darts: 1 },
          },
        },
      ],
      skippedSessions: 0,
    });
    expect(result.success).toBe(true);
  });

  it("parses a aim-drift series response with an AMBIGUOUS row", () => {
    const result = AimDriftSeriesResponse.safeParse({
      sectionId: "aim-drift",
      sectionVersion: 1,
      dataVersion: "v1:1:0",
      bucket: "none",
      tz: null,
      range: { from: "2026-01-01T00:00:00Z", to: "2026-02-01T00:00:00Z" },
      buckets: [
        {
          start: "2026-01-01T00:00:00Z",
          end: "2026-02-01T00:00:00Z",
          closed: true,
          sampleSize: 4,
          metrics: {
            "LARGE_TARGET|TREBLE:20|1|NEAREST": { n: 3, sumDx: -1.5, sumDy: 2 },
            AMBIGUOUS: { darts: 1 },
          },
        },
      ],
      skippedSessions: 0,
    });
    expect(result.success).toBe(true);
  });

  it("parses a double-accuracy series response with an AMBIGUOUS row", () => {
    const result = DoubleAccuracySeriesResponse.safeParse({
      sectionId: "double-accuracy",
      sectionVersion: 1,
      dataVersion: "v1:1:0",
      bucket: "none",
      tz: null,
      range: { from: "2026-01-01T00:00:00Z", to: "2026-02-01T00:00:00Z" },
      buckets: [
        {
          start: "2026-01-01T00:00:00Z",
          end: "2026-02-01T00:00:00Z",
          closed: true,
          sampleSize: 3,
          metrics: {
            "DOUBLE:16|SOLE|HIT": { darts: 2 },
            "DOUBLE:16|SOLE|MISS|OUTSIDE|3": { darts: 1 },
            AMBIGUOUS: { darts: 1 },
          },
        },
      ],
      skippedSessions: 0,
    });
    expect(result.success).toBe(true);
  });

  it("parses a double-preference series response with an AMBIGUOUS row", () => {
    const result = DoublePreferenceSeriesResponse.safeParse({
      sectionId: "double-preference",
      sectionVersion: 1,
      dataVersion: "v1:1:0",
      bucket: "none",
      tz: null,
      range: { from: "2026-01-01T00:00:00Z", to: "2026-02-01T00:00:00Z" },
      buckets: [
        {
          start: "2026-01-01T00:00:00Z",
          end: "2026-02-01T00:00:00Z",
          closed: true,
          sampleSize: 1,
          metrics: {
            "DOUBLE:9|STATE": { left: 2, splitAway: 1 },
            "DOUBLE:9|NEAREST": { attempts: 1, hits: 1 },
            AMBIGUOUS: { darts: 1 },
          },
        },
      ],
      skippedSessions: 0,
    });
    expect(result.success).toBe(true);
  });

  it("parses a setup-success series response with VISITS and AMBIGUOUS rows", () => {
    const result = SetupSuccessSeriesResponse.safeParse({
      sectionId: "setup-success",
      sectionVersion: 1,
      dataVersion: "v1:1:0",
      bucket: "none",
      tz: null,
      range: { from: "2026-01-01T00:00:00Z", to: "2026-02-01T00:00:00Z" },
      buckets: [
        {
          start: "2026-01-01T00:00:00Z",
          end: "2026-02-01T00:00:00Z",
          closed: true,
          sampleSize: 3,
          metrics: {
            "ROUTE|TREBLE|SOLE": { attempts: 2, hits: 0 },
            "SETUP|SINGLE|SOLE": { attempts: 1, hits: 1 },
            VISITS: { visits: 2, goodLeaves: 2 },
            AMBIGUOUS: { darts: 1 },
          },
        },
      ],
      skippedSessions: 0,
    });
    expect(result.success).toBe(true);
  });

  it("parses a double-performance series response", () => {
    const result = DoublePerformanceSeriesResponse.safeParse({
      sectionId: "double-performance",
      sectionVersion: 1,
      dataVersion: "v1:1:0",
      bucket: "none",
      tz: null,
      range: { from: "2026-01-01T00:00:00Z", to: "2026-02-01T00:00:00Z" },
      buckets: [
        {
          start: "2026-01-01T00:00:00Z",
          end: "2026-02-01T00:00:00Z",
          closed: true,
          sampleSize: 30,
          metrics: { "DOUBLE:16": { attempts: 30, hits: 12 } },
        },
      ],
    });
    expect(result.success).toBe(true);
  });

  it("parses a checkout-path series response", () => {
    const result = CheckoutPathSeriesResponse.safeParse({
      sectionId: "checkout-path",
      sectionVersion: 1,
      dataVersion: "v1:1:0",
      bucket: "none",
      tz: null,
      range: { from: "2026-01-01T00:00:00Z", to: "2026-02-01T00:00:00Z" },
      buckets: [
        {
          start: "2026-01-01T00:00:00Z",
          end: "2026-02-01T00:00:00Z",
          closed: true,
          sampleSize: 4,
          metrics: {
            "170": { "T20 T20 BULL": { visits: 3, finished: 1 } },
            "81": { "T19 D12": { visits: 1, finished: 1 } },
          },
        },
      ],
    });
    expect(result.success).toBe(true);
  });

  it("rejects a checkout-path outer key that is not a plain integer", () => {
    const result = CheckoutPathSeriesResponse.safeParse({
      sectionId: "checkout-path",
      sectionVersion: 1,
      dataVersion: "v1:1:0",
      bucket: "none",
      tz: null,
      range: { from: "2026-01-01T00:00:00Z", to: "2026-02-01T00:00:00Z" },
      buckets: [
        {
          start: "2026-01-01T00:00:00Z",
          end: "2026-02-01T00:00:00Z",
          closed: true,
          sampleSize: 1,
          metrics: { abc: { "T20 T20 BULL": { visits: 1, finished: 0 } } },
        },
      ],
    });
    expect(result.success).toBe(false);
  });

  it("parses a bust-rate series response", () => {
    const result = BustRateSeriesResponse.safeParse({
      sectionId: "bust-rate",
      sectionVersion: 1,
      dataVersion: "v1:1:0",
      bucket: "none",
      tz: null,
      range: { from: "2026-01-01T00:00:00Z", to: "2026-02-01T00:00:00Z" },
      buckets: [
        {
          start: "2026-01-01T00:00:00Z",
          end: "2026-02-01T00:00:00Z",
          closed: true,
          sampleSize: 2,
          metrics: { "40": { visits: 2, busts: 1 } },
        },
      ],
    });
    expect(result.success).toBe(true);
  });

  it("rejects a bust-rate metrics key that is not a plain integer", () => {
    const result = BustRateSeriesResponse.safeParse({
      sectionId: "bust-rate",
      sectionVersion: 1,
      dataVersion: "v1:1:0",
      bucket: "none",
      tz: null,
      range: { from: "2026-01-01T00:00:00Z", to: "2026-02-01T00:00:00Z" },
      buckets: [
        {
          start: "2026-01-01T00:00:00Z",
          end: "2026-02-01T00:00:00Z",
          closed: true,
          sampleSize: 1,
          metrics: { abc: { visits: 1, busts: 0 } },
        },
      ],
    });
    expect(result.success).toBe(false);
  });

  it("parses a leg-stats series response", () => {
    const result = LegStatsSeriesResponse.safeParse({
      sectionId: "leg-stats",
      sectionVersion: 2,
      dataVersion: "v1:1:0",
      bucket: "none",
      tz: null,
      range: { from: "2026-01-01T00:00:00Z", to: "2026-02-01T00:00:00Z" },
      buckets: [
        {
          start: "2026-01-01T00:00:00Z",
          end: "2026-02-01T00:00:00Z",
          closed: true,
          sampleSize: 1,
          metrics: {
            legs: { "18": 1 },
            bestLeg: {
              darts: 18,
              sessionId: "0190a000-0000-7000-8000-000000000001",
            },
          },
        },
      ],
    });
    expect(result.success).toBe(true);
  });

  it("rejects a leg-stats metrics key that is not a plain integer", () => {
    const result = LegStatsSeriesResponse.safeParse({
      sectionId: "leg-stats",
      sectionVersion: 2,
      dataVersion: "v1:1:0",
      bucket: "none",
      tz: null,
      range: { from: "2026-01-01T00:00:00Z", to: "2026-02-01T00:00:00Z" },
      buckets: [
        {
          start: "2026-01-01T00:00:00Z",
          end: "2026-02-01T00:00:00Z",
          closed: true,
          sampleSize: 1,
          metrics: { legs: { abc: 1 }, bestLeg: null },
        },
      ],
    });
    expect(result.success).toBe(false);
  });

  it("parses a ladder-progress series response", () => {
    const result = LadderProgressSeriesResponse.safeParse({
      sectionId: "ladder-progress",
      sectionVersion: 1,
      dataVersion: "v1:1:0",
      bucket: "none",
      tz: null,
      range: { from: "2026-01-01T00:00:00Z", to: "2026-02-01T00:00:00Z" },
      buckets: [
        {
          start: "2026-01-01T00:00:00Z",
          end: "2026-02-01T00:00:00Z",
          closed: true,
          sampleSize: 3,
          metrics: {
            targets: { "41": { attempts: 1, successes: 1 } },
            maxTarget: 51,
            afterMiss: 1,
            recovered: 1,
          },
        },
      ],
    });
    expect(result.success).toBe(true);
  });

  it("rejects a ladder-progress bucket missing maxTarget", () => {
    const result = LadderProgressSeriesResponse.safeParse({
      sectionId: "ladder-progress",
      sectionVersion: 1,
      dataVersion: "v1:1:0",
      bucket: "none",
      tz: null,
      range: { from: "2026-01-01T00:00:00Z", to: "2026-02-01T00:00:00Z" },
      buckets: [
        {
          start: "2026-01-01T00:00:00Z",
          end: "2026-02-01T00:00:00Z",
          closed: true,
          sampleSize: 3,
          metrics: {
            targets: { "41": { attempts: 1, successes: 1 } },
            afterMiss: 1,
            recovered: 1,
          },
        },
      ],
    });
    expect(result.success).toBe(false);
  });

  it("parses a scoring-trend series response", () => {
    const result = ScoringTrendSeriesResponse.safeParse({
      sectionId: "scoring-trend",
      sectionVersion: 1,
      dataVersion: "v1:1:0",
      bucket: "month",
      tz: "Europe/Amsterdam",
      range: { from: "2026-01-01T00:00:00Z", to: "2026-02-01T00:00:00Z" },
      buckets: [
        {
          start: "2026-01-01T00:00:00Z",
          end: "2026-02-01T00:00:00Z",
          closed: true,
          sampleSize: 10,
          metrics: {
            points: 450,
            darts: 90,
            firstNinePoints: 150,
            firstNineDarts: 27,
            bands: { ton: 3, tonForty: 1, oneEighty: 0 },
          },
        },
      ],
    });
    expect(result.success).toBe(true);
  });

  it("parses a treble-rate series response with a MISS key", () => {
    const result = TrebleRateSeriesResponse.safeParse({
      sectionId: "treble-rate",
      sectionVersion: 1,
      dataVersion: "v1:1:0",
      bucket: "none",
      tz: null,
      range: { from: "2026-01-01T00:00:00Z", to: "2026-02-01T00:00:00Z" },
      buckets: [
        {
          start: "2026-01-01T00:00:00Z",
          end: "2026-02-01T00:00:00Z",
          closed: true,
          sampleSize: 90,
          metrics: {
            "20": { darts: 40, trebles: 10 },
            "25": { darts: 5, trebles: 0 },
            MISS: { darts: 3, trebles: 0 },
          },
        },
      ],
    });
    expect(result.success).toBe(true);
  });

  it("rejects a treble-rate key that is neither a number nor MISS", () => {
    const result = TrebleRateSeriesResponse.safeParse({
      sectionId: "treble-rate",
      sectionVersion: 1,
      dataVersion: "v1:1:0",
      bucket: "none",
      tz: null,
      range: { from: "2026-01-01T00:00:00Z", to: "2026-02-01T00:00:00Z" },
      buckets: [
        {
          start: "2026-01-01T00:00:00Z",
          end: "2026-02-01T00:00:00Z",
          closed: true,
          sampleSize: 1,
          metrics: { bogey: { darts: 1, trebles: 0 } },
        },
      ],
    });
    expect(result.success).toBe(false);
  });
});

describe("derived and game-specific series responses", () => {
  it("parses an atc-darts-per-target series response with skippedSessions", () => {
    const result = AtcDartsPerTargetSeriesResponse.safeParse({
      sectionId: "atc-darts-per-target",
      sectionVersion: 1,
      dataVersion: "v1:1:0",
      bucket: "none",
      tz: null,
      range: { from: "2026-01-01T00:00:00Z", to: "2026-02-01T00:00:00Z" },
      skippedSessions: 1,
      buckets: [
        {
          start: "2026-01-01T00:00:00Z",
          end: "2026-02-01T00:00:00Z",
          closed: true,
          sampleSize: 4,
          metrics: {
            "AROUND_THE_CLOCK_V2|difficulty=HARD|segment_rule=ANY": {
              "NUMBER:1": { darts: 3, cleared: 1 },
            },
          },
        },
      ],
    });
    expect(result.success).toBe(true);
  });

  it("parses a bobs27-survival series response", () => {
    const result = Bobs27SurvivalSeriesResponse.safeParse({
      sectionId: "bobs27-survival",
      sectionVersion: 1,
      dataVersion: "v1:1:0",
      bucket: "none",
      tz: null,
      range: { from: "2026-01-01T00:00:00Z", to: "2026-02-01T00:00:00Z" },
      buckets: [
        {
          start: "2026-01-01T00:00:00Z",
          end: "2026-02-01T00:00:00Z",
          closed: true,
          sampleSize: 2,
          metrics: {
            "BOBS27_V1|start_score=27|miss_penalty_multiplier=1|bull_hit_value=25":
              {
                runs: 2,
                completed: 1,
                reached: { "DOUBLE:1": 2, "DOUBLE:2": 1 },
                died: { "DOUBLE:2": 1 },
                scoreAfter: {
                  "DOUBLE:1": { runs: 2, sum: 40, min: 15, max: 25 },
                },
              },
          },
        },
      ],
    });
    expect(result.success).toBe(true);
  });

  it("parses a marks series response and rejects a negative count", () => {
    const series = {
      sectionId: "marks",
      sectionVersion: 1,
      dataVersion: "v1:1:0",
      bucket: "none",
      tz: null,
      range: { from: "2026-01-01T00:00:00Z", to: "2026-02-01T00:00:00Z" },
      skippedSessions: 0,
      buckets: [
        {
          start: "2026-01-01T00:00:00Z",
          end: "2026-02-01T00:00:00Z",
          closed: true,
          sampleSize: 1,
          metrics: {
            darts: 9,
            marks: 9,
            wasted: 0,
            rings: { single: 0, double: 0, treble: 3 },
            objectives: [{ key: "20", marks: 3, darts: 1 }],
            closeOuts: { games: 0, darts: 0 },
            duel: { games: 0, wins: 0, darts: 0, points: 0 },
          },
        },
      ],
    };
    expect(MarksSeriesResponse.safeParse(series).success).toBe(true);
    const negative = structuredClone(series);
    negative.buckets[0]!.metrics.darts = -1;
    expect(MarksSeriesResponse.safeParse(negative).success).toBe(false);
  });

  it("parses an elimination series response and rejects a negative count", () => {
    const series = {
      sectionId: "elimination",
      sectionVersion: 1,
      dataVersion: "v1:1:0",
      bucket: "none",
      tz: null,
      range: { from: "2026-01-01T00:00:00Z", to: "2026-02-01T00:00:00Z" },
      skippedSessions: 0,
      buckets: [
        {
          start: "2026-01-01T00:00:00Z",
          end: "2026-02-01T00:00:00Z",
          closed: true,
          sampleSize: 1,
          metrics: emptyEliminationMetrics(),
        },
      ],
    };
    expect(EliminationSeriesResponse.safeParse(series).success).toBe(true);
    const negative = structuredClone(series);
    negative.buckets[0]!.metrics.followTheLeader.byBed.DOUBLE.visits = -1;
    expect(EliminationSeriesResponse.safeParse(negative).success).toBe(false);
  });

  it("parses a fives series response and rejects a negative count", () => {
    const series = {
      sectionId: "fives",
      sectionVersion: 1,
      dataVersion: "v1:1:0",
      bucket: "none",
      tz: null,
      range: { from: "2026-01-01T00:00:00Z", to: "2026-02-01T00:00:00Z" },
      skippedSessions: 0,
      buckets: [
        {
          start: "2026-01-01T00:00:00Z",
          end: "2026-02-01T00:00:00Z",
          closed: true,
          sampleSize: 1,
          metrics: emptyFivesMetrics(),
        },
      ],
    };
    expect(FivesSeriesResponse.safeParse(series).success).toBe(true);
    const negative = structuredClone(series);
    negative.buckets[0]!.metrics.busts = -1;
    expect(FivesSeriesResponse.safeParse(negative).success).toBe(false);
  });

  it("parses a shanghai-count series response", () => {
    const result = ShanghaiCountSeriesResponse.safeParse({
      sectionId: "shanghai-count",
      sectionVersion: 1,
      dataVersion: "v1:1:0",
      bucket: "none",
      tz: null,
      range: { from: "2026-01-01T00:00:00Z", to: "2026-02-01T00:00:00Z" },
      buckets: [
        {
          start: "2026-01-01T00:00:00Z",
          end: "2026-02-01T00:00:00Z",
          closed: true,
          sampleSize: 5,
          metrics: {
            sessions: 5,
            shanghais: 1,
            byRound: { "3": 1 },
          },
        },
      ],
    });
    expect(result.success).toBe(true);
  });
});

describe("ReplayQuery", () => {
  it("defaults limit to 30 with no cursor", () => {
    const result = ReplayQuery.safeParse({});
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.limit).toBe(30);
      expect(result.data.cursor).toBeUndefined();
    }
  });

  it("accepts a cursor and an in-range limit", () => {
    const result = ReplayQuery.safeParse({ cursor: "v1:abc:2", limit: "50" });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.cursor).toBe("v1:abc:2");
      expect(result.data.limit).toBe(50);
    }
  });

  it("rejects limit=0", () => {
    expect(ReplayQuery.safeParse({ limit: "0" }).success).toBe(false);
  });

  it("rejects limit=121", () => {
    expect(ReplayQuery.safeParse({ limit: "121" }).success).toBe(false);
  });

  it("rejects a statistics-range param this route does not accept (decision 6)", () => {
    expect(
      ReplayQuery.safeParse({ from: "2026-01-01T00:00:00+01:00" }).success,
    ).toBe(false);
  });

  it("rejects an unrecognized param", () => {
    expect(ReplayQuery.safeParse({ foo: "1" }).success).toBe(false);
  });
});

describe("ReplaySessionIdParam", () => {
  it("accepts a UUID", () => {
    expect(
      ReplaySessionIdParam.safeParse("018f1e2a-0000-7000-8000-000000000000")
        .success,
    ).toBe(true);
  });

  it("rejects a non-UUID", () => {
    expect(ReplaySessionIdParam.safeParse("not-a-uuid").success).toBe(false);
  });

  it("rejects a UUID-shaped string whose variant is not RFC 9562", () => {
    expect(
      ReplaySessionIdParam.safeParse("018f1e2a-0000-7000-0000-000000000000")
        .success,
    ).toBe(false);
  });
});

describe("replay page schemas", () => {
  const header = {
    sessionId: "018f1e2a-0000-7000-8000-000000000000",
    gameTypeKey: "501",
    rulesetVersionKey: "501_V1",
    inputModeKey: "VISUAL_BOARD",
    statusKey: "COMPLETED",
    contextKey: "STANDALONE",
    activityId: "018f1e2a-0000-7000-8000-000000000001",
    routineStepSequenceNumber: null,
    configuration: null,
    startedAt: "2026-01-01T00:00:00.000Z",
    completedAt: "2026-01-01T00:05:00.000Z",
    durationSeconds: 300,
    turnCount: 1,
    dartCount: 1,
    exerciseTypeKey: "GAME",
    exerciseRulesetVersionKey: null,
    routineKey: null,
    stepKey: null,
    participants: [
      {
        participantId: "018f1e2a-0000-7000-8000-000000000002",
        displayName: "Levi",
        participantTypeKey: "PLAYER",
      },
    ],
    stages: [
      {
        stageId: "018f1e2a-0000-7000-8000-000000000003",
        parentStageId: null,
        stageTypeKey: "LEG",
        sequence: 1,
      },
    ],
  };

  const turn = {
    stageId: "018f1e2a-0000-7000-8000-000000000003",
    turnSequence: 1,
    participantId: "018f1e2a-0000-7000-8000-000000000002",
    turnTotalScore: 60,
    darts: [
      {
        dartNumber: 1,
        intendedTargetNumber: null,
        intendedZoneKey: null,
        hitTargetNumber: 20,
        hitZoneKey: "TREBLE",
        score: 60,
        locationX: 12.3,
        locationY: -4.5,
      },
    ],
  };

  it("parses a full header, including a turn-total-only turn", () => {
    expect(ReplayHeaderSchema.safeParse(header).success).toBe(true);
    expect(ReplayTurnSchema.safeParse({ ...turn, darts: [] }).success).toBe(
      true,
    );
  });

  it("parses a first page carrying a header", () => {
    const result = ReplayPageSchema.safeParse({
      header,
      turns: [turn],
      nextCursor: null,
    });
    expect(result.success).toBe(true);
  });

  it("parses a later page carrying a null header and a nextCursor", () => {
    const result = ReplayPageSchema.safeParse({
      header: null,
      turns: [turn],
      nextCursor: "v1:018f1e2a-0000-7000-8000-000000000003:1",
    });
    expect(result.success).toBe(true);
  });

  it("defaults kept to false and carries a kept dartless turn", () => {
    expect(ReplayTurnSchema.parse(turn).kept).toBe(false);
    expect(
      ReplayTurnSchema.parse({
        ...turn,
        turnTotalScore: 0,
        kept: true,
        darts: [],
      }).kept,
    ).toBe(true);
  });

  it("rejects a dart with a null hitZoneKey (R3: real darts always carry one)", () => {
    const result = ReplayTurnSchema.safeParse({
      ...turn,
      darts: [{ ...turn.darts[0], hitZoneKey: null }],
    });
    expect(result.success).toBe(false);
  });
});

const routineRange = {
  from: "2026-01-01T00:00:00+01:00",
  to: "2026-02-01T00:00:00+01:00",
};

describe("RoutineStatsQuery", () => {
  it("accepts from/to/tz/bucket/status", () => {
    const result = RoutineStatsQuery.safeParse({
      ...routineRange,
      tz: "Europe/Amsterdam",
      bucket: "month",
      status: "completed",
    });
    expect(result.success).toBe(true);
  });

  it("defaults bucket to none and omits tz", () => {
    const result = RoutineStatsQuery.safeParse(routineRange);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.bucket).toBe("none");
      expect(result.data.tz).toBeUndefined();
    }
  });

  it("rejects a missing from", () => {
    expect(RoutineStatsQuery.safeParse({ to: routineRange.to }).success).toBe(
      false,
    );
  });

  it("rejects from >= to", () => {
    const result = RoutineStatsQuery.safeParse({
      from: routineRange.to,
      to: routineRange.from,
    });
    expect(result.success).toBe(false);
  });

  it("rejects bucket=month with no tz", () => {
    const result = RoutineStatsQuery.safeParse({
      ...routineRange,
      bucket: "month",
    });
    expect(result.success).toBe(false);
  });

  it.each([
    ["context", "routine"],
    ["context", "all"],
    ["inputMode", "VISUAL_BOARD"],
    ["target", "DOUBLE:16"],
    ["foo", "1"],
  ])("rejects an unexpected %s key", (key, value) => {
    const result = RoutineStatsQuery.safeParse({
      ...routineRange,
      [key]: value,
    });
    expect(result.success).toBe(false);
  });
});

describe("RoutineSessionsQuery", () => {
  it("accepts from/to/status/limit/cursor", () => {
    const result = RoutineSessionsQuery.safeParse({
      ...routineRange,
      status: "completed",
      limit: 10,
      cursor: "v1:018f1e2a-0000-7000-8000-000000000000",
    });
    expect(result.success).toBe(true);
  });

  it("defaults limit to 25", () => {
    const result = RoutineSessionsQuery.safeParse(routineRange);
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.limit).toBe(25);
  });

  it("rejects limit=0", () => {
    const result = RoutineSessionsQuery.safeParse({
      ...routineRange,
      limit: 0,
    });
    expect(result.success).toBe(false);
  });

  it("rejects from >= to", () => {
    const result = RoutineSessionsQuery.safeParse({
      from: routineRange.to,
      to: routineRange.from,
    });
    expect(result.success).toBe(false);
  });

  it.each([
    ["context", "routine"],
    ["context", "all"],
    ["inputMode", "VISUAL_BOARD"],
    ["bucket", "day"],
    ["tz", "Europe/Amsterdam"],
    ["target", "DOUBLE:16"],
    ["foo", "1"],
  ])("rejects an unexpected %s key", (key, value) => {
    const result = RoutineSessionsQuery.safeParse({
      ...routineRange,
      [key]: value,
    });
    expect(result.success).toBe(false);
  });
});

describe("RoutineNoQuery", () => {
  it("accepts an empty object", () => {
    expect(RoutineNoQuery.safeParse({}).success).toBe(true);
  });

  it.each([
    ["foo", "1"],
    ["target", "DOUBLE:16"],
  ])("rejects any key at all (%s)", (key, value) => {
    expect(RoutineNoQuery.safeParse({ [key]: value }).success).toBe(false);
  });
});

describe("TrainedRoutineSchema / TrainedRoutineListResponse", () => {
  const trainedRoutine = {
    routineKey: "0198f200-0000-7000-8000-000000000099",
    routineTemplateId: "0198f200-0000-7000-8000-000000000099",
    routineName: "Evening Practice",
    runCount: 5,
    completedRunCount: 4,
    lastRunAt: "2026-01-10T00:00:00.000Z",
  };

  it("parses a routine with a template id", () => {
    expect(TrainedRoutineSchema.safeParse(trainedRoutine).success).toBe(true);
  });

  it("parses a legacy routine with a null template id", () => {
    expect(
      TrainedRoutineSchema.safeParse({
        ...trainedRoutine,
        routineTemplateId: null,
      }).success,
    ).toBe(true);
  });

  it("parses a list response", () => {
    const result = TrainedRoutineListResponse.safeParse({
      items: [trainedRoutine],
    });
    expect(result.success).toBe(true);
  });
});

describe("RoutineStepDescriptorSchema / RoutineHeaderSchema", () => {
  const gameStep = {
    stepKey: `1-${"a".repeat(32)}`,
    sequenceNumber: 1,
    exerciseTypeKey: "GAME",
    exerciseRulesetVersionKey: null,
    gameTypeKey: "501",
    rulesetVersionKey: "501_V1",
    durationSeconds: 300,
    sessionCount: 3,
    firstSeenAt: "2026-01-01T00:00:00.000Z",
    lastSeenAt: "2026-01-10T00:00:00.000Z",
    current: true,
  };

  const exerciseStep = {
    stepKey: `2-${"c".repeat(32)}`,
    sequenceNumber: 2,
    exerciseTypeKey: "SWITCHING",
    exerciseRulesetVersionKey: "SWITCHING_V1",
    gameTypeKey: null,
    rulesetVersionKey: null,
    durationSeconds: 180,
    sessionCount: 4,
    firstSeenAt: "2026-01-01T00:00:00.000Z",
    lastSeenAt: "2026-01-10T00:00:00.000Z",
    current: true,
  };

  it("parses a GAME step descriptor", () => {
    expect(RoutineStepDescriptorSchema.safeParse(gameStep).success).toBe(true);
  });

  it("parses a non-game step descriptor", () => {
    expect(RoutineStepDescriptorSchema.safeParse(exerciseStep).success).toBe(
      true,
    );
  });

  it("parses a routine header carrying both step shapes", () => {
    const result = RoutineHeaderSchema.safeParse({
      routineKey: "0198f200-0000-7000-8000-000000000099",
      routineName: "Evening Practice",
      runCount: 5,
      firstRunAt: "2026-01-01T00:00:00.000Z",
      lastRunAt: "2026-01-10T00:00:00.000Z",
      dataVersion: "v1:5:1736467200000",
      steps: [gameStep, exerciseStep],
    });
    expect(result.success).toBe(true);
  });
});

describe("routine and step section series schemas", () => {
  const seriesBase = {
    sectionVersion: 1,
    dataVersion: "v1:5:1736467200000",
    bucket: "none" as const,
    tz: null,
    range: routineRange,
  };

  it("parses a routine-volume series", () => {
    const result = RoutineVolumeSeriesResponse.safeParse({
      ...seriesBase,
      sectionId: "routine-volume",
      buckets: [
        {
          start: routineRange.from,
          end: routineRange.to,
          closed: true,
          sampleSize: 3,
          metrics: {
            runs: 3,
            durationSeconds: 900,
            minDurationSeconds: 200,
            maxDurationSeconds: 400,
            darts: 90,
          },
        },
      ],
    });
    expect(result.success).toBe(true);
  });

  it("parses a routine-completion series", () => {
    const result = RoutineCompletionSeriesResponse.safeParse({
      ...seriesBase,
      sectionId: "routine-completion",
      buckets: [
        {
          start: routineRange.from,
          end: routineRange.to,
          closed: true,
          sampleSize: 3,
          metrics: {
            completed: 2,
            abandoned: 1,
            neverStarted: 0,
            stepsCompletedAtAbandon: { "1": 1 },
          },
        },
      ],
    });
    expect(result.success).toBe(true);
  });

  it("parses a step-volume series", () => {
    const result = StepVolumeSeriesResponse.safeParse({
      ...seriesBase,
      sectionId: "step-volume",
      buckets: [
        {
          start: routineRange.from,
          end: routineRange.to,
          closed: true,
          sampleSize: 4,
          metrics: { sessions: 4, durationSeconds: 600, darts: 40 },
        },
      ],
    });
    expect(result.success).toBe(true);
  });

  it("parses a step-result series, including a bucket with no folded sessions", () => {
    const result = StepResultSeriesResponse.safeParse({
      ...seriesBase,
      sectionId: "step-result",
      buckets: [
        {
          start: routineRange.from,
          end: routineRange.to,
          closed: true,
          sampleSize: 4,
          metrics: {
            metrics: { points: 30, darts: 12, hits: 9 },
            headlineMin: 5,
            headlineMax: 15,
            sessions: 4,
            skippedSessions: 0,
          },
        },
        {
          start: routineRange.to,
          end: routineRange.to,
          closed: false,
          sampleSize: 2,
          metrics: {
            metrics: { points: 0, darts: 0, hits: 0 },
            headlineMin: null,
            headlineMax: null,
            sessions: 0,
            skippedSessions: 2,
          },
        },
      ],
    });
    expect(result.success).toBe(true);
  });
});

describe("RoutineStepSessionListResponse", () => {
  it("parses a page of step sessions", () => {
    const result = RoutineStepSessionListResponse.safeParse({
      items: [
        {
          sessionId: "018f1e2a-0000-7000-8000-000000000000",
          rulesetVersionKey: null,
          exerciseRulesetVersionKey: "SWITCHING_V1",
          statusKey: "COMPLETED",
          neverStarted: false,
          startedAt: "2026-01-01T00:00:00.000Z",
          completedAt: "2026-01-01T00:05:00.000Z",
          durationSeconds: 300,
          turnCount: 5,
          dartCount: 15,
          countedScore: 40,
        },
      ],
      nextCursor: null,
      dataVersion: "v1:5:1736467200000",
    });
    expect(result.success).toBe(true);
  });

  it("parses a training-result series response", () => {
    const result = TrainingResultSeriesResponse.safeParse({
      sectionId: "training-result",
      sectionVersion: 1,
      dataVersion: "v1:1:0",
      bucket: "none",
      tz: null,
      range: { from: "2026-01-01T00:00:00Z", to: "2026-02-01T00:00:00Z" },
      buckets: [
        {
          start: "2026-01-01T00:00:00Z",
          end: "2026-02-01T00:00:00Z",
          closed: true,
          sampleSize: 3,
          metrics: {
            "SINGLES_V3|difficulty=EASY|scoring_mode=STANDARD": {
              sessions: 3,
              total: 90,
              best: 41,
            },
          },
        },
      ],
    });
    expect(result.success).toBe(true);
  });
});

describe("StatisticsHomeQuery", () => {
  it("accepts a valid IANA tz", () => {
    expect(
      StatisticsHomeQuery.safeParse({ tz: "Europe/Amsterdam" }).success,
    ).toBe(true);
  });

  it("rejects offset-style zones that Postgres would read differently", () => {
    for (const tz of ["+01:00", "-05:00", "+0100", "1"]) {
      expect(StatisticsHomeQuery.safeParse({ tz }).success).toBe(false);
    }
    expect(StatisticsHomeQuery.safeParse({ tz: "Etc/GMT+5" }).success).toBe(
      true,
    );
    expect(StatisticsHomeQuery.safeParse({ tz: "UTC" }).success).toBe(true);
  });

  it("rejects a missing, unknown or extra param", () => {
    expect(StatisticsHomeQuery.safeParse({}).success).toBe(false);
    expect(StatisticsHomeQuery.safeParse({ tz: "Mars/Olympus" }).success).toBe(
      false,
    );
    expect(
      StatisticsHomeQuery.safeParse({ tz: "UTC", from: "2026-01-01" }).success,
    ).toBe(false);
  });
});

describe("StatisticsHomeResponse", () => {
  const day = (n: number) => ({
    date: `2026-10-${19 + n}`,
    weekday: n + 1,
    value: n === 0 ? null : 60,
  });
  const valid = {
    firstNine: { current: 90, previous: null, delta: null },
    daily: Array.from({ length: 7 }, (_, n) => day(n)),
    weekAverage: 60,
    landing: { cellMm: 4, cells: [[0, -1, 3]] },
  };

  it("accepts a full payload", () => {
    expect(StatisticsHomeResponse.safeParse(valid).success).toBe(true);
  });

  it("requires exactly seven daily entries", () => {
    expect(
      StatisticsHomeResponse.safeParse({
        ...valid,
        daily: valid.daily.slice(1),
      }).success,
    ).toBe(false);
  });
});

describe("session timing schema key order", () => {
  const timing = {
    startedAt: "2026-01-01T00:00:00Z",
    completedAt: "2026-01-01T00:05:00Z",
    durationSeconds: 300,
    turnCount: 10,
    dartCount: 30,
  };
  const id = "018f1e2a-0000-7000-8000-000000000000";

  it("keeps ReplayHeaderSchema key order", () => {
    const parsed = ReplayHeaderSchema.parse({
      sessionId: id,
      gameTypeKey: null,
      rulesetVersionKey: null,
      inputModeKey: "DART_BY_DART",
      statusKey: "COMPLETED",
      contextKey: "STANDALONE",
      activityId: id,
      routineStepSequenceNumber: null,
      configuration: null,
      ...timing,
      exerciseTypeKey: "GAME",
      exerciseRulesetVersionKey: null,
      routineKey: null,
      stepKey: null,
      participants: [],
      stages: [],
    });
    expect(Object.keys(parsed)).toEqual([
      "sessionId",
      "gameTypeKey",
      "rulesetVersionKey",
      "inputModeKey",
      "statusKey",
      "contextKey",
      "activityId",
      "routineStepSequenceNumber",
      "configuration",
      "startedAt",
      "completedAt",
      "durationSeconds",
      "turnCount",
      "dartCount",
      "exerciseTypeKey",
      "exerciseRulesetVersionKey",
      "routineKey",
      "stepKey",
      "participants",
      "stages",
    ]);
  });

  it("keeps game session list item key order", () => {
    const parsed = GameSessionListResponse.parse({
      items: [
        {
          sessionId: id,
          rulesetVersionKey: "501_V1",
          statusKey: "COMPLETED",
          contextKey: "STANDALONE",
          neverStarted: false,
          ...timing,
          countedScore: 501,
        },
      ],
      nextCursor: null,
      totalCount: 1,
      dataVersion: "v1:1:0",
    });
    expect(Object.keys(parsed.items[0]!)).toEqual([
      "sessionId",
      "rulesetVersionKey",
      "statusKey",
      "contextKey",
      "neverStarted",
      "startedAt",
      "completedAt",
      "durationSeconds",
      "turnCount",
      "dartCount",
      "countedScore",
    ]);
  });

  it("keeps step session list item key order", () => {
    const parsed = RoutineStepSessionListResponse.parse({
      items: [
        {
          sessionId: id,
          rulesetVersionKey: null,
          exerciseRulesetVersionKey: "SWITCHING_V1",
          statusKey: "COMPLETED",
          neverStarted: false,
          ...timing,
          countedScore: 40,
        },
      ],
      nextCursor: null,
      dataVersion: "v1:5:0",
    });
    expect(Object.keys(parsed.items[0]!)).toEqual([
      "sessionId",
      "rulesetVersionKey",
      "exerciseRulesetVersionKey",
      "statusKey",
      "neverStarted",
      "startedAt",
      "completedAt",
      "durationSeconds",
      "turnCount",
      "dartCount",
      "countedScore",
    ]);
  });
});

describe("StatisticsRangeQuery variation", () => {
  const base = {
    from: "2026-01-01T00:00:00+01:00",
    to: "2026-09-01T00:00:00+01:00",
  };

  it("parses a numeric variation", () => {
    const result = StatisticsRangeQuery.safeParse({
      ...base,
      variation: "301",
    });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.variation).toBe(301);
  });

  it("leaves variation undefined when absent", () => {
    const result = StatisticsRangeQuery.safeParse(base);
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.variation).toBeUndefined();
  });

  it("accepts both starting-score bounds", () => {
    for (const variation of ["2", "999"]) {
      expect(
        StatisticsRangeQuery.safeParse({ ...base, variation }).success,
      ).toBe(true);
    }
  });

  it.each(["", "abc", "1", "1000", "301.5"])(
    "rejects variation %j",
    (variation) => {
      expect(
        StatisticsRangeQuery.safeParse({ ...base, variation }).success,
      ).toBe(false);
    },
  );
});

describe("GameVariationsResponse", () => {
  it("accepts a variations list", () => {
    expect(
      GameVariationsResponse.safeParse({
        variations: [{ startingScore: 501, sessions: 0 }],
      }).success,
    ).toBe(true);
  });

  it("rejects a negative session count", () => {
    expect(
      GameVariationsResponse.safeParse({
        variations: [{ startingScore: 501, sessions: -1 }],
      }).success,
    ).toBe(false);
  });
});

describe("DoublesProgressResponse", () => {
  const empty = {
    darts: 0,
    hits: 0,
    medianMm: null,
    driftX: null,
    driftY: null,
  };
  const progress = {
    darts: 0,
    latest: empty,
    previous: null,
    verdict: null,
    doubles: [],
    misses: { inside: 0, outside: 0, other: 0 },
    byDart: [],
    preferred: { attempts: 0, doubles: [] },
  };

  it("accepts a player without routine darts", () => {
    expect(DoublesProgressResponse.safeParse(progress).success).toBe(true);
  });

  it("rejects an unknown verdict and the bull as a double's number", () => {
    for (const change of [
      { verdict: "FASTER" },
      { doubles: [{ number: 25, darts: 1, hits: 0 }] },
    ])
      expect(
        DoublesProgressResponse.safeParse({ ...progress, ...change }).success,
      ).toBe(false);
  });
});

describe("SwitchingProgressResponse", () => {
  it("accepts a full payload and an aim without darts", () => {
    expect(SwitchingProgressResponse.parse(SWITCHING)).toEqual(SWITCHING);
  });

  it("rejects a visits row that is not one count per number of hits", () => {
    const segment = { ...SWITCHING.segment, visits: [1, 2, 3] };
    expect(
      SwitchingProgressResponse.safeParse({ ...SWITCHING, segment }).success,
    ).toBe(false);
  });
});

describe("TimeZoneQuery", () => {
  it("takes one IANA time zone and nothing else", () => {
    const accepts = (query: unknown) => TimeZoneQuery.safeParse(query).success;
    expect(accepts({ tz: "Europe/Amsterdam" })).toBe(true);
    expect(accepts({ tz: "Nowhere/Else" })).toBe(false);
    expect(accepts({})).toBe(false);
    expect(accepts({ tz: "UTC", days: "7" })).toBe(false);
  });
});
