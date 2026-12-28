import type { GameTypeKey, RulesetVersionKey, StatsTag } from "@lib/types";
import type { ModePair } from "./types";

const QUICK_SCORE: ModePair = {
  captureModeKey: "RECREATIONAL",
  inputModeKey: "QUICK_SCORE",
};

const DETAILED_DARTS: ModePair = {
  captureModeKey: "RECREATIONAL",
  inputModeKey: "DETAILED_DARTS",
};

const VISUAL_BOARD: ModePair = {
  captureModeKey: "ANALYTICS",
  inputModeKey: "VISUAL_BOARD",
};

/**
 * Which capture/input mode combinations each ruleset version's engine actually
 * implements. This is the code-side source of truth. `createSession`
 * (`services/session/create-rules.ts`) refuses an undeclared pair before any write,
 * `settings.service.ts` refuses an app mode no ruleset can play, and the games
 * page filters its cards on it through `lib/game/rulesets/games-visibility.ts`.
 *
 * The seeds mirror this table into `ruleset_version_capabilities`, and a parity
 * test proves the two agree. A new ruleset declares its rows in its own seed;
 * `database/seeds/0007_ruleset_version_capabilities.sql` holds the older ones.
 * Adding a pair here without adding the seed row leaves the database rejecting
 * sessions the code accepts.
 *
 * Each ruleset's `validateConfig` states the same thing independently, and is
 * deliberately not wired to this constant — one says what the system claims to
 * support, the other what a ruleset implements, and collapsing them would
 * destroy the cross-check. `capability-validator-parity.test.ts` proves they
 * agree in both directions.
 */
export const RULESET_CAPABILITIES: Readonly<
  Record<RulesetVersionKey, readonly ModePair[]>
