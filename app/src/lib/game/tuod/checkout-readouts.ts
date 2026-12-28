import { attemptCheckoutHints } from "@lib/game/attempt-checkout-hint";
import { checkoutDartOptions } from "@modules/game/checkout-darts.module";
import type { TuodPlayContext } from "@lib/types";
import type { CheckoutDartOptions } from "@modules/types";

/** The finish route and the checkout confirm's dart options. */
export const tuodCheckoutReadouts = {
  ...attemptCheckoutHints,

  /**
   * Which dart counts the checkout confirm may offer. The score being
   * finished is the target the attempt was thrown at, held in
   * `pendingCheckoutScore` while the dialog is open — the ladder has not
   * moved yet, so reading it back off the engine would give the same
   * number, but only until the attempt is recorded.
   */
  checkoutDartOptions(this: TuodPlayContext): CheckoutDartOptions {
    const maxDartsPerTurn =
      this.$store.game.configSnapshot?.maxDartsPerTurn ?? 3;
    return checkoutDartOptions(this.pendingCheckoutScore ?? 0, maxDartsPerTurn);
  },
};
