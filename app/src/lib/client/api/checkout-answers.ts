import { apiRequest } from "./client";
import { unwrapOrThrow } from "./unwrap";
import type {
  CheckoutReviewResponseData,
  SaveCheckoutAnswersRequestInput,
} from "./types";

/** Saves a batch of answers; sending one twice is harmless. */
export async function saveCheckoutAnswers(
  body: SaveCheckoutAnswersRequestInput,
): Promise<void> {
  unwrapOrThrow(
    await apiRequest<null>("/api/checkout-answers", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  );
}

/** Where each checkout the player was asked stands, in days of `tz`. */
export async function fetchCheckoutReview(
  tz: string,
): Promise<CheckoutReviewResponseData> {
  return unwrapOrThrow(
    await apiRequest<CheckoutReviewResponseData>(
      `/api/checkout-answers/review?tz=${encodeURIComponent(tz)}`,
    ),
  );
}
