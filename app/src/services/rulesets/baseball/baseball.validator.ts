import { BaseballConfig, BaseballV2Config } from "@lib/types";
import { BASEBALL_INNINGS } from "@modules/game/baseball.engine.module";
import type { RulesetValidator } from "@services/interfaces";
import type { RoundTotalRule } from "@services/types";
import { createThreeDartValidator } from "../three-dart.validator";
import {
  scoreOnNumber,
  withRoundTotals,
} from "../visual-board-round-total.validator";

/**
 * A closed inning's `totalScore` is its runs, or 0 for a void visit. A run is
 * one multiplier step on the inning's own number, so the runs are that
 * number's board score divided by the inning. A timed session's innings start
 * over after the ninth.
 */
const rejectWrongRuns: RoundTotalRule = (turn, round) => {
  const inning = ((round - 1) % BASEBALL_INNINGS) + 1;
  const runs = scoreOnNumber(turn, inning) / inning;
  return turn.totalScore === runs || turn.totalScore === 0
    ? null
    : `is neither the runs scored in inning ${inning} (${runs}) nor 0 for a void visit`;
};

function baseballValidatorFor(
  configSchema: Parameters<typeof createThreeDartValidator>[0]["configSchema"],
): RulesetValidator {
  return withRoundTotals(
    createThreeDartValidator({
      label: "Baseball Darts",
      configSchema,
      dartlessIssue: (clientKey) =>
        `turn ${clientKey} must carry dart rows — every Baseball Darts inning is exactly 3 darts, hit or miss, never a dartless total`,
    }),
    rejectWrongRuns,
  );
}

/** Baseball Darts: the shared three-dart rules and the inning's runs. */
export const baseballValidator: RulesetValidator =
  baseballValidatorFor(BaseballConfig);

export const baseballV2Validator: RulesetValidator =
  baseballValidatorFor(BaseballV2Config);
