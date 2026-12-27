import { OversConfig, OversV2Config } from "@lib/types";
import type { RulesetValidator } from "@services/interfaces";
import { visitTotalValidator } from "../scored-batch.validator";

/**
 * Overs supports two mode pairs, as Score Training: RECREATIONAL +
 * QUICK_SCORE visit totals, or ANALYTICS + VISUAL_BOARD coordinate darts
 * (and dartless keypad visits), each visit at most 180. Targets, lives and
 * the winner are derived on read.
 */
export const oversValidator: RulesetValidator = visitTotalValidator(
  OversConfig,
  "Overs V1",
  180,
);

/** Overs V2: V1's batch rules with the lives and direction settings. */
export const oversV2Validator: RulesetValidator = visitTotalValidator(
  OversV2Config,
  "Overs V2",
  180,
);
