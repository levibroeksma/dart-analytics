import { z } from "zod";

/** The most answers one request may carry. */
export const MAX_CHECKOUT_ANSWERS = 200;

/** One answer from Checkout Trivia. The bounds are `checkout_answers`' CHECK constraints. */
const CheckoutAnswer = z.object({
  target: z.number().int().min(41).max(170),
  answer: z.string().min(1).max(20),
  responseMs: z.number().int().min(0).max(600_000),
  answeredAt: z.iso.datetime({ offset: true }),
});

export const SaveCheckoutAnswersRequest = z.object({
  answers: z.array(CheckoutAnswer).min(1).max(MAX_CHECKOUT_ANSWERS),
});
export type SaveCheckoutAnswersRequestInput = z.infer<
  typeof SaveCheckoutAnswersRequest
>;

/** Where every checkout the caller was asked stands; one never asked is absent. Days are `YYYY-MM-DD` in the caller's time zone. */
export const CheckoutReviewResponse = z.object({
  items: z.array(
    z.object({
      target: z.number().int(),
      gap: z.number().int(),
      due: z.string(),
      missed: z.boolean(),
      first: z.string(),
    }),
  ),
});
export type CheckoutReviewResponseData = z.infer<typeof CheckoutReviewResponse>;
