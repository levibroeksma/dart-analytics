import { HighAndLowConfig, HighAndLowV2Config } from "@lib/types";
import type { RulesetValidator } from "@services/interfaces";
import { visitTotalValidator } from "../scored-batch.validator";

/**
 * High and Low supports two mode pairs, as Score Training: RECREATIONAL +
 * QUICK_SCORE visit totals, or ANALYTICS + VISUAL_BOARD coordinate darts
 * (and dartless keypad visits), each visit at most 180. The target, lives and
 * the winner are derived on read.
 */
export const highAndLowValidator: RulesetValidator = visitTotalValidator(
  HighAndLowConfig,
  "High and Low V1",
  180,
);

/** High and Low V2: V1's batch rules with the lives and equal-score settings. */
export const highAndLowV2Validator: RulesetValidator = visitTotalValidator(
  HighAndLowV2Config,
  "High and Low V2",
  180,
);
