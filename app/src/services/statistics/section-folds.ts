import { sessionSteps } from "@modules/stats/session-steps.module";
import { ownerSessions } from "@modules/stats/replay.module";
import { sessionCheckoutVisits } from "@modules/stats/x01-checkout-sessions.module";
import { inferredSessions } from "@modules/stats/x01-inferred-darts.module";
import {
  findDartFoldRows,
  findReplayFoldRows,
  findSetSequences,
  findX01FoldRows,
} from "@repositories/statistics.repository";
import { sectionScope } from "@services/statistics/section-context";
import type { SeriesBucket } from "@lib/types";
import type {
  BucketedSession,
  FoldedSession,
  InferredSession,
  OwnerSession,
  SessionSteps,
  X01FoldRow,
} from "@modules/types";
import type {
  SectionContext,
  SectionHandler,
  SectionLoadResult,
  ShapeContext,
  StatisticsDb,
} from "@services/types";

/**
 * Adapts a `SessionSteps` shape function — every derived-intent and
 * game-specific section — into a `SectionHandler` sharing
 * `stepsLoad`, so its own `skippedSessions` count always reaches
 * `SectionLoadResult`.
 */
export function stepsHandler(
  shape: (
    sessions: readonly SessionSteps<unknown>[],
    ctx: ShapeContext,
  ) => SeriesBucket<unknown>[],
): SectionHandler {
  return {
    load: async (db, ctx) => {
      const { sessions, skippedSessions } = await stepsLoad(db, ctx);
      return { rows: sessions, skippedSessions };
    },
    shape: (rows, ctx) => shape(rows as SessionSteps<unknown>[], ctx),
  };
}

/**
 * One session's checkout visits, tagged with the bucket its own
 * `completed_at` falls in — identical across every row of that session.
 */
function bucketedSessionsFromFoldRows(
  rows: readonly X01FoldRow[],
  setSequences: ReadonlyMap<string, number>,
): {
  sessions: BucketedSession[];
  skippedSessions: number;
} {
  const bucketsBySession = new Map<
    string,
    { bucketStart: string; bucketEnd: string }
  >();
  for (const row of rows) {
    if (!bucketsBySession.has(row.sessionId)) {
      bucketsBySession.set(row.sessionId, {
        bucketStart: row.bucketStart,
        bucketEnd: row.bucketEnd,
      });
    }
  }
  const sessions = sessionCheckoutVisits(rows, setSequences).map((session) => ({
    ...session,
    ...bucketsBySession.get(session.sessionId)!,
  }));
  return {
    sessions,
    skippedSessions: sessions.filter((session) => session.undecodable).length,
  };
}

/**
 * The shared load for every server-folded section: every `v_x01_checkout_darts` dart the scope covers, folded per
 * session and tagged with its bucket. The `MAX_FOLD_DARTS` gate runs earlier
 * in `getGameSection`, before this is ever called.
 */
async function foldLoad(
  db: StatisticsDb,
  ctx: SectionContext,
): Promise<{ sessions: BucketedSession[]; skippedSessions: number }> {
  const [rows, setSequences] = await Promise.all([
    findX01FoldRows(db, {
      ...sectionScope(ctx),
      bucket: ctx.bucket,
      tz: ctx.tz,
    }),
    findSetSequences(db, ctx.playerId),
  ]);
  return bucketedSessionsFromFoldRows(rows, setSequences);
}

/**
 * Adapts a `BucketedSession` shape function — every server-folded checkout
 * section — into a `SectionHandler` sharing `foldLoad`, so the count of
 * sessions skipped for an undecodable snapshot always reaches
 * `SectionLoadResult`.
 */
export function foldHandler(
  shape: (
    sessions: readonly BucketedSession[],
    ctx: ShapeContext,
  ) => SeriesBucket<unknown>[],
): SectionHandler {
  return {
    load: async (db, ctx) => {
      const { sessions, skippedSessions } = await foldLoad(db, ctx);
      return { rows: sessions, skippedSessions };
    },
    shape: (rows, ctx) => shape(rows as BucketedSession[], ctx),
  };
}

/** `foldLoad`'s sessions walked into `InferredSession`s; an undecodable snapshot or an unlocated dart counts its session as skipped. */
export async function inferredLoad(
  db: StatisticsDb,
  ctx: SectionContext,
): Promise<{ sessions: InferredSession[]; skippedSessions: number }> {
  const { sessions } = await foldLoad(db, ctx);
  return inferredSessions(sessions);
}

/**
 * Adapts an `InferredSession` shape function -- every intent-inferred 501
 * section -- into a `SectionHandler` sharing `foldLoad`, so sessions with an
 * undecodable snapshot or an unlocated dart reach `skippedSessions`.
 */
export function aimHandler(
  shape: (
    sessions: readonly InferredSession[],
    ctx: ShapeContext,
  ) => SeriesBucket<unknown>[],
): SectionHandler {
  return {
    load: async (db, ctx) => {
      const { sessions, skippedSessions } = await inferredLoad(db, ctx);
      return { rows: sessions, skippedSessions };
    },
    shape: (rows, ctx) => shape(rows as InferredSession[], ctx),
  };
}

/**
 * The shared load for every derived-intent and game-specific server section: every `v_stats_dart_facts` dart the scope covers
 * (`findDartFoldRows`), folded per session through its
 * own engine reducer (`sessionSteps`, `session-steps.module.ts`) — mirroring
 * `foldLoad`'s phase-3 shape. The `MAX_FOLD_DARTS` gate runs earlier in
 * `getGameSection`, before this is ever called.
 */
export async function stepsLoad(
  db: StatisticsDb,
  ctx: SectionContext,
): Promise<{ sessions: SessionSteps<unknown>[]; skippedSessions: number }> {
  const rows = await findDartFoldRows(db, {
    ...sectionScope(ctx),
    bucket: ctx.bucket,
    tz: ctx.tz,
  });
  return sessionSteps(rows);
}

/**
 * A replay load over `games`: every participant's darts of the owner's
 * sessions in scope (`findReplayFoldRows`), grouped into sessions and
 * replayed through `fold`. A session that cannot be grouped or replayed adds
 * to `skippedSessions`.
 */
export function replayLoad<G extends string, M>(
  games: readonly G[],
  fold: (sessions: OwnerSession<G>[]) => {
    sessions: FoldedSession<M>[];
    skippedSessions: number;
  },
): (db: StatisticsDb, ctx: SectionContext) => Promise<SectionLoadResult> {
  return async (db, ctx) => {
    const rows = await findReplayFoldRows(db, {
      ...sectionScope(ctx),
      bucket: ctx.bucket,
      tz: ctx.tz,
    });
    const grouped = ownerSessions(rows, games);
    const folded = fold(grouped.sessions);
    return {
      rows: folded.sessions,
      skippedSessions: grouped.skippedSessions + folded.skippedSessions,
    };
  };
}