> = {
  "501_V1": [QUICK_SCORE, VISUAL_BOARD],
  "501_V2": [QUICK_SCORE, VISUAL_BOARD],
  "501_V3": [QUICK_SCORE, VISUAL_BOARD],
  SCORE_TRAINING_V1: [QUICK_SCORE, VISUAL_BOARD],
  SCORE_TRAINING_V2: [QUICK_SCORE, VISUAL_BOARD],
  TUOD_V1: [QUICK_SCORE, VISUAL_BOARD],
  SINGLES_V1: [DETAILED_DARTS, VISUAL_BOARD],
  SINGLES_V2: [DETAILED_DARTS, VISUAL_BOARD],
  SINGLES_V3: [DETAILED_DARTS, VISUAL_BOARD],
  SINGLES_V4: [DETAILED_DARTS, VISUAL_BOARD],
  SINGLES_V5: [DETAILED_DARTS, VISUAL_BOARD],
  BOBS27_V1: [DETAILED_DARTS, VISUAL_BOARD],
  BOBS27_V2: [DETAILED_DARTS, VISUAL_BOARD],
  BOBS27_V3: [DETAILED_DARTS, VISUAL_BOARD],
  DOUBLES_TRAINING_V1: [DETAILED_DARTS, VISUAL_BOARD],
  DOUBLES_TRAINING_V2: [DETAILED_DARTS, VISUAL_BOARD],
  DOUBLES_TRAINING_V3: [DETAILED_DARTS, VISUAL_BOARD],
  SHANGHAI_V1: [DETAILED_DARTS, VISUAL_BOARD],
  SHANGHAI_V2: [DETAILED_DARTS, VISUAL_BOARD],
  SHANGHAI_V3: [DETAILED_DARTS, VISUAL_BOARD],
  SHANGHAI_V4: [DETAILED_DARTS, VISUAL_BOARD],
  "121_V1": [QUICK_SCORE, VISUAL_BOARD],
  "121_V2": [QUICK_SCORE, VISUAL_BOARD],
  "121_V3": [QUICK_SCORE, VISUAL_BOARD],
  AROUND_THE_CLOCK_V1: [DETAILED_DARTS, VISUAL_BOARD],
  AROUND_THE_CLOCK_V2: [DETAILED_DARTS, VISUAL_BOARD],
  AROUND_THE_CLOCK_V3: [DETAILED_DARTS, VISUAL_BOARD],
  AROUND_THE_CLOCK_V5: [DETAILED_DARTS, VISUAL_BOARD],
  CRICKET_V1: [DETAILED_DARTS, VISUAL_BOARD],
  CRICKET_V2: [DETAILED_DARTS, VISUAL_BOARD],
  CRICKET_V3: [DETAILED_DARTS, VISUAL_BOARD],
  TACTICS_V1: [DETAILED_DARTS, VISUAL_BOARD],
  TACTICS_V2: [DETAILED_DARTS, VISUAL_BOARD],
  TACTICS_V3: [DETAILED_DARTS, VISUAL_BOARD],
  MICKEY_MOUSE_V1: [DETAILED_DARTS, VISUAL_BOARD],
  BASEBALL_V1: [DETAILED_DARTS, VISUAL_BOARD],
  BASEBALL_V2: [DETAILED_DARTS, VISUAL_BOARD],
  KILLER_V1: [DETAILED_DARTS, VISUAL_BOARD],
  FIVES_V1: [DETAILED_DARTS, VISUAL_BOARD],
  FIVES_V2: [DETAILED_DARTS, VISUAL_BOARD],
  ACE_V1: [DETAILED_DARTS, VISUAL_BOARD],
  ACE_V2: [DETAILED_DARTS, VISUAL_BOARD],
  BULL_500_V1: [DETAILED_DARTS, VISUAL_BOARD],
  BULL_500_V2: [DETAILED_DARTS, VISUAL_BOARD],
  BULL_500_V3: [DETAILED_DARTS, VISUAL_BOARD],
  GOTCHA_V1: [QUICK_SCORE, VISUAL_BOARD],
  GOTCHA_V2: [QUICK_SCORE, VISUAL_BOARD],
  OVERS_V1: [QUICK_SCORE, VISUAL_BOARD],
  OVERS_V2: [QUICK_SCORE, VISUAL_BOARD],
  KNOCKOUT_V1: [QUICK_SCORE, VISUAL_BOARD],
  KNOCKOUT_V2: [QUICK_SCORE, VISUAL_BOARD],
  HIGH_AND_LOW_V1: [QUICK_SCORE, VISUAL_BOARD],
  HIGH_AND_LOW_V2: [QUICK_SCORE, VISUAL_BOARD],
  SHOOT_OUT_V1: [DETAILED_DARTS, VISUAL_BOARD],
  SHOOT_OUT_V2: [DETAILED_DARTS, VISUAL_BOARD],
  SCRAM_V1: [DETAILED_DARTS, VISUAL_BOARD],
  SCRAM_V2: [DETAILED_DARTS, VISUAL_BOARD],
  STEEPLECHASE_V1: [VISUAL_BOARD],
  STEEPLECHASE_V2: [VISUAL_BOARD],
  MULLIGAN_V1: [DETAILED_DARTS, VISUAL_BOARD],
  MULLIGAN_V2: [DETAILED_DARTS, VISUAL_BOARD],
  BINGO_DARTS_V1: [DETAILED_DARTS, VISUAL_BOARD],
  BINGO_DARTS_V2: [DETAILED_DARTS, VISUAL_BOARD],
  SHOVE_HAPENNY_V1: [DETAILED_DARTS, VISUAL_BOARD],
  SHOVE_HAPENNY_V2: [DETAILED_DARTS, VISUAL_BOARD],
  NOUGHTS_AND_CROSSES_V1: [VISUAL_BOARD],
  NOUGHTS_AND_CROSSES_V2: [VISUAL_BOARD],
  TENNIS_DARTS_V1: [DETAILED_DARTS, VISUAL_BOARD],
  TENNIS_DARTS_V2: [DETAILED_DARTS, VISUAL_BOARD],
  ACES_V1: [DETAILED_DARTS, VISUAL_BOARD],
  BLACKJACK_DARTS_V1: [DETAILED_DARTS, VISUAL_BOARD],
  BLACKJACK_DARTS_V2: [DETAILED_DARTS, VISUAL_BOARD],
  POKER_DARTS_V1: [DETAILED_DARTS, VISUAL_BOARD],
  INDY_500_V1: [DETAILED_DARTS, VISUAL_BOARD],
  INDY_500_V2: [DETAILED_DARTS, VISUAL_BOARD],
  CASTLE_V1: [DETAILED_DARTS, VISUAL_BOARD],
  CASTLE_V2: [DETAILED_DARTS, VISUAL_BOARD],
  ENGLISH_CRICKET_V1: [DETAILED_DARTS, VISUAL_BOARD],
  ENGLISH_CRICKET_V2: [DETAILED_DARTS, VISUAL_BOARD],
  HARE_AND_HOUNDS_V1: [DETAILED_DARTS, VISUAL_BOARD],
  HARE_AND_HOUNDS_V2: [DETAILED_DARTS, VISUAL_BOARD],
  FOOTBALL_DARTS_V1: [DETAILED_DARTS, VISUAL_BOARD],
  FOOTBALL_DARTS_V2: [DETAILED_DARTS, VISUAL_BOARD],
  WARFARE_V1: [DETAILED_DARTS, VISUAL_BOARD],
  WARFARE_V2: [DETAILED_DARTS, VISUAL_BOARD],
  GOLD_HUNT_V1: [DETAILED_DARTS, VISUAL_BOARD],
  GOLD_HUNT_V2: [DETAILED_DARTS, VISUAL_BOARD],
  GOLF_DARTS_V1: [DETAILED_DARTS, VISUAL_BOARD],
  GOLF_DARTS_V2: [DETAILED_DARTS, VISUAL_BOARD],
  BOWLING_DARTS_V1: [VISUAL_BOARD],
  DOLF_V1: [DETAILED_DARTS, VISUAL_BOARD],
  DOLF_V2: [DETAILED_DARTS, VISUAL_BOARD],
  FOLLOW_THE_LEADER_V1: [DETAILED_DARTS, VISUAL_BOARD],
  FOLLOW_THE_LEADER_V2: [DETAILED_DARTS, VISUAL_BOARD],
  PRISONER_V1: [VISUAL_BOARD],
  PRISONER_V2: [VISUAL_BOARD],
  BOWLS_DARTS_V1: [DETAILED_DARTS, VISUAL_BOARD],
  BOWLS_DARTS_V2: [DETAILED_DARTS, VISUAL_BOARD],
  LAWN_DARTS_V1: [DETAILED_DARTS, VISUAL_BOARD],
  LAWN_DARTS_V2: [DETAILED_DARTS, VISUAL_BOARD],
  SNOOKER_DARTS_V1: [DETAILED_DARTS, VISUAL_BOARD],
  SNOOKER_DARTS_V2: [DETAILED_DARTS, VISUAL_BOARD],
  BATTLESHIP_DARTS_V1: [VISUAL_BOARD],
  BATTLESHIP_DARTS_V2: [VISUAL_BOARD],
  NEIGHBOURS_V1: [DETAILED_DARTS, VISUAL_BOARD],
  NEIGHBOURS_V2: [DETAILED_DARTS, VISUAL_BOARD],
};

