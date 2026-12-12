import { HareAndHoundsConfig } from "@lib/types";
import type { RulesetValidator } from "@services/interfaces";
import { createThreeDartValidator } from "../three-dart.validator";

/**
 * Hare and Hounds: the shared three-dart rules, capped at three darts a turn
 * (the winning step ends the visit early). A dart's `score` is its board
 * score; steps and ring positions are derived on read.
 */
export const hareAndHoundsValidator: RulesetValidator =
  createThreeDartValidator({
    label: "Hare and Hounds",
    configSchema: HareAndHoundsConfig,
    dartlessIssue: (clientKey) =>
      `turn ${clientKey} must carry dart rows — every Hare and Hounds visit is up to 3 darts, never a dartless total`,
    maxDartsPerTurn: 3,
  });
