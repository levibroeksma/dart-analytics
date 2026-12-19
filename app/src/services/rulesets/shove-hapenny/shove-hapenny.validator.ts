import { ShoveHapennyConfig } from "@lib/types";
import type { RulesetValidator } from "@services/interfaces";
import { createThreeDartValidator } from "../three-dart.validator";

/**
 * Shove Ha'penny: the shared three-dart rules and an empty config (V1 locks
 * beds 1–9, three marks a bed and gifting). A mark is read off each dart's
 * number and ring, so a visit is always dart rows; its `totalScore` stays the
 * darts' board-score sum. Marks, gifts and the winner are derived on read.
 */
export const shoveHapennyValidator: RulesetValidator = createThreeDartValidator(
  {
    label: "Shove Ha'penny",
    configSchema: ShoveHapennyConfig,
    dartlessIssue: (clientKey) =>
      `turn ${clientKey} must carry dart rows — every Shove Ha'penny visit is up to 3 darts, never a dartless total`,
    maxDartsPerTurn: 3,
  },
);