/**
 * Which facts each ruleset version's engine produces, in the vocabulary
 * `10-Statistics/00-Overview.md` §3 defines. A statistics section is offered
 * for a game where its `requires` is a subset of the game's tags here.
 * Singles Training carries `intent-derived`, not `intent-stored`: its engine
 * (`singles-training.engine.module.ts` `record`) always writes both intent
 * columns `null` by design, since every ring on the current number is a
 * valid aim — the aimed number is recovered from the visit index, the same
 * way as Shanghai and Around the Clock (D367).
 */
export const STATS_TAGS: Readonly<
  Record<RulesetVersionKey, readonly StatsTag[]>
> = {
  "501_V1": ["board", "scoring", "checkout", "leg", "intent-inferred"],
  "501_V2": ["board", "scoring", "checkout", "leg", "intent-inferred"],
  "501_V3": ["board", "scoring", "checkout", "leg", "intent-inferred"],
  SCORE_TRAINING_V1: ["board", "scoring"],
  SCORE_TRAINING_V2: ["board", "scoring"],
  TUOD_V1: ["board", "checkout", "ladder"],
  "121_V1": ["board", "checkout", "ladder"],
  "121_V2": ["board", "checkout", "ladder"],
  "121_V3": ["board", "checkout", "ladder"],
  SINGLES_V1: ["board", "intent-derived", "target-sequence"],
  SINGLES_V2: ["board", "intent-derived", "target-sequence"],
  SINGLES_V3: ["board", "intent-derived", "target-sequence"],
  SINGLES_V4: ["board", "intent-derived", "target-sequence"],
  SINGLES_V5: ["board", "intent-derived", "target-sequence"],
  DOUBLES_TRAINING_V1: ["board", "intent-stored", "target-sequence"],
  DOUBLES_TRAINING_V2: ["board", "intent-stored", "target-sequence"],
  DOUBLES_TRAINING_V3: ["board", "intent-stored", "target-sequence"],
  BOBS27_V1: ["board", "intent-stored", "target-sequence"],
  BOBS27_V2: ["board", "intent-stored", "target-sequence"],
  BOBS27_V3: ["board", "intent-stored", "target-sequence"],
  SHANGHAI_V1: ["board", "intent-derived", "target-sequence"],
  SHANGHAI_V2: ["board", "intent-derived", "target-sequence"],
  SHANGHAI_V3: ["board", "intent-derived", "target-sequence"],
  SHANGHAI_V4: ["board", "intent-derived", "target-sequence"],
  AROUND_THE_CLOCK_V1: ["board", "intent-derived", "target-sequence"],
  AROUND_THE_CLOCK_V2: ["board", "intent-derived", "target-sequence"],
  AROUND_THE_CLOCK_V3: ["board", "intent-derived", "target-sequence"],
  AROUND_THE_CLOCK_V5: ["board", "intent-derived", "target-sequence"],
  CRICKET_V1: ["board"],
  CRICKET_V2: ["board"],
  CRICKET_V3: ["board"],
  TACTICS_V1: ["board"],
  TACTICS_V2: ["board"],
  TACTICS_V3: ["board"],
  MICKEY_MOUSE_V1: ["board"],
  BASEBALL_V1: ["board", "intent-derived", "target-sequence"],
  BASEBALL_V2: ["board", "intent-derived", "target-sequence"],
  KILLER_V1: ["board"],
  FIVES_V1: ["board"],
  FIVES_V2: ["board"],
  ACE_V1: ["board", "intent-derived"],
  ACE_V2: ["board", "intent-derived"],
  BULL_500_V1: ["board"],
  BULL_500_V2: ["board"],
  BULL_500_V3: ["board"],
  GOTCHA_V1: ["board", "scoring"],
  GOTCHA_V2: ["board", "scoring"],
  OVERS_V1: ["board", "scoring"],
  OVERS_V2: ["board", "scoring"],
  KNOCKOUT_V1: ["board", "scoring"],
  KNOCKOUT_V2: ["board", "scoring"],
  HIGH_AND_LOW_V1: ["board", "scoring"],
  HIGH_AND_LOW_V2: ["board", "scoring"],
  SHOOT_OUT_V1: ["board"],
  SHOOT_OUT_V2: ["board"],
  SCRAM_V1: ["board"],
  SCRAM_V2: ["board"],
  STEEPLECHASE_V1: ["board"],
  STEEPLECHASE_V2: ["board"],
  MULLIGAN_V1: ["board"],
  MULLIGAN_V2: ["board"],
  BINGO_DARTS_V1: ["board"],
  BINGO_DARTS_V2: ["board"],
  SHOVE_HAPENNY_V1: ["board"],
  SHOVE_HAPENNY_V2: ["board"],
  NOUGHTS_AND_CROSSES_V1: ["board"],
  NOUGHTS_AND_CROSSES_V2: ["board"],
  TENNIS_DARTS_V1: ["board"],
  TENNIS_DARTS_V2: ["board"],
  ACES_V1: ["board"],
  BLACKJACK_DARTS_V1: ["board"],
  BLACKJACK_DARTS_V2: ["board"],
  POKER_DARTS_V1: ["board"],
  INDY_500_V1: ["board"],
  INDY_500_V2: ["board"],
  CASTLE_V1: ["board"],
  CASTLE_V2: ["board"],
  ENGLISH_CRICKET_V1: ["board"],
  ENGLISH_CRICKET_V2: ["board"],
  HARE_AND_HOUNDS_V1: ["board"],
  HARE_AND_HOUNDS_V2: ["board"],
  FOOTBALL_DARTS_V1: ["board"],
  FOOTBALL_DARTS_V2: ["board"],
  WARFARE_V1: ["board"],
  WARFARE_V2: ["board"],
  GOLD_HUNT_V1: ["board"],
  GOLD_HUNT_V2: ["board"],
  GOLF_DARTS_V1: ["board"],
  GOLF_DARTS_V2: ["board"],
  BOWLING_DARTS_V1: ["board"],
  DOLF_V1: ["board"],
  DOLF_V2: ["board"],
  FOLLOW_THE_LEADER_V1: ["board"],
  FOLLOW_THE_LEADER_V2: ["board"],
  PRISONER_V1: ["board"],
  PRISONER_V2: ["board"],
  BOWLS_DARTS_V1: ["board"],
  BOWLS_DARTS_V2: ["board"],
  LAWN_DARTS_V1: ["board"],
  LAWN_DARTS_V2: ["board"],
  SNOOKER_DARTS_V1: ["board"],
  SNOOKER_DARTS_V2: ["board"],
  BATTLESHIP_DARTS_V1: ["board"],
  BATTLESHIP_DARTS_V2: ["board"],
  NEIGHBOURS_V1: ["board"],
  NEIGHBOURS_V2: ["board"],
};

