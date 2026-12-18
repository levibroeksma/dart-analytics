import { SteeplechaseConfig } from "@lib/types";
import type { RulesetValidator } from "@services/interfaces";
import { createBandedBoardValidator } from "../three-dart.validator";

/**
 * Steeplechase: board capture only, since the inner single band decides a
 * clear; no unbanded `SINGLE`, one to three darts a turn (a visit ends at its
 * clearing dart). A dart's `score` is its board score; positions, outs and the
 * winner are derived on read.
 */
export const steeplechaseValidator: RulesetValidator =
  createBandedBoardValidator({
    label: "Steeplechase",
    configSchema: SteeplechaseConfig,
    dartlessIssue: (clientKey) =>
      `turn ${clientKey} must carry dart rows — every Steeplechase visit is 1 to 3 darts`,
    maxDartsPerTurn: 3,
  });
