import { getDb } from "@db/client";
import {
  HOME_CELL_MM,
  HOME_GAME_TYPES,
  homeWindows,
  shapeHomeStats,
} from "@modules/stats/home-stats.module";
import { SCORE_BANDS } from "@modules/stats/sections/scoring-trend.module";
import {
  findHomeHeatmapCells,
  findHomeScoring,
} from "@repositories/statistics.repository";
import type { HomeStats } from "@modules/types";
import type { ServiceResult } from "@services/types";

/**
 * The Home page's three stat blocks for `q.now` in `q.tz`: first-9 average
 * over the last 30 local days against the 30 before, the last 7 daily
 * averages, and the last 30 days' landing cells, over completed `501` and
 * Score Training sessions.
 */
export async function getHomeStats(
  playerId: string,
  q: { tz: string; now: Date },
): Promise<ServiceResult<HomeStats>> {
  const db = getDb();
  const windows = homeWindows(q.now, q.tz);
  const scope = {
    playerId,
    gameTypeKeys: [...HOME_GAME_TYPES],
    to: windows.to,
  };
  const [rows, cells] = await Promise.all([
    findHomeScoring(db, {
      ...scope,
      from: windows.previousFrom,
      tz: q.tz,
      bands: SCORE_BANDS,
    }),
    findHomeHeatmapCells(db, {
      ...scope,
      from: windows.currentFrom,
      cellMm: HOME_CELL_MM,
    }),
  ]);
  return {
    ok: true,
    data: shapeHomeStats({ rows, cells, windows, tz: q.tz }),
  };
}
