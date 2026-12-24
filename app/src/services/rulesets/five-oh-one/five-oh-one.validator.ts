import type { z } from "zod";
import {
  FiveOhOneConfig,
  FiveOhOneV2Config,
  FiveOhOneV3Config,
} from "@lib/types";
import { countedFromOpening } from "@modules/game/x01-rules.module";
import type { X01InRule } from "@modules/types";
import type { RulesetValidator } from "@services/interfaces";
import {
  QUICK_SCORE_OR_VISUAL_BOARD_MODES,
  isQuickScoreCapture,
  isQuickScoreOrVisualBoardCapture,
  validateQuickScoreTurns,
} from "../quick-score.validator";
import {
  isVisualBoardCapture,
  validateVisualBoardTurns,
} from "../visual-board.validator";
import { validateModeGatedConfig } from "../mode-gated-config";
import type {
  CountedTotalOf,
  BatchValidationResult,
  ConfigValidationResult,
  ModedBatchValidationInput,
} from "@services/types";

const DEFAULT_MAX_VISIT_SCORE = 180;

/**
 * How a visit that opens the leg counts under double or master in: from its
 * opening dart on. Undefined under straight in, where every dart counts.
 */
function countsFromOpening(checkIn: unknown): CountedTotalOf | undefined {
  if (checkIn !== "DOUBLE_IN" && checkIn !== "MASTER_IN") return undefined;
  const inRule: X01InRule = checkIn;
  return (darts) => countedFromOpening(darts, inRule);
}

function validateBatch({
  config,
  batch,
  captureModeKey,
  inputModeKey,
}: ModedBatchValidationInput): BatchValidationResult {
  if (isVisualBoardCapture(captureModeKey, inputModeKey)) {
    return validateVisualBoardTurns(
      batch,
      (config.max_visit_score as number | undefined) ?? DEFAULT_MAX_VISIT_SCORE,
      countsFromOpening(config.check_in),
    );
  }

  if (!isQuickScoreCapture(captureModeKey, inputModeKey)) {
    return {
      valid: false,
      code: "VALIDATION_FAILED",
      issues: [`unsupported mode pair ${captureModeKey} + ${inputModeKey}`],
    };
  }

  const maxVisitScore =
    (config.max_visit_score as number | undefined) ?? DEFAULT_MAX_VISIT_SCORE;
  return validateQuickScoreTurns(batch, maxVisitScore);
}

/**
 * 501 supports two mode pairs. Under RECREATIONAL + QUICK_SCORE every turn is
 * a visit total with no dart rows, capped at the ruleset's own
 * `max_visit_score`. Under ANALYTICS + VISUAL_BOARD every dart carries a
 * landing coordinate, re-derived and cross-checked by
 * `validateVisualBoardTurns`.
 */
function createFiveOhOneValidator(
  label: string,
  schema: z.ZodType<Record<string, unknown>>,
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
    validateBatch,
  };
}

export const fiveOhOneValidator = createFiveOhOneValidator(
  "501 V1",
  FiveOhOneConfig,
);
export const fiveOhOneV2Validator = createFiveOhOneValidator(
  "501 V2",
  FiveOhOneV2Config,
);
export const fiveOhOneV3Validator = createFiveOhOneValidator(
  "501 V3",
  FiveOhOneV3Config,
);
