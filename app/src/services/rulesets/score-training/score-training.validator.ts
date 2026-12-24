import { ScoreTrainingConfig, ScoreTrainingV2Config } from "@lib/types";
import type { ScoreTrainingVariant } from "@lib/types";
import { isBoardOnlyVariant } from "@lib/game/rulesets/score-training-variants";
import type { RulesetValidator } from "@services/interfaces";
import {
  QUICK_SCORE_OR_VISUAL_BOARD_MODES,
  isQuickScoreOrVisualBoardCapture,
} from "../quick-score.validator";
import { validateScoredBatch } from "../scored-batch.validator";
import { validateModeGatedConfig } from "../mode-gated-config";
import { rejectFirstTurn, unbandedSingleIssue } from "../three-dart.validator";
import {
  VISUAL_BOARD_MODES,
  isVisualBoardCapture,
} from "../visual-board.validator";
import type {
  BatchValidationResult,
  ConfigValidationResult,
  ModedBatchValidationInput,
} from "@services/types";

const DEFAULT_MAX_VISIT_SCORE = 180;

/**
 * Score Training supports two mode pairs. Under RECREATIONAL + QUICK_SCORE
 * every turn is a visit total with no dart rows, capped at the ruleset's own
 * `max_visit_score`. Under ANALYTICS + VISUAL_BOARD every dart carries a
 * landing coordinate, re-derived and cross-checked by
 * `validateVisualBoardTurns`, and a dartless turn is a keypad visit bounded by
 * the same `max_visit_score`. The ROUNDS cap applies to both.
 */
function createScoreTrainingValidator(
  schema: typeof ScoreTrainingConfig | typeof ScoreTrainingV2Config,
  label: string,
): RulesetValidator {
  return {
    validateConfig({
      config,
      captureModeKey,
      inputModeKey,
    }): ConfigValidationResult {
      return validateModeGatedConfig(
        schema,
        config,
        isQuickScoreOrVisualBoardCapture(captureModeKey, inputModeKey),
        `${label} only supports ${QUICK_SCORE_OR_VISUAL_BOARD_MODES}`,
      );
    },

    validateBatch(input: ModedBatchValidationInput): BatchValidationResult {
      return validateScoredBatch(input, {
        maxTurnScore:
          (input.config.max_visit_score as number | undefined) ??
          DEFAULT_MAX_VISIT_SCORE,
        limitNoun: "visits",
      });
    },
  };
}

export const scoreTrainingValidator = createScoreTrainingValidator(
  ScoreTrainingConfig,
  "Score Training V1",
);

const V2_LABEL = "Score Training V2";

const scoreTrainingV2Base = createScoreTrainingValidator(
  ScoreTrainingV2Config,
  V2_LABEL,
);

const variantOf = (config: unknown): ScoreTrainingVariant =>
  (config as { variant: ScoreTrainingVariant }).variant;

/**
 * V1's rules plus the variants: one that scores single darts is board capture
 * only and takes no dartless visit, and Big Bull needs every single banded.
 * Stored totals stay board scores in every variant.
 */
export const scoreTrainingV2Validator: RulesetValidator = {
  validateConfig(input): ConfigValidationResult {
    const result = scoreTrainingV2Base.validateConfig(input);
    if (!result.valid) return result;
    const variant = variantOf(input.config);
    return isBoardOnlyVariant(variant) &&
      !isVisualBoardCapture(input.captureModeKey, input.inputModeKey)
      ? {
          valid: false,
          issues: [
            `${V2_LABEL} ${variant} only supports ${VISUAL_BOARD_MODES}`,
          ],
        }
      : result;
  },

  validateBatch(input: ModedBatchValidationInput): BatchValidationResult {
    const variant = variantOf(input.config);
    const dartless = isBoardOnlyVariant(variant)
      ? rejectFirstTurn(input.batch, (turn) =>
          turn.darts.length === 0
            ? `turn ${turn.clientKey} must carry dart rows — ${variant} scores each dart`
            : null,
        )
      : null;
    const unbanded =
      variant === "BIG_BULL"
        ? rejectFirstTurn(input.batch, unbandedSingleIssue("Big Bull"))
        : null;
    return dartless ?? unbanded ?? scoreTrainingV2Base.validateBatch(input);
  },
};
