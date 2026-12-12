import { WarfareConfig } from "@lib/types";
import type { RulesetValidator } from "@services/interfaces";
import { createThreeDartValidator } from "../three-dart.validator";

/**
 * Warfare: the shared three-dart rules, capped at three darts a turn
 * (an army's last soldier ends the visit early). A dart's `score` is its
 * board score; soldiers and the winner are derived on read.
 */
export const warfareValidator: RulesetValidator = createThreeDartValidator({
  label: "Warfare",
  configSchema: WarfareConfig,
  dartlessIssue: (clientKey) =>
    `turn ${clientKey} must carry dart rows — every Warfare visit is up to 3 darts, never a dartless total`,
  maxDartsPerTurn: 3,
});
