import { checkoutReadouts } from "./checkout-readouts";
import { closingReadouts } from "./closing-readouts";
import { doublesReadouts } from "./doubles-readouts";
import { scoringReadouts } from "./scoring-readouts";
import { switchingReadouts } from "./switching-readouts";
import { visitPathReadouts } from "./visit-path-readouts";

/** Every exercise panel's readouts, by name. */
export const exerciseReadouts = {
  ...switchingReadouts,
  ...scoringReadouts,
  ...closingReadouts,
  ...doublesReadouts,
  ...checkoutReadouts,
  ...visitPathReadouts,
};
