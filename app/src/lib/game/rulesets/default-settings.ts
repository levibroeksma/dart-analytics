import type {
  EnglishCricketV2Snapshot,
  HareAndHoundsV2Snapshot,
  GolfDartsV2Snapshot,
  DolfV2Snapshot,
  FootballDartsV2Snapshot,
  TennisDartsV2Snapshot,
  BowlsDartsV2Snapshot,
  LawnDartsV2Snapshot,
  SnookerDartsV2Snapshot,
  ShootOutV2Snapshot,
  BingoDartsV2Snapshot,
  CastleV2Snapshot,
  ScramV2Snapshot,
  ShoveHapennyV2Snapshot,
  NoughtsAndCrossesV2Snapshot,
  WarfareV2Snapshot,
  PrisonerV2Snapshot,
  MulliganV2Snapshot,
  BattleshipDartsV2Snapshot,
  OversV2Snapshot,
  KnockoutV2Snapshot,
  HighAndLowV2Snapshot,
  FollowTheLeaderV2Snapshot,
  SteeplechaseV2Snapshot,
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

export const OVERS_DEFAULTS: OversV2Snapshot = { lives: 3, direction: "OVER" };

export const KNOCKOUT_DEFAULTS: KnockoutV2Snapshot = {
  strikes: 3,
  equalScore: "SURVIVES",
  targetFrom: "LAST_SURVIVOR",
};

export const HIGH_AND_LOW_DEFAULTS: HighAndLowV2Snapshot = {
  lives: 3,
  equalScore: "LOSES",
};

export const FOLLOW_THE_LEADER_DEFAULTS: FollowTheLeaderV2Snapshot = {
  lives: 3,
  match: "EXACT_BED",
  offHand: "FIRST_DART",
};

export const STEEPLECHASE_DEFAULTS: SteeplechaseV2Snapshot = {
  fences: 4,
  clearWith: "INNER_SINGLE",
  visitsPerNumber: 3,
  finish: "INNER_BULL",
};

export const SHOOT_OUT_DEFAULTS: ShootOutV2Snapshot = { bull: false };

export const BINGO_DARTS_DEFAULTS: Pick<BingoDartsV2Snapshot, "order"> = {
  order: "ANY",
};

export const CASTLE_DEFAULTS: Pick<
  CastleV2Snapshot,
  "bricks" | "finishOnBull"
> = { bricks: 15, finishOnBull: false };

export const SCRAM_DEFAULTS: ScramV2Snapshot = {
  targets: "ALL",
  marksToClose: 1,
  closingOrder: "ANY",
};

export const SHOVE_HAPENNY_DEFAULTS: ShoveHapennyV2Snapshot = {
  beds: 9,
  surplus: "OPPONENT",
};

export const NOUGHTS_AND_CROSSES_DEFAULTS: NoughtsAndCrossesV2Snapshot = {
  grid: "MIXED",
};

export const WARFARE_DEFAULTS: Pick<
  WarfareV2Snapshot,
  "soldiers" | "lives" | "hits"
> = {
  soldiers: 10,
  lives: 1,
  hits: "ANY_RING",
};

export const PRISONER_DEFAULTS: PrisonerV2Snapshot = {
  darts: 3,
  advanceWith: "OUTER_SINGLE",
};

export const MULLIGAN_DEFAULTS: Pick<
  MulliganV2Snapshot,
  "marksWith" | "marksToClose" | "order"
> = { marksWith: "TREBLE", marksToClose: 3, order: "LISTED" };

export const BATTLESHIP_DARTS_DEFAULTS: BattleshipDartsV2Snapshot = {
  fleet: "FULL",
};

export const ENGLISH_CRICKET_DEFAULTS: EnglishCricketV2Snapshot = {
  wickets: 10,
  runThreshold: 40,
  secondInnings: "ALL_WICKETS",
};

export const HARE_AND_HOUNDS_DEFAULTS: HareAndHoundsV2Snapshot = {
  hareStart: 20,
  houndStart: 5,
  moveOnWith: "ANY_RING",
};

export const GOLF_DARTS_DEFAULTS: GolfDartsV2Snapshot = {
  holes: 9,
  innerSingle: 3,
};

export const DOLF_DEFAULTS: DolfV2Snapshot = { holes: "ALL", bullBonus: true };

export const FOOTBALL_DARTS_DEFAULTS: FootballDartsV2Snapshot = {
  goalsToWin: 10,
  offBoard: "NOTHING",
};

export const TENNIS_DARTS_DEFAULTS: Pick<TennisDartsV2Snapshot, "aces"> = {
  aces: true,
};

export const BOWLS_DARTS_DEFAULTS: BowlsDartsV2Snapshot = {
  target: 21,
  scoring: "CLOSEST",
};

export const LAWN_DARTS_DEFAULTS: LawnDartsV2Snapshot = { playTo: 21 };

export const SNOOKER_DARTS_DEFAULTS: SnookerDartsV2Snapshot = { reds: 15 };
