import type { RulesetValidator } from "@services/interfaces";
import {
  isVisualBoardCapture,
  validateVisualBoardTurns,
  VISUAL_BOARD_MODES,
} from "./visual-board.validator";
import type { EventsBatchRequestInput } from "@routes/types";
import { validateModeGatedConfig } from "./mode-gated-config";
import type {
  BatchValidationInput,
  BatchValidationResult,
  ConfigValidationResult,
  ThreeDartValidatorOptions,
} from "@services/types";

const ALLOWED_CAPTURE_MODE = "RECREATIONAL";
const ALLOWED_INPUT_MODE = "DETAILED_DARTS";

/**
 * The per-dart keypad mode pair, as it reads in a rejection message.
 * Exported because Around the Clock's dartless message interpolates it.
 */
export const DETAILED_DARTS_MODES = `${ALLOWED_CAPTURE_MODE} + ${ALLOWED_INPUT_MODE}`;

/** Same ceiling every coordinate-capturing three-dart ruleset uses for a dartless keypad visit (3 darts, treble 20 max) — none of them has a `max_visit_score` config field to read one from. */
const DEFAULT_MAX_TURN_SCORE = 180;

/** Whether a session's mode pair is the per-dart keypad capture. */
function isDetailedDartsCapture(
  captureModeKey: string,
  inputModeKey: string,
): boolean {
  return (
    captureModeKey === ALLOWED_CAPTURE_MODE &&
    inputModeKey === ALLOWED_INPUT_MODE
  );
}

/**
 * Whether a session's mode pair is one a three-dart ruleset implements:
 * RECREATIONAL + DETAILED_DARTS for a per-dart keypad capture, or
 * ANALYTICS + VISUAL_BOARD for a coordinate capture.
 */
function isDetailedDartsOrVisualBoardCapture(
  captureModeKey: string,
  inputModeKey: string,
): boolean {
  return (
    isDetailedDartsCapture(captureModeKey, inputModeKey) ||
    isVisualBoardCapture(captureModeKey, inputModeKey)
  );
}

type BatchTurn = EventsBatchRequestInput["stages"][number]["turns"][number];

/**
 * The first turn `issueOf` finds fault with, as a rejection, or `null` when
 * every turn in the batch passes.
 */
function rejectFirstTurn(
  batch: EventsBatchRequestInput,
  issueOf: (turn: BatchTurn) => string | null,
): BatchValidationResult | null {
  for (const stage of batch.stages) {
    for (const turn of stage.turns) {
      const issue = issueOf(turn);
      if (issue !== null) {
        return { valid: false, code: "VALIDATION_FAILED", issues: [issue] };
      }
    }
  }
  return null;
}

/**
 * Every visit, under either capture mode, carries at least one dart row —
 * never a dartless total. The message is the caller's, because why a visit
 * may hold fewer than three darts is a fact about the game.
 */
const dartlessTurnIssue =
  (dartlessIssue: (clientKey: string) => string) => (turn: BatchTurn) =>
    turn.darts.length === 0 ? dartlessIssue(turn.clientKey) : null;

/** A turn holding more than `max` darts, named against the ruleset's visit size. */
const overfullTurnIssue = (label: string, max: number) => (turn: BatchTurn) =>
  turn.darts.length > max
    ? `turn ${turn.clientKey} holds ${turn.darts.length} darts — a ${label} visit is at most ${max}`
    : null;

/** Under RECREATIONAL + DETAILED_DARTS every dart's board score must be non-negative. */
function negativeScoreIssue(turn: BatchTurn): string | null {
  const dart = turn.darts.find((candidate) => candidate.score < 0);
  return dart
    ? `turn ${turn.clientKey} dart ${dart.sequence} score must be non-negative`
    : null;
}

/**
 * The validator five three-dart rulesets share. Each supports two mode pairs.
 * Under RECREATIONAL + DETAILED_DARTS the engine emits one dart row per
 * throw, so every turn in a batch must carry at least one and no dart's board
 * score may be negative. Under ANALYTICS + VISUAL_BOARD every dart carries a
 * landing coordinate, re-derived and cross-checked by
 * `validateVisualBoardTurns`.
 *
 * A ruleset needing more than these assertions composes rather than forks:
 * call this, then wrap the returned `validate*` method.
 */
export function createThreeDartValidator(
  options: ThreeDartValidatorOptions,
): RulesetValidator {
  const { label, configSchema, dartlessIssue, maxDartsPerTurn } = options;

  return {
    validateConfig({
      config,
      captureModeKey,
      inputModeKey,
    }): ConfigValidationResult {
      return validateModeGatedConfig(
        configSchema,
        config,
        isDetailedDartsOrVisualBoardCapture(captureModeKey, inputModeKey),
        `${label} V1 only supports ${DETAILED_DARTS_MODES} or ${VISUAL_BOARD_MODES}`,
      );
    },

    validateBatch({
      batch,
      captureModeKey,
      inputModeKey,
    }: BatchValidationInput): BatchValidationResult {
      const shapeRejection =
        rejectFirstTurn(batch, dartlessTurnIssue(dartlessIssue)) ??
        (maxDartsPerTurn === undefined
          ? null
          : rejectFirstTurn(batch, overfullTurnIssue(label, maxDartsPerTurn)));
      if (shapeRejection) return shapeRejection;

      if (isVisualBoardCapture(captureModeKey ?? "", inputModeKey ?? "")) {
        return validateVisualBoardTurns(batch, DEFAULT_MAX_TURN_SCORE);
      }

      const negativeScoreRejection = rejectFirstTurn(batch, negativeScoreIssue);
      if (negativeScoreRejection) return negativeScoreRejection;

      return { valid: true };
    },
  };
}
