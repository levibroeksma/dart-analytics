import { PrisonerConfig } from "@lib/types";
import type { RulesetValidator } from "@services/interfaces";
import { createBandedBoardValidator } from "../three-dart.validator";

/**
 * Prisoner: board capture only, since the inner and outer single bands
 * decide every dart; a visit holds at most six darts (two seats can hold
 * six between them), and no dart may carry the keypad's unbanded `SINGLE`.
 * The shared three-dart rules judge the rest. Seat count is the session's
 * seat floor and cap, not config.
 */
export const prisonerValidator: RulesetValidator = createBandedBoardValidator({
  label: "Prisoner",
  configSchema: PrisonerConfig,
  dartlessIssue: (clientKey) =>
    `turn ${clientKey} must carry dart rows — a Prisoner visit is the darts the seat can throw`,
  maxDartsPerTurn: 6,
});
