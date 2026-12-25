import { env } from "cloudflare:workers";
import type { BugReportMail } from "./types";

/**
 * The Worker's bug report bindings and addresses, or null until all four are
 * set (`app/DEPLOYMENT.md` Phase 6): the `BUG_REPORT_EMAIL` and
 * `BUG_REPORT_LIMIT` bindings and the `BUG_REPORT_FROM` and `BUG_REPORT_TO`
 * secrets.
 */
export function bugReportMail(): BugReportMail | null {
  const {
    BUG_REPORT_EMAIL: email,
    BUG_REPORT_LIMIT: limiter,
    BUG_REPORT_FROM: from,
    BUG_REPORT_TO: to,
  } = env;
  return email && limiter && from && to ? { email, limiter, from, to } : null;
}
