import { EnglishCricketConfig } from "@lib/types";
import type { RulesetValidator } from "@services/interfaces";
import { createThreeDartValidator } from "../three-dart.validator";

/**
 * English Cricket: the shared three-dart rules, capped at three darts a turn
 * (an innings' tenth wicket ends the bowler's visit early). A dart's `score`
 * is its board score; runs and wickets are derived on read.
 */
export const englishCricketValidator: RulesetValidator =
  createThreeDartValidator({
    label: "English Cricket",
    configSchema: EnglishCricketConfig,
    dartlessIssue: (clientKey) =>
      `turn ${clientKey} must carry dart rows — every English Cricket visit is up to 3 darts, never a dartless total`,
    maxDartsPerTurn: 3,
  });
