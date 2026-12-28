import { generateId } from "@lib/id";
import { getDb } from "@db/client";
import { foldAnswers } from "@lib/training/trivia/checkout-progress";
import type { CheckoutAnswerFact } from "@lib/types";
import {
  findCheckoutAnswers,
  insertCheckoutAnswers,
} from "@repositories/checkout-answer.repository";
import type { CheckoutReviewResponseData } from "@routes/types";
import type { ServiceResult } from "./types";

/**
 * How far back answers count. The longest gap is 30 days, so a checkout that
 * is still practised has climbed back to its gap well within this window, and
 * the read stays bounded.
 */
const WINDOW_DAYS = 400;

/** Stores answers under app-generated ids. A resent batch changes nothing. */
export async function saveCheckoutAnswers(
  playerId: string,
  answers: CheckoutAnswerFact[],
): Promise<void> {
  await insertCheckoutAnswers(
    getDb(),
    playerId,
    answers.map((answer) => ({ ...answer, id: generateId() })),
  );
}

/** Each asked checkout's gap and next day, derived from the player's answers. */
export async function getCheckoutReview(
  playerId: string,
  tz: string,
  now: Date,
): Promise<ServiceResult<CheckoutReviewResponseData>> {
  const since = new Date(now.getTime() - WINDOW_DAYS * 86_400_000);
  const answers = await findCheckoutAnswers(
    getDb(),
    playerId,
    since.toISOString(),
  );
  const items = Object.entries(foldAnswers(answers, tz)).map(
    ([target, progress]) => ({ target: Number(target), ...progress }),
  );
  return { ok: true, data: { items } };
}
