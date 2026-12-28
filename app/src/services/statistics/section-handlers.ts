import { SECTIONS, sectionSite } from "@lib/stats/section-registry";
import { atcDartsPerTargetBuckets } from "@modules/stats/sections/atc-darts-per-target.module";
import { bobs27SurvivalBuckets } from "@modules/stats/sections/bobs27-survival.module";
import { completionBuckets } from "@modules/stats/sections/completion.module";
import { confusionBuckets } from "@modules/stats/sections/confusion.module";
import {
  ELIMINATION_GAMES,
  eliminationBuckets,
  foldEliminationSessions,
} from "@modules/stats/sections/elimination.module";
import {
  FIVES_GAMES,
  fivesBuckets,
  foldFivesSessions,
} from "@modules/stats/sections/fives.module";
import { groupingBuckets } from "@modules/stats/sections/grouping.module";
import { heatmapBuckets } from "@modules/stats/sections/heatmap.module";
import { looseDartsBuckets } from "@modules/stats/sections/loose-darts.module";
import {
  foldMarksSessions,
  MARKS_GAMES,
  marksBuckets,
} from "@modules/stats/sections/marks.module";
import { missDirectionBuckets } from "@modules/stats/sections/miss-direction.module";
import { scoringTrendBuckets } from "@modules/stats/sections/scoring-trend.module";
import { sessionResultBuckets } from "@modules/stats/sections/session-result.module";
import { shanghaiCountBuckets } from "@modules/stats/sections/shanghai-count.module";
import { targetAccuracyBuckets } from "@modules/stats/sections/target-accuracy.module";
import { trainingResultBuckets } from "@modules/stats/sections/training-result.module";
import { trebleRateBuckets } from "@modules/stats/sections/treble-rate.module";
import { volumeBuckets } from "@modules/stats/sections/volume.module";
import {
  confusionFromSessions,
  heatmapServerHandler,
  looseDartsFromSessions,
  missDirectionFromSessions,
  targetAccuracyFromSessions,
} from "@services/statistics/section-aims";
import { replayLoad, stepsHandler } from "@services/statistics/section-folds";
import {
  handler,
  loadBucketedSessions,
  loadHeatmapCells,
  loadHitNumberCells,
  loadIntentCells,
  loadIntentLandings,
  loadIntentMoments,
  loadMissSectors,
  loadVisitScoring,
} from "@services/statistics/section-loads";
import { X01_HANDLERS } from "@services/statistics/x01-section-handlers";
import type {
  ComputeSite,
  GameTypeKey,
  SectionId,
  StatusFilter,
} from "@lib/types";
import type {
  EliminationFoldedSession,
  FivesFoldedSession,
  MarksFoldedSession,
} from "@modules/types";
import type { SectionHandler } from "@services/types";

/**
 * Every section's handler, keyed by the `ComputeSite` it runs at for a given
 * game (`sectionSite`, phase-4 decision 5) — `getGameSection` resolves the
 * site first, then looks up this table. Phase 1-3's sections keep their one
 * site, unchanged; the four widened board sections gain a `server` entry
 * that shares `stepsLoad` with the three game-specific sections.
 */
const HANDLERS: Record<
  SectionId,
  Partial<Record<ComputeSite, SectionHandler>>
> = {
  completion: { sql: handler(loadBucketedSessions, completionBuckets) },
  volume: { sql: handler(loadBucketedSessions, volumeBuckets) },
  "session-result": {
    sql: handler(loadBucketedSessions, sessionResultBuckets),
  },
  "target-accuracy": {
    sql: handler(loadIntentCells, targetAccuracyBuckets),
    server: stepsHandler(targetAccuracyFromSessions),
  },
  confusion: {
    sql: handler(loadIntentCells, confusionBuckets),
    server: stepsHandler(confusionFromSessions),
  },
  "loose-darts": {
    sql: handler(loadIntentLandings, looseDartsBuckets),
    server: stepsHandler(looseDartsFromSessions),
  },
  grouping: { sql: handler(loadIntentMoments, groupingBuckets) },
  "miss-direction": {
    sql: handler(loadMissSectors, missDirectionBuckets),
    server: stepsHandler(missDirectionFromSessions),
  },
  heatmap: {
    sql: handler(loadHeatmapCells, heatmapBuckets),
    server: heatmapServerHandler,
  },
  "scoring-trend": { sql: handler(loadVisitScoring, scoringTrendBuckets) },
  "treble-rate": { sql: handler(loadHitNumberCells, trebleRateBuckets) },
  ...X01_HANDLERS,
  "atc-darts-per-target": { server: stepsHandler(atcDartsPerTargetBuckets) },
  "bobs27-survival": { server: stepsHandler(bobs27SurvivalBuckets) },
  "shanghai-count": { server: stepsHandler(shanghaiCountBuckets) },
  elimination: {
    server: {
      load: replayLoad(ELIMINATION_GAMES, foldEliminationSessions),
      shape: (rows, ctx) =>
        eliminationBuckets(rows as EliminationFoldedSession[], ctx),
    },
  },
  fives: {
    server: {
      load: replayLoad(FIVES_GAMES, foldFivesSessions),
      shape: (rows, ctx) => fivesBuckets(rows as FivesFoldedSession[], ctx),
    },
  },
  marks: {
    server: {
      load: replayLoad(MARKS_GAMES, foldMarksSessions),
      shape: (rows, ctx) => marksBuckets(rows as MarksFoldedSession[], ctx),
    },
  },
  "training-result": { server: stepsHandler(trainingResultBuckets) },
};

/**
 * Resolves one `(section, game)` pair's handler via `sectionSite` — the
 * single dispatch point `getGameSection` uses, exported so a registry-
 * coverage test can assert every `sectionsForGame` pair actually resolves
 * one without reaching into `HANDLERS` itself.
 */
export function resolveSectionHandler(
  sectionId: SectionId,
  gameTypeKey: GameTypeKey,
  hasTarget = false,
): SectionHandler | undefined {
  return HANDLERS[sectionId][
    sectionSite(SECTIONS[sectionId], gameTypeKey, hasTarget)
  ];
}

/**
 * Resolves the accepted `status` values for a section (D367 decision 5): an
 * `includesAbandoned` section accepts only `all`, every other section only
 * `completed`. Either default applies when the caller omits `status`.
 */
export function sectionStatuses(
  includesAbandoned: boolean,
  status: StatusFilter | undefined,
): { statuses: string[] } | { error: string } {
  if (includesAbandoned) {
    if (status !== undefined && status !== "all") {
      return { error: "this section only accepts status=all" };
    }
    return { statuses: ["COMPLETED", "ABANDONED"] };
  }
  if (status !== undefined && status !== "completed") {
    return { error: "this section only accepts status=completed" };
  }
  return { statuses: ["COMPLETED"] };
}
