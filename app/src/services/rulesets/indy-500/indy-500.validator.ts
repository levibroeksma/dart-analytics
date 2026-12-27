import { Indy500Config, Indy500V2Config } from "@lib/types";
import { threeDartVersions } from "../three-dart.validator";

const versionValidator = threeDartVersions({
  label: "Indy 500",
  dartlessIssue: (clientKey) =>
    `turn ${clientKey} must carry dart rows — every Indy 500 visit is up to 3 darts, never a dartless total`,
  maxDartsPerTurn: 3,
});

/**
 * Indy 500: the shared three-dart rules, capped at three darts a turn (a
 * visit ends early at the dart that busts or wins). A dart's `score` is its
 * board score; pit stops and game points are derived on read.
 */
export const indy500Validator = versionValidator(Indy500Config);

/** Indy 500 V2: V1's batch rules with the race and pit stop settings. */
export const indy500V2Validator = versionValidator(Indy500V2Config);
