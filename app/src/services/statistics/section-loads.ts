import { HEATMAP_CELL_MM } from "@modules/stats/sections/heatmap.module";
import { missReferences } from "@modules/stats/sections/miss-direction.module";
import { SCORE_BANDS } from "@modules/stats/sections/scoring-trend.module";
import {
  findBucketedSessionAggregates,
  findHeatmapCells,
  findHitNumberCells,
  findIntentCells,
  findIntentLandings,
  findIntentMoments,
  findMissSectors,
  findVisitScoring,
} from "@repositories/statistics.repository";
import { dartScope, sectionScope } from "@services/statistics/section-context";
import type { SeriesBucket } from "@lib/types";
import type {
  AimLanding,
  HeatmapCellRow,
  HitNumberCellRow,
  IntentCellRow,
  IntentMomentRow,
  MissSectorRow,
  StatsBucketRow,
  VisitScoringRow,
} from "@modules/types";
import type {
  SectionContext,
  SectionHandler,
  ShapeContext,
  StatisticsDb,
} from "@services/types";

export function loadBucketedSessions(
  db: StatisticsDb,
  ctx: SectionContext,
): Promise<StatsBucketRow[]> {
  return findBucketedSessionAggregates(db, {
    ...dartScope(ctx),
    bucket: ctx.bucket,
    tz: ctx.tz,
  });
}

export function loadIntentCells(
  db: StatisticsDb,
  ctx: SectionContext,
): Promise<IntentCellRow[]> {
  return findIntentCells(db, {
    ...dartScope(ctx),
    bucket: ctx.bucket,
    tz: ctx.tz,
  });
}

export function loadIntentLandings(
  db: StatisticsDb,
  ctx: SectionContext,
): Promise<AimLanding[]> {
  return findIntentLandings(db, {
    ...dartScope(ctx),
    bucket: ctx.bucket,
    tz: ctx.tz,
  });
}

export function loadIntentMoments(
  db: StatisticsDb,
  ctx: SectionContext,
): Promise<IntentMomentRow[]> {
  return findIntentMoments(db, {
    ...dartScope(ctx),
    bucket: ctx.bucket,
    tz: ctx.tz,
  });
}

export function loadMissSectors(
  db: StatisticsDb,
  ctx: SectionContext,
): Promise<MissSectorRow[]> {
  return findMissSectors(db, {
    ...dartScope(ctx),
    refs: missReferences(),
  });
}

export function loadHeatmapCells(
  db: StatisticsDb,
  ctx: SectionContext,
): Promise<HeatmapCellRow[]> {
  return findHeatmapCells(db, {
    ...dartScope(ctx),
    cellMm: HEATMAP_CELL_MM,
    target: ctx.target,
  });
}

export function loadVisitScoring(
  db: StatisticsDb,
  ctx: SectionContext,
): Promise<VisitScoringRow[]> {
  return findVisitScoring(db, {
    ...sectionScope(ctx),
    bucket: ctx.bucket,
    tz: ctx.tz,
    bands: SCORE_BANDS,
  });
}

export function loadHitNumberCells(
  db: StatisticsDb,
  ctx: SectionContext,
): Promise<HitNumberCellRow[]> {
  return findHitNumberCells(db, {
    ...sectionScope(ctx),
    bucket: ctx.bucket,
    tz: ctx.tz,
  });
}

/** Adapts one reader/shaper pair — each typed to its own row shape — into the uniform `SectionHandler` the registry dispatches through. */
export function handler<TRow>(
  load: (db: StatisticsDb, ctx: SectionContext) => Promise<TRow[]>,
  shape: (rows: readonly TRow[], ctx: ShapeContext) => SeriesBucket<unknown>[],
): SectionHandler {
  return {
    load: async (db, ctx) => ({ rows: await load(db, ctx) }),
    shape: (rows, ctx) => shape(rows as TRow[], ctx),
  };
}
