import { MarksTimedConfig, TacticsConfig } from "@lib/types";
import type { RulesetValidator } from "@services/interfaces";
import { createMarksCloseValidator } from "../marks-close.validator";

/** Tactics: the marks-close rules (see `createMarksCloseValidator`). */
export const tacticsValidator: RulesetValidator = createMarksCloseValidator(
  "Tactics",
  TacticsConfig,
);

/** Tactics against the clock: the same batch rules under the timed config. */
export const tacticsV3Validator: RulesetValidator = createMarksCloseValidator(
  "Tactics",
  MarksTimedConfig,
);
