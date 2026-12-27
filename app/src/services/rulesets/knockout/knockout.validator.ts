import { KnockoutConfig, KnockoutV2Config } from "@lib/types";
import type { RulesetValidator } from "@services/interfaces";
import { visitTotalValidator } from "../scored-batch.validator";

/**
 * Knockout supports two mode pairs, as Score Training: RECREATIONAL +
 * QUICK_SCORE visit totals, or ANALYTICS + VISUAL_BOARD coordinate darts
 * (and dartless keypad visits), each visit at most 180. The target, strikes and
 * the winner are derived on read.
 */
export const knockoutValidator: RulesetValidator = visitTotalValidator(
  KnockoutConfig,
  "Knockout V1",
  180,
);

/** Knockout V2: V1's batch rules with the strikes, equal-score and target settings. */
export const knockoutV2Validator: RulesetValidator = visitTotalValidator(
  KnockoutV2Config,
  "Knockout V2",
  180,
);
