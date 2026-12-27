import { SteeplechaseConfig, SteeplechaseV2Config } from "@lib/types";
import { bandedBoardVersions } from "../three-dart.validator";

const versionValidator = bandedBoardVersions({
  label: "Steeplechase",
  dartlessIssue: (clientKey) =>
    `turn ${clientKey} must carry dart rows — every Steeplechase visit is 1 to 3 darts`,
  maxDartsPerTurn: 3,
});

/**
 * Steeplechase: board capture only, since the inner single band decides a
 * clear; no unbanded `SINGLE`, one to three darts a turn (a visit ends at its
 * clearing dart). A dart's `score` is its board score; positions, outs and the
 * winner are derived on read.
 */
export const steeplechaseValidator = versionValidator(SteeplechaseConfig);

/** Steeplechase V2: V1's batch rules with the course settings. */
export const steeplechaseV2Validator = versionValidator(SteeplechaseV2Config);
