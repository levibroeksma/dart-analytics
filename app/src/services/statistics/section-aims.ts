import { confusionBuckets } from "@modules/stats/sections/confusion.module";
import {
  heatmapBuckets,
  heatmapCellRowsFromAims,
  inferredHeatmapCellRows,
} from "@modules/stats/sections/heatmap.module";
import {
  aimCellRows,
  aimLandingRows,
} from "@modules/stats/sections/intent-cells.module";
import { looseDartsBuckets } from "@modules/stats/sections/loose-darts.module";
import {
  aimMissRows,
  missDirectionBuckets,
} from "@modules/stats/sections/miss-direction.module";
import { targetAccuracyBuckets } from "@modules/stats/sections/target-accuracy.module";
import { inferredLoad, stepsLoad } from "@services/statistics/section-folds";
import type { SeriesBucket } from "@lib/types";
import type { HeatmapCellRow, SessionSteps } from "@modules/types";
import type { SectionHandler, ShapeContext } from "@services/types";

/** `target-accuracy`'s `server`-site shape (phase-4 decision 1): the fold's recovered aims, fed through phase-2's own bucket function. */
export function targetAccuracyFromSessions(
  sessions: readonly SessionSteps<unknown>[],
  ctx: ShapeContext,
): SeriesBucket<unknown>[] {
  return targetAccuracyBuckets(aimCellRows(sessions), ctx);
}

/**
 * `heatmap`'s `server`-site handler, binning cells at load time: on an
 * `intent-inferred` game (the only one `inferredAim` is set on) through
 * `inferredLoad` and the darts resolved to that aim (x01 inferred-aim design
 * §5), on a derived game (Group C) through `stepsLoad` and the darts whose
 * recovered aim matches `target`.
 */
export const heatmapServerHandler: SectionHandler = {
  load: async (db, ctx) => {
    if (ctx.inferredAim !== null) {
      const { sessions, skippedSessions } = await inferredLoad(db, ctx);
      return {
        rows: inferredHeatmapCellRows(sessions, ctx.inferredAim),
        skippedSessions,
      };
    }
    const { sessions, skippedSessions } = await stepsLoad(db, ctx);
    return {
      rows:
        ctx.target === null
          ? []
          : heatmapCellRowsFromAims(sessions, ctx.target),
      skippedSessions,
    };
  },
  shape: (rows, ctx) => heatmapBuckets(rows as HeatmapCellRow[], ctx),
};

/** `confusion`'s `server`-site shape (phase-4 decision 1): the fold's recovered aims, fed through phase-2's own bucket function. */
export function confusionFromSessions(
  sessions: readonly SessionSteps<unknown>[],
  ctx: ShapeContext,
): SeriesBucket<unknown>[] {
  return confusionBuckets(aimCellRows(sessions), ctx);
}

/** `loose-darts`'s `server`-site shape (phase-4 decision 1): the fold's recovered aims, fed through phase-2's own bucket function. */
export function looseDartsFromSessions(
  sessions: readonly SessionSteps<unknown>[],
  ctx: ShapeContext,
): SeriesBucket<unknown>[] {
  return looseDartsBuckets(aimLandingRows(sessions), ctx);
}

/** `miss-direction`'s `server`-site shape (phase-4 decision 7): the fold's missed aimed darts, fed through phase-2's own bucket function. */
export function missDirectionFromSessions(
  sessions: readonly SessionSteps<unknown>[],
  ctx: ShapeContext,
): SeriesBucket<unknown>[] {
  return missDirectionBuckets(aimMissRows(sessions), ctx);
}
