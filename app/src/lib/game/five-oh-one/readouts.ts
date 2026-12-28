import { fiveOhOneCheckoutReadouts } from "./checkout-readouts";
import { fiveOhOneHeader } from "./header";
import { fiveOhOneMatchReadouts } from "./match-readouts";
import { fiveOhOneOpeningReadouts } from "./opening-readouts";
import { fiveOhOneVisitReadouts } from "./visit-readouts";

/** Everything a 501 page reads, before any input. */
export const fiveOhOneReadouts = {
  ...fiveOhOneMatchReadouts,
  ...fiveOhOneHeader,
  ...fiveOhOneCheckoutReadouts,
  ...fiveOhOneOpeningReadouts,
  ...fiveOhOneVisitReadouts,
};
