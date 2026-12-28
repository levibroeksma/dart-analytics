import { and, asc, eq, gte } from "drizzle-orm";
import type { getDb } from "@db/client";
import { checkoutAnswers, vCheckoutAnswers } from "@db/schema";
import type { CheckoutAnswerRow } from "./interfaces";
import { nonNull } from "./row-helpers";

type Db = ReturnType<typeof getDb>;

/** The player's answers given at or after `since`, oldest first. */
export async function findCheckoutAnswers(
  db: Db,
  playerId: string,
  since: string,
): Promise<CheckoutAnswerRow[]> {
  const rows = await db
    .select({
      target: vCheckoutAnswers.targetNumber,
      answer: vCheckoutAnswers.answer,
      responseMs: vCheckoutAnswers.responseMs,
      answeredAt: vCheckoutAnswers.answeredAt,
    })
    .from(vCheckoutAnswers)
    .where(
      and(
        eq(vCheckoutAnswers.playerId, playerId),
        gte(vCheckoutAnswers.answeredAt, since),
      ),
    )
    .orderBy(asc(vCheckoutAnswers.answeredAt));
  return rows.map((row) => ({
    target: nonNull(row.target, "target_number"),
    answer: nonNull(row.answer, "answer"),
    responseMs: nonNull(row.responseMs, "response_ms"),
    answeredAt: nonNull(row.answeredAt, "answered_at"),
  }));
}

/** Adds the answers in one statement; one the player already has for that moment is skipped. */
export async function insertCheckoutAnswers(
  db: Db,
  playerId: string,
  answers: (CheckoutAnswerRow & { id: string })[],
): Promise<void> {
  const createdAt = new Date().toISOString();
  await db
    .insert(checkoutAnswers)
    .values(
      answers.map(({ id, target, answer, responseMs, answeredAt }) => ({
        id,
        playerId,
        targetNumber: target,
        answer,
        responseMs,
        answeredAt,
        createdAt,
      })),
    )
    .onConflictDoNothing({
      target: [checkoutAnswers.playerId, checkoutAnswers.answeredAt],
    });
}
