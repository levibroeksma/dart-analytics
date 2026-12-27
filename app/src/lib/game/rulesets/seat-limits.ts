/** Ruleset versions by the seats a session may have: `floor` to `cap`. */
const SEATINGS: readonly { floor: number; cap: number; rulesets: string }[] = [
  {
    floor: 1,
    cap: 2,
    rulesets: `
      BOBS27_V1 BOBS27_V2 TACTICS_V2 CRICKET_V2 121_V1 121_V3
      AROUND_THE_CLOCK_V1 AROUND_THE_CLOCK_V2 AROUND_THE_CLOCK_V3
      AROUND_THE_CLOCK_V5 TUOD_V1 SHANGHAI_V1 SHANGHAI_V2 SHANGHAI_V3
      SHANGHAI_V4 BASEBALL_V1 SCORE_TRAINING_V1 SCORE_TRAINING_V2 SINGLES_V1
      SINGLES_V3 SINGLES_V4 DOUBLES_TRAINING_V1 DOUBLES_TRAINING_V2
    `,
  },
  {
    floor: 1,
    cap: 4,
    rulesets: `
      501_V1 501_V2 501_V3 NEIGHBOURS_V1 NEIGHBOURS_V2
    `,
  },
  {
    floor: 2,
    cap: 2,
    rulesets: `
      KILLER_V1 SCRAM_V1 SCRAM_V2 SHOVE_HAPENNY_V1 SHOVE_HAPENNY_V2
      NOUGHTS_AND_CROSSES_V1 NOUGHTS_AND_CROSSES_V2 TENNIS_DARTS_V1
      TENNIS_DARTS_V2 ACES_V1 BOWLS_DARTS_V1 BOWLS_DARTS_V2 LAWN_DARTS_V1
      LAWN_DARTS_V2 SNOOKER_DARTS_V1 SNOOKER_DARTS_V2 BATTLESHIP_DARTS_V1
      BATTLESHIP_DARTS_V2 ENGLISH_CRICKET_V1 ENGLISH_CRICKET_V2
      HARE_AND_HOUNDS_V1 HARE_AND_HOUNDS_V2 FOOTBALL_DARTS_V1
      FOOTBALL_DARTS_V2 WARFARE_V1 WARFARE_V2 GOLD_HUNT_V1 GOLD_HUNT_V2
      GOLF_DARTS_V1 GOLF_DARTS_V2 BOWLING_DARTS_V1 DOLF_V1 DOLF_V2
      FOLLOW_THE_LEADER_V1 FOLLOW_THE_LEADER_V2 PRISONER_V1 PRISONER_V2
    `,
  },
  {
    floor: 2,
    cap: 4,
    rulesets: `
      FIVES_V1 FIVES_V2 GOTCHA_V1 GOTCHA_V2 OVERS_V1 OVERS_V2
      HIGH_AND_LOW_V1 HIGH_AND_LOW_V2 SHOOT_OUT_V1 SHOOT_OUT_V2
      STEEPLECHASE_V1 STEEPLECHASE_V2 MULLIGAN_V1 MULLIGAN_V2 BINGO_DARTS_V1
      BINGO_DARTS_V2 BLACKJACK_DARTS_V1 BLACKJACK_DARTS_V2 POKER_DARTS_V1
      INDY_500_V1 INDY_500_V2 CASTLE_V1 CASTLE_V2 ACE_V1 ACE_V2
    `,
  },
  {
    floor: 3,
    cap: 4,
    rulesets: `
      KNOCKOUT_V1 KNOCKOUT_V2
    `,
  },
];

const seatsBy = (limit: "floor" | "cap"): Record<string, number> =>
  Object.fromEntries(
    SEATINGS.flatMap((seating) =>
      seating.rulesets
        .trim()
        .split(/\s+/)
        .map((key) => [key, seating[limit]]),
    ),
  );

/**
 * The most seats a session may request, keyed by ruleset version. A ruleset
 * with no entry defaults to 1. 501 keeps room for a future 2v2.
 */
export const SEAT_CAPS = seatsBy("cap");

/**
 * The fewest seats a session may request, keyed by ruleset version. A ruleset
 * with no entry defaults to 1. An omitted seat list counts as one seat.
 */
export const SEAT_FLOORS = seatsBy("floor");
