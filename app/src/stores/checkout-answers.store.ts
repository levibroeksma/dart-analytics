import type { PersistFactory } from "@alpinejs/persist";
import {
  fetchCheckoutReview,
  saveCheckoutAnswers,
} from "@client/api/checkout-answers";
import { SessionApiError } from "@client/api/session-api-error";
import { foldAnswers } from "@lib/training/trivia/checkout-progress";
import type { CheckoutAnswerFact, CheckoutProgressMap } from "@lib/types";

/** The server's cap per request (`MAX_CHECKOUT_ANSWERS`). */
const BATCH = 200;

/** Whether the server refused the answers themselves, so sending them again cannot work. */
function refused(cause: unknown): boolean {
  return cause instanceof SessionApiError && cause.code === "VALIDATION_FAILED";
}

/** Where every checkout stands by the answers on the server. */
async function savedProgress(): Promise<CheckoutProgressMap> {
  const { items } = await fetchCheckoutReview(
    Intl.DateTimeFormat().resolvedOptions().timeZone,
  );
  return Object.fromEntries(
    items.map(({ target, ...progress }) => [target, progress]),
  );
}

/**
 * The player's Checkout Trivia answers: the ones not yet on the server, kept on
 * this device until a `flush()` gets through, and where each checkout stands.
 * Nothing loads until the page calls `load()`.
 *
 * @param persist - Must return a fresh Alpine `$persist` instance per call
 *   (D120).
 */
export function checkoutAnswersStore(persist: PersistFactory) {
  return {
    unsent: persist()<CheckoutAnswerFact[]>([]).as("checkoutAnswers.unsent"),
    /** `null` until loaded. */
    progress: null as CheckoutProgressMap | null,
    failed: false,

    /** Sends what waits, then reads where every checkout stands. Answers that could not be sent still count. */
    async load(): Promise<void> {
      this.failed = false;
      await this.flush();
      try {
        this.progress = foldAnswers(
          this.unsent,
          undefined,
          await savedProgress(),
        );
      } catch {
        this.failed = true;
      }
    },

    /** Keeps one answer for the next `flush()` and moves its checkout on at once. */
    add(answer: CheckoutAnswerFact): void {
      this.unsent = [...this.unsent, answer];
      if (this.progress)
        this.progress = foldAnswers([answer], undefined, this.progress);
    },

    /** Sends the waiting answers in batches. A failure leaves them for the next flush. */
    async flush(): Promise<void> {
      while (this.unsent.length) {
        const answers = this.unsent.slice(0, BATCH);
        try {
          await saveCheckoutAnswers({ answers });
        } catch (cause) {
          if (!refused(cause)) return;
        }
        const sent = new Set(answers.map(({ answeredAt }) => answeredAt));
        this.unsent = this.unsent.filter(
          ({ answeredAt }) => !sent.has(answeredAt),
        );
      }
    },
  };
}