/** Which game page (`10-Statistics/00-Overview.md` §6 `:gameTypeKey`) each ruleset version belongs to. */
export const GAME_TYPE_BY_RULESET: Readonly<
  Record<RulesetVersionKey, GameTypeKey>
> = {
  "501_V1": "501",
  "501_V2": "501",
  "501_V3": "501",
  SCORE_TRAINING_V1: "SCORE_TRAINING",
  SCORE_TRAINING_V2: "SCORE_TRAINING",
  TUOD_V1: "TUOD",
  BOWLS_DARTS_V1: "BOWLS_DARTS",
  BOWLS_DARTS_V2: "BOWLS_DARTS",
  LAWN_DARTS_V1: "LAWN_DARTS",
  LAWN_DARTS_V2: "LAWN_DARTS",
  SNOOKER_DARTS_V1: "SNOOKER_DARTS",
  SNOOKER_DARTS_V2: "SNOOKER_DARTS",
  BATTLESHIP_DARTS_V1: "BATTLESHIP_DARTS",
  BATTLESHIP_DARTS_V2: "BATTLESHIP_DARTS",
  NEIGHBOURS_V1: "NEIGHBOURS",
  NEIGHBOURS_V2: "NEIGHBOURS",
  "121_V1": "ONE_TWENTY_ONE",
  "121_V2": "ONE_TWENTY_ONE",
  "121_V3": "ONE_TWENTY_ONE",
  SINGLES_V1: "SINGLES_TRAINING",
  SINGLES_V2: "SINGLES_TRAINING",
  SINGLES_V3: "SINGLES_TRAINING",
  SINGLES_V4: "SINGLES_TRAINING",
  SINGLES_V5: "SINGLES_TRAINING",
  DOUBLES_TRAINING_V1: "DOUBLES_TRAINING",
  DOUBLES_TRAINING_V2: "DOUBLES_TRAINING",
  DOUBLES_TRAINING_V3: "DOUBLES_TRAINING",
  BOBS27_V1: "BOBS27",
  BOBS27_V2: "BOBS27",
  BOBS27_V3: "BOBS27",
  SHANGHAI_V1: "SHANGHAI",
  SHANGHAI_V2: "SHANGHAI",
  SHANGHAI_V3: "SHANGHAI",
  SHANGHAI_V4: "SHANGHAI",
  AROUND_THE_CLOCK_V1: "AROUND_THE_CLOCK",
  AROUND_THE_CLOCK_V2: "AROUND_THE_CLOCK",
  AROUND_THE_CLOCK_V3: "AROUND_THE_CLOCK",
  AROUND_THE_CLOCK_V5: "AROUND_THE_CLOCK",
  CRICKET_V1: "CRICKET",
  CRICKET_V2: "CRICKET",
  CRICKET_V3: "CRICKET",
  TACTICS_V1: "TACTICS",
  TACTICS_V2: "TACTICS",
  TACTICS_V3: "TACTICS",
  MICKEY_MOUSE_V1: "MICKEY_MOUSE",
  BASEBALL_V1: "BASEBALL",
  BASEBALL_V2: "BASEBALL",
  KILLER_V1: "KILLER",
  FIVES_V1: "FIVES",
  FIVES_V2: "FIVES",
  ACE_V1: "ACE",
  ACE_V2: "ACE",
  BULL_500_V1: "BULL_500",
  BULL_500_V2: "BULL_500",
  BULL_500_V3: "BULL_500",
  GOTCHA_V1: "GOTCHA",
  GOTCHA_V2: "GOTCHA",
  OVERS_V1: "OVERS",
  OVERS_V2: "OVERS",
  KNOCKOUT_V1: "KNOCKOUT",
  KNOCKOUT_V2: "KNOCKOUT",
  HIGH_AND_LOW_V1: "HIGH_AND_LOW",
  HIGH_AND_LOW_V2: "HIGH_AND_LOW",
  SHOOT_OUT_V1: "SHOOT_OUT",
  SHOOT_OUT_V2: "SHOOT_OUT",
  SCRAM_V1: "SCRAM",
  SCRAM_V2: "SCRAM",
  STEEPLECHASE_V1: "STEEPLECHASE",
  STEEPLECHASE_V2: "STEEPLECHASE",
  MULLIGAN_V1: "MULLIGAN",
  MULLIGAN_V2: "MULLIGAN",
  BINGO_DARTS_V1: "BINGO_DARTS",
  BINGO_DARTS_V2: "BINGO_DARTS",
  SHOVE_HAPENNY_V1: "SHOVE_HAPENNY",
  SHOVE_HAPENNY_V2: "SHOVE_HAPENNY",
  NOUGHTS_AND_CROSSES_V1: "NOUGHTS_AND_CROSSES",
  NOUGHTS_AND_CROSSES_V2: "NOUGHTS_AND_CROSSES",
  TENNIS_DARTS_V1: "TENNIS_DARTS",
  TENNIS_DARTS_V2: "TENNIS_DARTS",
  ACES_V1: "ACES",
  BLACKJACK_DARTS_V1: "BLACKJACK_DARTS",
  BLACKJACK_DARTS_V2: "BLACKJACK_DARTS",
  POKER_DARTS_V1: "POKER_DARTS",
  INDY_500_V1: "INDY_500",
  INDY_500_V2: "INDY_500",
  CASTLE_V1: "CASTLE",
  CASTLE_V2: "CASTLE",
  ENGLISH_CRICKET_V1: "ENGLISH_CRICKET",
  ENGLISH_CRICKET_V2: "ENGLISH_CRICKET",
  HARE_AND_HOUNDS_V1: "HARE_AND_HOUNDS",
  HARE_AND_HOUNDS_V2: "HARE_AND_HOUNDS",
  FOOTBALL_DARTS_V1: "FOOTBALL_DARTS",
  FOOTBALL_DARTS_V2: "FOOTBALL_DARTS",
  WARFARE_V1: "WARFARE",
  WARFARE_V2: "WARFARE",
  GOLD_HUNT_V1: "GOLD_HUNT",
  GOLD_HUNT_V2: "GOLD_HUNT",
  GOLF_DARTS_V1: "GOLF_DARTS",
  GOLF_DARTS_V2: "GOLF_DARTS",
  BOWLING_DARTS_V1: "BOWLING_DARTS",
  DOLF_V1: "DOLF",
  DOLF_V2: "DOLF",
  FOLLOW_THE_LEADER_V1: "FOLLOW_THE_LEADER",
  FOLLOW_THE_LEADER_V2: "FOLLOW_THE_LEADER",
  PRISONER_V1: "PRISONER",
  PRISONER_V2: "PRISONER",
};

