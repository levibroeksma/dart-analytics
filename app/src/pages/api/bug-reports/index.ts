import type { APIRoute } from "astro";
import { CreateBugReportRequest } from "@routes/types";
import { sendBugReport } from "@services/bug-report.service";
import { ok, fail } from "@server/envelope";
import { parseAndValidateBody } from "@server/parse-json-body";

/** Emails the caller's bug report to the owner; nothing is stored. */
export const POST: APIRoute = async ({ locals, request }) => {
  const auth = locals.auth!;

  const parsed = await parseAndValidateBody(
    CreateBugReportRequest,
    request,
    locals.requestId,
  );
  if (!parsed.ok) return parsed.response;

  const result = await sendBugReport(
    { playerId: auth.playerId!, email: auth.email },
    parsed.data,
  );
  if (!result.ok) return fail(result.code, locals.requestId, result.details);
  return ok(result.data, locals.requestId, 201);
};
