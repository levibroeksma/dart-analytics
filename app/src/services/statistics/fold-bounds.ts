import { MAX_LANDING_DARTS } from "@lib/stats/constants";
import { MAX_FOLD_DARTS } from "@lib/stats/section-registry";
import { findScopeDartCount } from "@repositories/statistics.repository";
import { sectionScope } from "@services/statistics/section-context";
import type { ComputeSite, SectionId } from "@lib/types";
import type { SectionContext, StatisticsDb } from "@services/types";

/**
 * The `MAX_FOLD_DARTS` gate:
 * above the cap, the `VALIDATION_FAILED` reason naming it; `null` when a
 * `server`-site scope is within it, or the site this game resolves the
 * section to is not `server` at all. Takes the resolved `site`, not
 * `meta.computeSite` directly, so a section whose site only becomes `server`
 * through `siteByTag` (the four widened board sections, on a derived game)
 * is bounded exactly like one declared `server` outright.
 */
export async function foldBoundReason(
  db: StatisticsDb,
  site: ComputeSite,
  ctx: SectionContext,
): Promise<string | null> {
  if (site !== "server") return null;
  const dartCount = await findScopeDartCount(db, sectionScope(ctx));
  if (dartCount <= MAX_FOLD_DARTS) return null;
  return foldBoundMessage(dartCount);
}

/** The `VALIDATION_FAILED` reason when a `loose-darts` read at the `sql` site would load more than `MAX_LANDING_DARTS` per-dart rows; `null` otherwise. */
export async function landingBoundReason(
  db: StatisticsDb,
  sectionId: SectionId,
  site: ComputeSite,
  ctx: SectionContext,
): Promise<string | null> {
  if (sectionId !== "loose-darts" || site !== "sql") return null;
  const dartCount = await findScopeDartCount(db, sectionScope(ctx));
  if (dartCount <= MAX_LANDING_DARTS) return null;
  return `range holds ${dartCount} darts; loose-darts reads at most ${MAX_LANDING_DARTS} — request a shorter range`;
}

/** The `MAX_FOLD_DARTS` gate's own `VALIDATION_FAILED` reason, shared by every server-folded section — game or routine step. */
export function foldBoundMessage(dartCount: number): string {
  return `range holds ${dartCount} darts; server sections fold at most ${MAX_FOLD_DARTS} — request a shorter range`;
}
