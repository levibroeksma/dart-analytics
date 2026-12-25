import { timeoutSignal } from "@client/timeout";
import { apiRequest } from "./client";
import type { CreateBugReportRequestInput } from "./types";
import { unwrapOrThrow } from "./unwrap";

/** Longer than other requests get: a screenshot can take a while on a phone connection. */
const SEND_TIMEOUT_MS = 60_000;

/** Sends one bug report. Never retried here, so one press sends at most one email. */
export async function createBugReport(
  report: CreateBugReportRequestInput,
): Promise<void> {
  unwrapOrThrow(
    await apiRequest("/api/bug-reports", {
      method: "POST",
      body: JSON.stringify(report),
      signal: timeoutSignal(SEND_TIMEOUT_MS),
    }),
  );
}
