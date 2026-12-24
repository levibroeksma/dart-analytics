import { DoublesTrainingConfig, DoublesTrainingV2Config } from "@lib/types";
import type { RulesetValidator } from "@services/interfaces";
import { createThreeDartValidator } from "../three-dart.validator";

const SHARED = {
  label: "Doubles Training",
  dartlessIssue: (clientKey: string) =>
    `turn ${clientKey} must carry dart rows — every Doubles Training visit carries at least one dart, never a dartless total`,
};

/**
 * Doubles Training supports two mode pairs, and asserts nothing beyond the
 * shared three-dart rules.
 */
export const doublesTrainingValidator: RulesetValidator =
  createThreeDartValidator({ ...SHARED, configSchema: DoublesTrainingConfig });

/** Doubles Training V2: Hard and Challenge. */
export const doublesTrainingV2Validator: RulesetValidator =
  createThreeDartValidator({
    ...SHARED,
    configSchema: DoublesTrainingV2Config,
  });
