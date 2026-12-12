import type { ZodType } from "zod";
import type { RulesetValidator } from "@services/interfaces";
import {
  QUICK_SCORE_OR_VISUAL_BOARD_MODES,
  exceedsRoundsLimit,
  isQuickScoreCapture,
  isQuickScoreOrVisualBoardCapture,
  validateQuickScoreTurns,
} from "./quick-score.validator";
import { validateModeGatedConfig } from "./mode-gated-config";
import {
  isVisualBoardCapture,
  validateVisualBoardTurns,
} from "./visual-board.validator";
import type {
  BatchValidationResult,
  ModedBatchValidationInput,
  ScoredBatchOptions,
} from "@services/types";

/**
 * Rejects a batch that pushes any seat past a ROUNDS session's
 * `duration_value`, naming the cap in `limitNoun`; otherwise accepts.
 */
function roundsLimitRejection(
  { config, batch, existingTurnCounts }: ModedBatchValidationInput,
  limitNoun: ScoredBatchOptions["limitNoun"],
): BatchValidationResult {
  if (exceedsRoundsLimit(config, batch, existingTurnCounts)) {
    return {
      valid: false,
      code: "VALIDATION_FAILED",
      issues: [`session is limited to ${config.duration_value} ${limitNoun}`],
    };
  }
  return { valid: true };
}

/**
 * `validateBatch` for a ruleset whose turns are visit totals under
 * RECREATIONAL + QUICK_SCORE or coordinate darts (or dartless keypad visits)
 * under ANALYTICS + VISUAL_BOARD, each bounded by `maxTurnScore`. Any other
 * mode pair is refused. The ROUNDS cap applies on both capture paths.
 */
export function validateScoredBatch(
  input: ModedBatchValidationInput,
  { maxTurnScore, limitNoun }: ScoredBatchOptions,
): BatchValidationResult {
  const { batch, captureModeKey, inputModeKey } = input;

  if (isVisualBoardCapture(captureModeKey, inputModeKey)) {
    const turns = validateVisualBoardTurns(batch, maxTurnScore);
    if (!turns.valid) return turns;
    return roundsLimitRejection(input, limitNoun);
  }

  if (!isQuickScoreCapture(captureModeKey, inputModeKey)) {
    return {
      valid: false,
      code: "VALIDATION_FAILED",
      issues: [`unsupported mode pair ${captureModeKey} + ${inputModeKey}`],
    };
  }

  const turns = validateQuickScoreTurns(batch, maxTurnScore);
  if (!turns.valid) return turns;

  return roundsLimitRejection(input, limitNoun);
}

/**
 * A complete validator for a fixed-cap visit-total ruleset: config parsed
 * against `schema` under RECREATIONAL + QUICK_SCORE or ANALYTICS +
 * VISUAL_BOARD only, and every batch checked by `validateScoredBatch` with a
 * per-visit cap of `maxVisitScore`. `rulesetName` heads the mode rejection.
 */
export function visitTotalValidator(
  schema: ZodType<Record<string, unknown>>,
  rulesetName: string,
  maxVisitScore: number,
): RulesetValidator {
  return {
    validateConfig: ({ config, captureModeKey, inputModeKey }) =>
      validateModeGatedConfig(
        schema,
        config,
        isQuickScoreOrVisualBoardCapture(captureModeKey, inputModeKey),
        `${rulesetName} only supports ${QUICK_SCORE_OR_VISUAL_BOARD_MODES}`,
      ),
    validateBatch: (input: ModedBatchValidationInput) =>
      validateScoredBatch(input, {
        maxTurnScore: maxVisitScore,
        limitNoun: "visits",
      }),
  };
}
