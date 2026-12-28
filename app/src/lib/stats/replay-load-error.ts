import { StatisticsApiError } from "@client/api/statistics";
import type { ReplayLoadError } from "@lib/types";

/** What the replay page shows for each load failure. */
const ERROR_MESSAGES: Record<ReplayLoadError, string> = {
  NOT_FOUND: "This session could not be found.",
  FAILED: "The replay could not be loaded.",
};

/** The route's `NOT_FOUND` gate reads as `NOT_FOUND`; every other failure as `FAILED`. */
export function loadErrorOf(cause: unknown): ReplayLoadError {
  return cause instanceof StatisticsApiError && cause.code === "NOT_FOUND"
    ? "NOT_FOUND"
    : "FAILED";
}

/** The line the replay page shows for `error`; empty when the load went through. */
export function loadErrorMessage(error: ReplayLoadError | null): string {
  return error === null ? "" : ERROR_MESSAGES[error];
}
