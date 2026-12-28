import { getDb } from "@db/client";
import { encodeDataVersion } from "@modules/stats/sections/series.module";
import {
  countGameSessions,
  findGameDataVersion,
  findGameSessionsPage,
  findGameVariations,
} from "@repositories/statistics.repository";
import {
  decodeSessionCursor,
  listStatuses,
  pageSessions,
  validationFailed,
} from "@services/statistics/shared";
import type { GameTypeKey } from "@lib/types";
import type { GameVariation, RoutineStepScope } from "@modules/types";
import type { SessionListQueryData } from "@routes/types";
import type { GameSessionList, ServiceResult } from "@services/types";

const DEFAULT_VARIATION = 501;

/**
 * The variation a 501 read narrows to (D556): the requested starting score,
 * `501` when none was sent, nothing for a routine step or any other game --
 * which reject a requested one.
 */
export function resolveVariation(
  gameTypeKey: GameTypeKey,
  requested: number | undefined,
  routineStep: RoutineStepScope | undefined,
): { variation: number | undefined } | { error: string } {
  const applies = gameTypeKey === "501" && routineStep === undefined;
  if (applies) return { variation: requested ?? DEFAULT_VARIATION };
  if (requested === undefined) return { variation: undefined };
  return { error: "variation applies to the 501 game only" };
}

/** A game's paginated session list (`00-Overview.md` §6), newest first. */
export async function listGameSessions(
  playerId: string,
  gameTypeKey: GameTypeKey,
  q: SessionListQueryData,
): Promise<ServiceResult<GameSessionList>> {
  const cursor = decodeSessionCursor(q.cursor);
  if (!cursor.ok) {
    return validationFailed(cursor.reason);
  }

  const resolved = resolveVariation(gameTypeKey, q.variation, undefined);
  if ("error" in resolved) {
    return validationFailed(resolved.error);
  }

  const db = getDb();
  const filter = {
    playerId,
    gameTypeKey,
    from: q.from,
    to: q.to,
    statuses: listStatuses(q.status),
    context: q.context,
    variation: resolved.variation,
  };
  const [rows, totalCount, dataVersionInput] = await Promise.all([
    findGameSessionsPage(db, { ...filter, limit: q.limit, after: cursor.data }),
    countGameSessions(db, filter),
    findGameDataVersion(db, playerId, gameTypeKey),
  ]);

  const { items, nextCursor } = pageSessions(rows, q.limit);

  return {
    ok: true,
    data: {
      items,
      nextCursor,
      totalCount,
      dataVersion: encodeDataVersion(dataVersionInput),
    },
  };
}

/** The owner's variations of a game (D556): `501` always first, then ascending; `NOT_FOUND` for any other game. */
export async function listGameVariations(
  playerId: string,
  gameTypeKey: GameTypeKey,
): Promise<ServiceResult<{ variations: GameVariation[] }>> {
  if (gameTypeKey !== "501") {
    return { ok: false, code: "NOT_FOUND" };
  }
  const rows = await findGameVariations(getDb(), playerId, gameTypeKey);
  const isHome = (row: GameVariation) =>
    row.startingScore === DEFAULT_VARIATION;
  const home = rows.find(isHome) ?? {
    startingScore: DEFAULT_VARIATION,
    sessions: 0,
  };
  return {
    ok: true,
    data: { variations: [home, ...rows.filter((r) => !isHome(r))] },
  };
}
