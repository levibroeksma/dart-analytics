import { BlackjackDartsConfig } from "@lib/types";
import type { RulesetValidator } from "@services/interfaces";
import { createThreeDartValidator } from "../three-dart.validator";

/**
 * Blackjack Darts: the shared three-dart rules, one to three darts a turn (a
 * seat may stick after any dart). A dart's `score` is its board score; the
 * stick, bust, hand and winner are derived on read.
 */
export const blackjackDartsValidator: RulesetValidator =
  createThreeDartValidator({
    label: "Blackjack Darts",
    configSchema: BlackjackDartsConfig,
    dartlessIssue: (clientKey) =>
      `turn ${clientKey} must carry dart rows — every Blackjack Darts visit is 1 to 3 darts, never a dartless total`,
    maxDartsPerTurn: 3,
  });
