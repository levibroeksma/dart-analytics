import type {
  AceV2Snapshot,
  BlackjackDartsV2Snapshot,
  Bull500V3Snapshot,
  FivesV2Snapshot,
  GoldHuntV2Snapshot,
  GotchaV2Snapshot,
  Indy500V2Snapshot,
  NeighboursV2Snapshot,
} from "@lib/types";

/**
 * Each game's settings as its setup starts them. They play the rules the
 * game's first version had fixed, so an engine lays a stored config over
 * them to read any version: a V1 config leaves every later setting out.
 */

export const ACE_DEFAULTS: Pick<AceV2Snapshot, "rounds" | "equalTotals"> = {
  rounds: 8,
  equalTotals: "SHARED",
};

export const BLACKJACK_DARTS_DEFAULTS: BlackjackDartsV2Snapshot = { rounds: 1 };

export const BULL_500_DEFAULTS: Pick<
  Bull500V3Snapshot,
  "target" | "liveNumber"
> = { target: 500, liveNumber: "20" };

export const FIVES_DEFAULTS: FivesV2Snapshot = {
  target: 51,
  finish: "EXACT",
  offBoard: "VOID",
};

export const GOLD_HUNT_DEFAULTS: Pick<
  GoldHuntV2Snapshot,
  "rounds" | "equalGold"
> = { rounds: 10, equalGold: "DRAW" };

export const GOTCHA_DEFAULTS: GotchaV2Snapshot = {
  target: 301,
  finish: "ANY",
  kill: "RESET",
};

export const INDY_500_DEFAULTS: Indy500V2Snapshot = {
  target: 500,
  pitInterval: 100,
  pitStop: "BULL",
};

export const NEIGHBOURS_DEFAULTS: NeighboursV2Snapshot = {
  bulls: "EXTRA_THROWS",
};
