import { GotchaConfig, GotchaV2Config } from "@lib/types";
import type { RulesetValidator } from "@services/interfaces";
import { visitTotalValidator } from "../scored-batch.validator";

/**
 * Gotcha supports two mode pairs, as Score Training: RECREATIONAL +
 * QUICK_SCORE visit totals, or ANALYTICS + VISUAL_BOARD coordinate darts
 * (and dartless keypad visits), each visit at most 180. Totals, busts and
 * kills are derived on read.
 */
export const gotchaValidator: RulesetValidator = visitTotalValidator(
  GotchaConfig,
  "Gotcha V1",
  180,
);

/** Gotcha V2: V1's batch rules with the target, finish and kill settings. */
export const gotchaV2Validator: RulesetValidator = visitTotalValidator(
  GotchaV2Config,
  "Gotcha V2",
  180,
);