const GAME_TYPE_KEYS: readonly GameTypeKey[] = Array.from(
  new Set(Object.values(GAME_TYPE_BY_RULESET)),
);

/** Whether a string is a known game-type route segment. */
export function isGameTypeKey(value: string): value is GameTypeKey {
  return (GAME_TYPE_KEYS as readonly string[]).includes(value);
}

/** Every ruleset version that belongs to the given game type. */
export function rulesetsOfGameType(
  gameTypeKey: GameTypeKey,
): RulesetVersionKey[] {
  return (Object.keys(GAME_TYPE_BY_RULESET) as RulesetVersionKey[]).filter(
    (key) => GAME_TYPE_BY_RULESET[key] === gameTypeKey,
  );
}

/** Whether this ruleset version's engine implements the given mode pair. */
export function supportsMode(
  rulesetVersionKey: RulesetVersionKey,
  captureModeKey: string,
  inputModeKey: string,
): boolean {
  const pairs = RULESET_CAPABILITIES[rulesetVersionKey];
  if (!pairs) return false;
  return pairs.some(
    (pair) =>
      pair.captureModeKey === captureModeKey &&
      pair.inputModeKey === inputModeKey,
  );
}

/**
 * Whether this ruleset version's engine implements ANY mode pair under the
 * given capture mode — used only for games-page card visibility
 * (`games-visibility.ts`), where the two real app-mode settings
 * (`RECREATIONAL`+`QUICK_SCORE`, `ANALYTICS`+`VISUAL_BOARD`) don't always
 * match a ruleset's own declared input mode (e.g. `BOBS27_V1` declares
 * `RECREATIONAL`+`DETAILED_DARTS`, never `QUICK_SCORE`). `resolveSessionModePair`
 * already falls back to the ruleset's own first declared pair under an
 * unsupported exact pair, so a card visible here is always actually
 * startable. Exact-pair enforcement for session creation itself stays in
 * `supportsMode` (`session/create-rules.ts`), unaffected by this helper.
 */
