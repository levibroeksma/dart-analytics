import { forActiveSeat, seatStateFor } from "@lib/game/play-screen.data";
import { dartsLeftForSeat } from "@lib/game/play-visit-stats";
import { checkoutDartOptions } from "@modules/game/checkout-darts.module";
import { closedFinishMinimum } from "@modules/game/five-oh-one.engine.module";
import { x01Route } from "@modules/game/x01-rules.module";
import { rulesFor, visitDarts } from "./config";
import type { CheckoutDartOptions } from "@modules/types";
import type { FiveOhOnePlayContext } from "@lib/types";

/** What a 501 seat may finish on; each reads its instance through `this`. */
export const fiveOhOneCheckoutReadouts = {
  /**
   * The finish route for the seat's remaining score, blank when no route
   * fits the darts its open visit has left (#498). A seat with no open
   * visit reads the full visit budget, so an idle seat still shows the
   * conventional route. A closed seat has no route: `openingHint` tells it
   * what opens the leg.
   */
  checkoutHintFor(this: FiveOhOnePlayContext, seatRef: string): string {
    if (this.$store.checkoutHints?.enabled === false) return "";
    const dartsLeft = dartsLeftForSeat(
      this.turnsInCurrentLeg(),
      seatRef,
      visitDarts(this),
    );
    if (seatStateFor(this.state(), seatRef)?.isClosed) return "";
    const path = x01Route(
      this.remainingScoreFor(seatRef),
      dartsLeft,
      rulesFor(this).outRule,
    );
    return path ? path.join(" ") : "";
  },

  checkoutHint(this: FiveOhOnePlayContext): string {
    return forActiveSeat(this, (ref) => this.checkoutHintFor(ref), "");
  },

  /**
   * Which dart counts the checkout confirm may offer. The remaining score
   * the visit finished is exactly `pendingCheckoutScore` — `submitVisit`
   * only defers a visit that takes the leg to zero — so the options are read
   * off the deferred score rather than off `remainingScore()`, which the
   * dialog is open precisely to avoid moving yet.
   */
  checkoutDartOptions(this: FiveOhOnePlayContext): CheckoutDartOptions {
    const config = this.$store.game.configSnapshot;
    const score = this.pendingCheckoutScore ?? 0;
    return checkoutDartOptions(
      score,
      visitDarts(this),
      config ? closedFinishMinimum(score, config) : undefined,
    );
  },
};
