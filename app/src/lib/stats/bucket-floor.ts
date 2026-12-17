import { zonedUnitStart } from "@lib/stats/merge-metrics";
import type { Bucket } from "./types";

/**
 * The start of the `unit` bucket holding `from`, in `tz`, as UTC ISO text:
 * Postgres's `date_trunc(unit, from AT TIME ZONE tz) AT TIME ZONE tz`, weeks
 * starting Monday (`00-Overview.md` §5).
 */
export function bucketFloor(
  from: string,
  unit: Exclude<Bucket, "none">,
  tz: string,
): string {
  return zonedUnitStart(from, unit, tz).toISOString();
}
