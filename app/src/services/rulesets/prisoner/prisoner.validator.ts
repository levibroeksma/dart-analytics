import { PrisonerConfig, PrisonerV2Config } from "@lib/types";
import { bandedBoardVersions } from "../three-dart.validator";

const versionValidator = bandedBoardVersions({
  label: "Prisoner",
  dartlessIssue: (clientKey) =>
    `turn ${clientKey} must carry dart rows — a Prisoner visit is the darts the seat can throw`,
  maxDartsPerTurn: 6,
});

/**
 * Prisoner: board capture only, since the inner and outer single bands
 * decide every dart; a visit holds at most six darts (two seats can hold
 * six between them), and no dart may carry the keypad's unbanded `SINGLE`.
 * The shared three-dart rules judge the rest. Seat count is the session's
 * seat floor and cap, not config.
 */
export const prisonerValidator = versionValidator(PrisonerConfig);

/** Prisoner V2: V1's batch rules with the move-on setting. */
export const prisonerV2Validator = versionValidator(PrisonerV2Config);
