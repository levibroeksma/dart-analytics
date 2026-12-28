import { bucketFloor } from "@lib/stats/bucket-floor";
import {
  decodeCursor,
  encodeCursor,
} from "@modules/stats/sections/series.module";
import { sectionStatuses } from "@services/statistics/section-handlers";
import type { Bucket, StatusFilter } from "@lib/types";
import type { RoutineStepScope } from "@modules/types";
import type { StatisticsRangeQueryData } from "@routes/types";
import type { SectionContext, ServiceResult } from "@services/types";

/** A `VALIDATION_FAILED` result carrying one reason. */
export function validationFailed(reason: string): ServiceResult<never> {
  return { ok: false, code: "VALIDATION_FAILED", details: { reason } };
}

/** The session list accepts and defaults to every status value (decision 5). */
export function listStatuses(status: StatusFilter | undefined): string[] {
  if (status === "completed") return ["COMPLETED"];
  if (status === "abandoned") return ["ABANDONED"];
  return ["COMPLETED", "ABANDONED"];
}

/** A row every paginated session list can page on: the two fields `encodeCursor`/`decodeCursor` key by. */
type SessionListRow = { completedAt: string; sessionId: string };

/** Decodes a session list's own `cursor` param, shared by every paginated session list; `data: undefined` means no cursor was given. */
export function decodeSessionCursor(
  cursor: string | undefined,
):
  | { ok: true; data: SessionListRow | undefined }
  | { ok: false; reason: string } {
  if (cursor === undefined) return { ok: true, data: undefined };
  const decoded = decodeCursor(cursor);
  if (decoded === null) return { ok: false, reason: "cursor is malformed" };
  return { ok: true, data: decoded };
}

/**
 * Pages `rows` at `limit`, given the caller fetched `limit + 1` deep: the
 * extra row proves a further page exists and becomes `nextCursor`, dropped
 * from `items`. Shared by every paginated session list.
 */
export function pageSessions<T extends SessionListRow>(
  rows: T[],
  limit: number,
): { items: T[]; nextCursor: string | null } {
  const hasMore = rows.length > limit;
  const items = hasMore ? rows.slice(0, limit) : rows;
  const last = items[items.length - 1];
  const nextCursor =
    hasMore && last
      ? encodeCursor({
          completedAt: last.completedAt,
          sessionId: last.sessionId,
        })
      : null;
  return { items, nextCursor };
}

/**
 * Resolves the three checks a routine or step section dispatch repeats
 * before it can read anything: whether `bucket` is allowed on this section,
 * which `status` values the request accepts, and the request's own `from`
 * (floored to the bucket start once bucketed, so the `range` a caller gets
 * back matches what was actually queried). Shared by all three section
 * dispatch paths (game and both routine paths); the game path runs its
 * bucket and `target` checks first to keep `00-Overview.md` §5's
 * bucket → target → status order (a routine section has no `target`).
 */
export function resolveSectionRange(
  meta: { bucketable: boolean; includesAbandoned: boolean },
  q: {
    from: string;
    bucket: Bucket;
    tz?: string;
    status?: StatusFilter;
  },
): { from: string; statuses: string[] } | { error: string } {
  if (q.bucket !== "none" && !meta.bucketable) {
    return { error: "this section does not support bucket" };
  }

  const resolvedStatus = sectionStatuses(meta.includesAbandoned, q.status);
  if ("error" in resolvedStatus) {
    return { error: resolvedStatus.error };
  }

  const from =
    q.bucket === "none" ? q.from : bucketFloor(q.from, q.bucket, q.tz!);

  return { from, statuses: resolvedStatus.statuses };
}

/** The part of a section context read off the query: range end, bucket, time zone, and the context a routine step forces to `"routine"`. */
export function queryScope(
  q: StatisticsRangeQueryData,
  routineStep: RoutineStepScope | undefined,
): Pick<SectionContext, "to" | "bucket" | "tz" | "context"> {
  return {
    to: q.to,
    bucket: q.bucket,
    tz: q.bucket === "none" ? undefined : q.tz,
    context: routineStep === undefined ? q.context : "routine",
  };
}
