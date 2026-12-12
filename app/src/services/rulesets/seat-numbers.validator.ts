import type { RulesetValidator } from "@services/interfaces";
import type { ThreeDartValidatorOptions } from "@services/types";
import { createThreeDartValidator } from "./three-dart.validator";

/** V1 seat-number games are 1v1: the setup screens seat one guest. */
const SEATS = 2;

/** The seat-number rule V1's fixed two seats add, or null when it holds. */
function seatNumbersIssue(
  label: string,
  numbers: readonly number[],
): string | null {
  if (numbers.length !== SEATS)
    return `${label} needs one number per seat (${SEATS})`;
  return new Set(numbers).size === numbers.length
    ? null
    : "Seat numbers must differ";
}

/**
 * A game where each seat owns a board number (Killer, Castle): the shared
 * three-dart rules, plus one distinct `seat_numbers` entry per seat. A
 * visit's `totalScore` stays its darts' board-score sum.
 */
export function createSeatNumbersValidator(
  options: ThreeDartValidatorOptions,
): RulesetValidator {
  const threeDartValidator = createThreeDartValidator(options);
  return {
    ...threeDartValidator,
    validateConfig(input) {
      const result = threeDartValidator.validateConfig(input);
      if (!result.valid) return result;
      const issue = seatNumbersIssue(
        options.label,
        result.config.seat_numbers as readonly number[],
      );
      return issue === null ? result : { valid: false, issues: [issue] };
    },
  };
}
