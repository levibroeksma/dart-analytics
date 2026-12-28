import type { APIRoute } from "astro";
import { SaveCheckoutAnswersRequest } from "@routes/types";
import { saveCheckoutAnswers } from "@services/checkout-answer.service";
import { ok } from "@server/envelope";
import { parseAndValidateBody } from "@server/parse-json-body";

/** Saves a batch of Checkout Trivia answers; one that is already saved is skipped. */
export const POST: APIRoute = async ({ locals, request }) => {
  const parsed = await parseAndValidateBody(
    SaveCheckoutAnswersRequest,
    request,
    locals.requestId,
  );
  if (!parsed.ok) return parsed.response;

  await saveCheckoutAnswers(locals.auth!.playerId!, parsed.data.answers);
  return ok(null, locals.requestId, 201);
};
