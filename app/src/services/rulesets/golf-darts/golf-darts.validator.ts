import { GolfDartsConfig, GolfDartsV2Config } from "@lib/types";
import type { RulesetValidator } from "@services/interfaces";
import { threeDartVersions } from "../three-dart.validator";
import {
  isVisualBoardCapture,
  VISUAL_BOARD_MODES,
} from "../visual-board.validator";

const versionValidator = threeDartVersions({
  label: "Golf Darts",
  dartlessIssue: (clientKey) =>
    `turn ${clientKey} must carry dart rows — every Golf Darts visit is 1 to 3 darts, never a dartless total`,
  maxDartsPerTurn: 3,
});

/**
 * Golf Darts: the shared three-dart rules, one to three darts a turn (a
 * seat may stop after any dart). A dart's `score` is its board score;
 * strokes and the winner are derived on read.
 */
export const golfDartsValidator = versionValidator(GolfDartsConfig);

const settingsValidator = versionValidator(GolfDartsV2Config);

/**
 * Golf Darts V2: V1's batch rules with the holes and inner-single settings.
 * Only a board position tells the inner single apart, so four strokes for it
 * are refused outside ANALYTICS + VISUAL_BOARD.
 */
export const golfDartsV2Validator: RulesetValidator = {
  ...settingsValidator,
  validateConfig(input) {
    const result = settingsValidator.validateConfig(input);
    const banded = result.valid && result.config.inner_single !== 3;
    return banded &&
      !isVisualBoardCapture(input.captureModeKey, input.inputModeKey)
      ? {
          valid: false,
          issues: [
            `Golf Darts with a four-stroke inner single requires ${VISUAL_BOARD_MODES} capture`,
          ],
        }
      : result;
  },
};
