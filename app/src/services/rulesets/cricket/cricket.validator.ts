import { CricketConfig, MarksTimedConfig } from "@lib/types";
import type { RulesetValidator } from "@services/interfaces";
import { createMarksCloseValidator } from "../marks-close.validator";

/** Cricket: the marks-close rules (see `createMarksCloseValidator`). */
export const cricketValidator: RulesetValidator = createMarksCloseValidator(
  "Cricket",
  CricketConfig,
);

/** Cricket against the clock: the same batch rules under the timed config. */
export const cricketV3Validator: RulesetValidator = createMarksCloseValidator(
  "Cricket",
  MarksTimedConfig,
);
