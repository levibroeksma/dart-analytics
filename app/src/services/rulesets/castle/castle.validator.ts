import { CastleConfig, CastleV2Config } from "@lib/types";
import type { ThreeDartValidatorOptions } from "@services/types";
import { createSeatNumbersValidator } from "../seat-numbers.validator";

/**
 * Castle: the shared three-dart rules capped at three darts a turn (the
 * winning dart ends the visit early), plus one distinct number per seat. A
 * dart's `score` is its board score; bricks are derived on read.
 */
const versionValidator = (
  configSchema: ThreeDartValidatorOptions["configSchema"],
) =>
  createSeatNumbersValidator({
    label: "Castle",
    configSchema,
    dartlessIssue: (clientKey) =>
      `turn ${clientKey} must carry dart rows — every Castle visit is up to 3 darts, never a dartless total`,
    maxDartsPerTurn: 3,
  });

export const castleValidator = versionValidator(CastleConfig);

/** Castle V2: V1's batch rules with the bricks and bull-finish settings. */
export const castleV2Validator = versionValidator(CastleV2Config);