export function supportsCaptureMode(
  rulesetVersionKey: RulesetVersionKey,
  captureModeKey: string,
): boolean {
  const pairs = RULESET_CAPABILITIES[rulesetVersionKey];
  if (!pairs) return false;
  return pairs.some((pair) => pair.captureModeKey === captureModeKey);
}

/** Every ruleset version playable under the given mode pair. */
export function capableRulesets(
  captureModeKey: string,
  inputModeKey: string,
): readonly RulesetVersionKey[] {
  return (Object.keys(RULESET_CAPABILITIES) as RulesetVersionKey[]).filter(
    (key) => supportsMode(key, captureModeKey, inputModeKey),
  );
}

/**
 * Which ruleset versions currently admit a DartBot opponent seat. `08-DartBot.md`
 * §Delivery Phases names the five rulesets `DictatedStrategy` (phase 3) plays:
 * Around the Clock, Bob's 27, Doubles Training, Shanghai, Singles Training —
 * all five are listed here. `501_V1`, `501_V2`, `501_V3`, `121_V1`, `121_V3`
 * and `TUOD_V1` are on
 * `X01Strategy` (`x01.strategy.module.ts`, reused unchanged — both are
 * checkout-ladder games with 501's identical `{ remaining, checkoutPath }`
 * decision shape). `SCORE_TRAINING_V1` and
 * `SCORE_TRAINING_V2` are on `ScoringStrategy`
 * (`scoring.strategy.module.ts`, D-G) — no checkout to route on, so it
 * aims treble 20, or the variant's own scoring target. `CRICKET_V2` is on
 * `MarksStrategy` (`marks.strategy.module.ts`), the first strategy that
 * chooses its own target. `SINGLES_V2` is absent because no setup screen
 * creates a session on it — Singles Training's own screen resolves every new
 * session to `SINGLES_V4`, which like `SINGLES_V3` (issue #290) is wired here and in
 * `SEAT_CAPS` exactly as D259 wired Shanghai V2. `121_V2` is solo-only for
 * its own reason — a bot seat exists on `121_V1` and `121_V3` only. Absent
 * keys read as unsupported, exactly like `SEAT_CAPS`'s own "no entry"
 * default in `seat-limits.ts`.
 */
export const RULESET_DARTBOT: Readonly<
  Partial<Record<RulesetVersionKey, boolean>>
> = {
  AROUND_THE_CLOCK_V1: true,
  BOBS27_V1: true,
  BOBS27_V2: true,
  CRICKET_V2: true,
  DOUBLES_TRAINING_V1: true,
  DOUBLES_TRAINING_V2: true,
  SHANGHAI_V1: true,
  SHANGHAI_V2: true,
  SHANGHAI_V3: true,
  SHANGHAI_V4: true,
  SINGLES_V1: true,
  SINGLES_V3: true,
  SINGLES_V4: true,
  "501_V1": true,
  "501_V2": true,
  "501_V3": true,
  "121_V1": true,
  "121_V3": true,
  TUOD_V1: true,
  SCORE_TRAINING_V1: true,
  SCORE_TRAINING_V2: true,
};

/** Whether this ruleset version currently admits a DartBot opponent seat. */
export function supportsDartbot(rulesetVersionKey: RulesetVersionKey): boolean {
  return RULESET_DARTBOT[rulesetVersionKey] === true;
}

/** Default DartBot level (1–15) used when no level was picked. */
export const DEFAULT_BOT_LEVEL = 8;
