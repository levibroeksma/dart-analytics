import { SessionApiError } from "@client/api/session-api-error";
import type { SaveFailure } from "./types";

/** The longest auth-library message the save error repeats. */
const MAX_CAUSE_MESSAGE = 80;

/**
 * The cause shown inside the save error. An API refusal shows its code and
 * the first block of the server's request id, e.g. ` (UNAUTHORIZED, ref
 * 7f3a91c2)`, so a failed save on a phone can be matched to its Worker log
 * line. Any other coded error (the auth library failing to get a login
 * token) shows its code and its own message, e.g. ` (unexpected_failure:
 * HTTP 502 Bad Gateway)`. Empty when the error carries no code.
 */
export function saveFailureCause(error: SaveFailure): string {
  if (typeof error.code !== "string" || !error.code) return "";
  if (error instanceof SessionApiError) {
    const ref = error.requestId ? `, ref ${error.requestId.split("-")[0]}` : "";
    return ` (${error.code}${ref})`;
  }
  const message =
    typeof error.message === "string" && error.message
      ? `: ${error.message.slice(0, MAX_CAUSE_MESSAGE)}`
      : "";
  return ` (${error.code}${message})`;
}

/** Whether the server refused because the session was already completed, which a retried save counts as success. */
export function isAlreadyCompleted(error: SaveFailure): boolean {
  return (
    error.code === "SESSION_ALREADY_COMPLETED" ||
    error.message?.includes("SESSION_ALREADY_COMPLETED") === true
  );
}
