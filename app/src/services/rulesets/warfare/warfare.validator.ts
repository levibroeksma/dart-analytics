import { WarfareConfig, WarfareV2Config } from "@lib/types";
import { threeDartVersions } from "../three-dart.validator";

const versionValidator = threeDartVersions({
  label: "Warfare",
  dartlessIssue: (clientKey) =>
    `turn ${clientKey} must carry dart rows — every Warfare visit is up to 3 darts, never a dartless total`,
  maxDartsPerTurn: 3,
});

/**
 * Warfare: the shared three-dart rules, capped at three darts a turn
 * (an army's last soldier ends the visit early). A dart's `score` is its
 * board score; soldiers and the winner are derived on read.
 */
export const warfareValidator = versionValidator(WarfareConfig);

/** Warfare V2: V1's batch rules with the lives and hit settings. */
export const warfareV2Validator = versionValidator(WarfareV2Config);
