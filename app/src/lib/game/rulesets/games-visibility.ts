import type { RulesetVersionKey } from "@lib/types";
import {
  GAME_TYPE_BY_RULESET,
  supportsCaptureMode,
  supportsDartbot,
} from "./capabilities";
import { SEAT_CAPS, SEAT_FLOORS } from "./seat-limits";
import type {
  GameCardDescriptor,
  GameGroupKey,
  GameSectionKey,
  PlayerRange,
} from "./types";

/**
 * The games the page can offer, in display order (grouped as `GAME_GROUPS`),
 * independent of mode. Every
 * entry needs a real setup route: a card the filter keeps but the router cannot
 * serve is worse than no card at all, so a ruleset joins this list only once
 * `href` resolves.
 *
 * The games page renders straight from this list, so a game added here appears
 * without a second edit to the template.
 */
export const GAME_CARDS: readonly GameCardDescriptor[] = [
  {
    rulesetVersionKey: "501_V3",
    gameTypeKey: "501",
    group: "MATCH",
    href: "/games/501/setup",
    title: "501",
    caption: "Classic double-out darts.",
  },
  {
    rulesetVersionKey: "CRICKET_V1",
    gameTypeKey: "CRICKET",
    group: "MATCH",
    href: "/games/cricket/setup",
    title: "Cricket",
    caption: "Close 20 to 15 and the bull.",
  },
  {
    rulesetVersionKey: "TACTICS_V1",
    gameTypeKey: "TACTICS",
    group: "MATCH",
    href: "/games/tactics/setup",
    title: "Tactics",
    caption: "Close 20 to 15, the bull, doubles and trebles.",
  },
  {
    rulesetVersionKey: "121_V1",
    gameTypeKey: "ONE_TWENTY_ONE",
    group: "MATCH",
    href: "/games/121/setup",
    title: "121",
    caption: "Climb the checkout ladder.",
  },
  {
    rulesetVersionKey: "MICKEY_MOUSE_V1",
    gameTypeKey: "MICKEY_MOUSE",
    group: "MATCH",
    href: "/games/mickey-mouse/setup",
    title: "Mickey Mouse",
    caption: "Close 20 to 12, doubles, trebles and the bull.",
  },
  {
    rulesetVersionKey: "BULL_500_V1",
    gameTypeKey: "BULL_500",
    group: "MATCH",
    href: "/games/bull-500/setup",
    title: "Bull 500",
    caption: "Hit the bull, then score on the 20. First to 500.",
  },
  {
    rulesetVersionKey: "SCORE_TRAINING_V1",
    gameTypeKey: "SCORE_TRAINING",
    group: "PRACTICE",
    href: "/games/score-training/setup",
    title: "Score training",
    caption: "Exercise your scoring abilities.",
  },
  {
    rulesetVersionKey: "SINGLES_V1",
    gameTypeKey: "SINGLES_TRAINING",
    group: "PRACTICE",
    href: "/games/singles-training/setup",
    title: "Singles training",
    caption: "Section training, one target at a time.",
  },
  {
    rulesetVersionKey: "DOUBLES_TRAINING_V1",
    gameTypeKey: "DOUBLES_TRAINING",
    group: "PRACTICE",
    href: "/games/doubles-training/setup",
    title: "Doubles training",
    caption: "Trebles for show, doubles for dough!",
  },
  {
    rulesetVersionKey: "BOBS27_V1",
    gameTypeKey: "BOBS27",
    group: "PRACTICE",
    href: "/games/bobs27/setup",
    title: "Bob's 27",
    caption: "Running-score doubles training.",
  },
  {
    rulesetVersionKey: "TUOD_V1",
    gameTypeKey: "TUOD",
    group: "PRACTICE",
    href: "/games/tuod/setup",
    title: "Ten Up One Down",
    caption: "Climb the checkout ladder.",
  },
  {
    rulesetVersionKey: "AROUND_THE_CLOCK_V1",
    gameTypeKey: "AROUND_THE_CLOCK",
    group: "CLASSICS",
    href: "/games/around-the-clock/setup",
    title: "Around the Clock",
    caption: "A pub classic, and great practice.",
  },
  {
    rulesetVersionKey: "AROUND_THE_CLOCK_V3",
    gameTypeKey: "AROUND_THE_CLOCK",
    group: "CLASSICS",
    href: "/games/around-the-clock/setup?lives=3",
    title: "Nine Lives",
    caption: "Three lives. Miss a whole visit and one goes.",
  },
  {
    rulesetVersionKey: "NEIGHBOURS_V1",
    gameTypeKey: "NEIGHBOURS",
    group: "CLASSICS",
    href: "/games/neighbours/setup",
    title: "Neighbours",
    caption: "Clear the board in any order; doubles spill over.",
  },
  {
    rulesetVersionKey: "SHANGHAI_V1",
    gameTypeKey: "SHANGHAI",
    group: "CLASSICS",
    href: "/games/shanghai/setup",
    title: "Shanghai",
    caption: "Single, double, treble, Shanghai!",
  },
  {
    rulesetVersionKey: "BASEBALL_V1",
    gameTypeKey: "BASEBALL",
    group: "CLASSICS",
    href: "/games/baseball/setup",
    title: "Baseball Darts",
    caption: "Nine innings, runs by the ring.",
  },
  {
    rulesetVersionKey: "ACE_V1",
    gameTypeKey: "ACE",
    group: "SCORE_RACES",
    href: "/games/ace/setup",
    title: "Ace",
    caption: "Hit the round's drawn target. Highest total wins.",
  },
  {
    rulesetVersionKey: "FIVES_V1",
    gameTypeKey: "FIVES",
    group: "SCORE_RACES",
    href: "/games/fives/setup",
    title: "Fives",
    caption: "First to exactly 51. Only totals divisible by 5 score.",
  },
  {
    rulesetVersionKey: "GOTCHA_V1",
    gameTypeKey: "GOTCHA",
    group: "SCORE_RACES",
    href: "/games/gotcha/setup",
    title: "Gotcha",
    caption: "Count up to exactly 301. Land on a rival's total to reset them.",
  },
  {
    rulesetVersionKey: "GOLD_HUNT_V1",
    gameTypeKey: "GOLD_HUNT",
    group: "SCORE_RACES",
    href: "/games/gold-hunt/setup",
    title: "Gold Hunt",
    caption: "Land on exactly 181 for gold. Overshoot and it wraps.",
  },
  {
    rulesetVersionKey: "BLACKJACK_DARTS_V1",
    gameTypeKey: "BLACKJACK_DARTS",
    group: "SCORE_RACES",
    href: "/games/blackjack-darts/setup",
    title: "Blackjack Darts",
    caption: "Get closest to 21 in one visit, sticking after any dart.",
  },
  {
    rulesetVersionKey: "POKER_DARTS_V1",
    gameTypeKey: "POKER_DARTS",
    group: "SCORE_RACES",
    href: "/games/poker-darts/setup",
    title: "Poker Darts",
    caption: "Three darts make your poker hand; the best hand takes the round.",
  },
  {
    rulesetVersionKey: "INDY_500_V1",
    gameTypeKey: "INDY_500",
    group: "SCORE_RACES",
    href: "/games/indy-500/setup",
    title: "Indy 500",
    caption: "Race to exactly 500. Hit a bull for a pit stop every hundred.",
  },
  {
    rulesetVersionKey: "OVERS_V1",
    gameTypeKey: "OVERS",
    group: "LAST_ONE_STANDING",
    href: "/games/overs/setup",
    title: "Overs",
    caption: "Beat your own last visit or lose a life. Last one standing wins.",
  },
  {
    rulesetVersionKey: "HIGH_AND_LOW_V1",
    gameTypeKey: "HIGH_AND_LOW",
    group: "LAST_ONE_STANDING",
    href: "/games/high-and-low/setup",
    title: "High and Low",
    caption: "Beat the last visit or lose a life and set a new target.",
  },
  {
    rulesetVersionKey: "KNOCKOUT_V1",
    gameTypeKey: "KNOCKOUT",
    group: "LAST_ONE_STANDING",
    href: "/games/knockout/setup",
    title: "Knockout",
    caption:
      "Match or beat the target or take a strike. Three or four players.",
  },
  {
    rulesetVersionKey: "KILLER_V1",
    gameTypeKey: "KILLER",
    group: "LAST_ONE_STANDING",
    href: "/games/killer/setup",
    title: "Killer",
    caption: "Hit your double, then hunt theirs.",
  },
  {
    rulesetVersionKey: "FOLLOW_THE_LEADER_V1",
    gameTypeKey: "FOLLOW_THE_LEADER",
    group: "LAST_ONE_STANDING",
    href: "/games/follow-the-leader/setup",
    title: "Follow the Leader",
    caption: "Hit the bed they set, or lose a life.",
  },
  {
    rulesetVersionKey: "STEEPLECHASE_V1",
    gameTypeKey: "STEEPLECHASE",
    group: "LAST_ONE_STANDING",
    href: "/games/steeplechase/setup",
    title: "Steeplechase",
    caption:
      "Race round the board one segment a visit; stall three times and you are out.",
  },
  {
    rulesetVersionKey: "SHOOT_OUT_V1",
    gameTypeKey: "SHOOT_OUT",
    group: "CLAIM_THE_BOARD",
    href: "/games/shoot-out/setup",
    title: "Shoot Out",
    caption: "Close any open number; each hit scores the numbers still open.",
  },
  {
    rulesetVersionKey: "BINGO_DARTS_V1",
    gameTypeKey: "BINGO_DARTS",
    group: "CLAIM_THE_BOARD",
    href: "/games/bingo-darts/setup",
    title: "Bingo Darts",
    caption: "Close the five numbers on your dealt card before anyone else.",
  },
  {
    rulesetVersionKey: "CASTLE_V1",
    gameTypeKey: "CASTLE",
    group: "CLAIM_THE_BOARD",
    href: "/games/castle/setup",
    title: "Castle",
    caption: "Build your castle to 15 bricks. Knock theirs down.",
  },
  {
    rulesetVersionKey: "SCRAM_V1",
    gameTypeKey: "SCRAM",
    group: "CLAIM_THE_BOARD",
    href: "/games/scram/setup",
    title: "Scram",
    caption: "One stops, one scores; then the roles swap on a fresh board.",
  },
  {
    rulesetVersionKey: "SHOVE_HAPENNY_V1",
    gameTypeKey: "SHOVE_HAPENNY",
    group: "CLAIM_THE_BOARD",
    href: "/games/shove-hapenny/setup",
    title: "Shove Ha'penny",
    caption: "Close beds 1 to 9 first; your surplus marks go to your opponent.",
  },
  {
    rulesetVersionKey: "NOUGHTS_AND_CROSSES_V1",
    gameTypeKey: "NOUGHTS_AND_CROSSES",
    group: "CLAIM_THE_BOARD",
    href: "/games/noughts-and-crosses/setup",
    title: "Noughts and Crosses",
    caption: "Claim squares by their exact bed; three in a row wins.",
  },
  {
    rulesetVersionKey: "WARFARE_V1",
    gameTypeKey: "WARFARE",
    group: "CLAIM_THE_BOARD",
    href: "/games/warfare/setup",
    title: "Warfare",
    caption: "Two armies of ten numbers: take theirs, spare your own.",
  },
  {
    rulesetVersionKey: "PRISONER_V1",
    gameTypeKey: "PRISONER",
    group: "CLAIM_THE_BOARD",
    href: "/games/prisoner/setup",
    title: "Prisoner",
    caption: "Hit your number. Lose darts to the prison.",
  },
  {
    rulesetVersionKey: "MULLIGAN_V1",
    gameTypeKey: "MULLIGAN",
    group: "CLAIM_THE_BOARD",
    href: "/games/mulligan/setup",
    title: "Mulligan",
    caption: "Three trebles on each of six numbers in order, then the bull.",
  },
  {
    rulesetVersionKey: "BATTLESHIP_DARTS_V1",
    gameTypeKey: "BATTLESHIP_DARTS",
    group: "CLAIM_THE_BOARD",
    href: "/games/battleship-darts/setup",
    title: "Battleship Darts",
    caption: "Hunt a paper fleet hidden on the board.",
  },
  {
    rulesetVersionKey: "ENGLISH_CRICKET_V1",
    gameTypeKey: "ENGLISH_CRICKET",
    group: "SPORTS_NIGHT",
    href: "/games/english-cricket/setup",
    title: "English Cricket",
    caption: "Bat for runs over 40, bowl at the bull for wickets.",
  },
  {
    rulesetVersionKey: "HARE_AND_HOUNDS_V1",
    gameTypeKey: "HARE_AND_HOUNDS",
    group: "SPORTS_NIGHT",
    href: "/games/hare-and-hounds/setup",
    title: "Hare and Hounds",
    caption:
      "Chase round the board: lap it as the Hare, catch it as the Hound.",
  },
  {
    rulesetVersionKey: "GOLF_DARTS_V1",
    gameTypeKey: "GOLF_DARTS",
    group: "SPORTS_NIGHT",
    href: "/games/golf-darts/setup",
    title: "Golf Darts",
    caption: "Nine holes, last dart counts. Lowest strokes wins.",
  },
  {
    rulesetVersionKey: "DOLF_V1",
    gameTypeKey: "DOLF",
    group: "SPORTS_NIGHT",
    href: "/games/dolf/setup",
    title: "DOLF",
    caption: "Twenty holes against par. Eagles, birdies, lowest total wins.",
  },
  {
    rulesetVersionKey: "BOWLING_DARTS_V1",
    gameTypeKey: "BOWLING_DARTS",
    group: "SPORTS_NIGHT",
    href: "/games/bowling-darts/setup",
    title: "Bowling Darts",
    caption: "Ten frames in one alley number. Strikes, spares, highest total.",
  },
  {
    rulesetVersionKey: "FOOTBALL_DARTS_V1",
    gameTypeKey: "FOOTBALL_DARTS",
    group: "SPORTS_NIGHT",
    href: "/games/football-darts/setup",
    title: "Football Darts",
    caption: "Win the ball with the bull, score with doubles; first to 10.",
  },
  {
    rulesetVersionKey: "TENNIS_DARTS_V1",
    gameTypeKey: "TENNIS_DARTS",
    group: "SPORTS_NIGHT",
    href: "/games/tennis-darts/setup",
    title: "Tennis Darts",
    caption: "Serve a total, beat it on return; games, sets and tiebreaks.",
  },
  {
    rulesetVersionKey: "ACES_V1",
    gameTypeKey: "ACES",
    group: "SPORTS_NIGHT",
    href: "/games/aces/setup",
    title: "Aces",
    caption: "Ace on a double or bull, reach the half, every dart counts.",
  },
  {
    rulesetVersionKey: "BOWLS_DARTS_V1",
    gameTypeKey: "BOWLS_DARTS",
    group: "SPORTS_NIGHT",
    href: "/games/bowls-darts/setup",
    title: "Bowls Darts",
    caption: "Land closest to the jack number; first to 21 wins.",
  },
  {
    rulesetVersionKey: "LAWN_DARTS_V1",
    gameTypeKey: "LAWN_DARTS",
    group: "SPORTS_NIGHT",
    href: "/games/lawn-darts/setup",
    title: "Lawn Darts",
    caption: "Ringers in the bull cancel out; land exactly on 21.",
  },
  {
    rulesetVersionKey: "SNOOKER_DARTS_V1",
    gameTypeKey: "SNOOKER_DARTS",
    group: "SPORTS_NIGHT",
    href: "/games/snooker-darts/setup",
    title: "Snooker Darts",
    caption: "Pot a red, call a colour; a miss pays your rival.",
  },
];

/**
 * Which game cards to show for a capture mode. A game with an active session
 * is always shown, whatever the mode: that session snapshotted its own modes
 * at start and is unaffected by a later preference change, but hiding its
 * card would strand it — the recovery flow is reachable only from here.
 *
 * Filtering on `supportsCaptureMode` rather than the exact declared pair is
 * deliberate: the app's mode picker only ever sets one of two canonical
 * pairs (`RECREATIONAL`+`QUICK_SCORE`, `ANALYTICS`+`VISUAL_BOARD`), never a
 * ruleset-specific input mode like `DETAILED_DARTS`. A ruleset that pairs
 * `RECREATIONAL` with `DETAILED_DARTS` instead of `QUICK_SCORE` (`BOBS27_V1`)
 * would otherwise never show a card under `RECREATIONAL`, even though
 * `resolveSessionModePair` already starts it correctly under that capture
 * mode via its own-first-pair fallback. Exact-pair enforcement stays in
 * `supportsMode` (session creation, `session.service.ts`) — this function
 * only governs whether a card renders.
 *
 * Filtering on capability rather than on the engine registry is deliberate.
 * The registry is populated by `*.engine.module.ts` import side effects, and
 * this page imports no engine, so a registry-backed filter would hide every
 * card on the one page that never loads an engine.
 */
export function visibleGames(
  captureModeKey: string,
  activeRulesetKey: RulesetVersionKey | null,
): readonly GameCardDescriptor[] {
  return GAME_CARDS.filter(
    (game) =>
      supportsCaptureMode(game.rulesetVersionKey, captureModeKey) ||
      game.rulesetVersionKey === activeRulesetKey,
  );
}

/** The games page's two sections, in display order: who has to be at the board. */
const GAME_SECTIONS: readonly {
  key: GameSectionKey;
  title: string;
  caption: string;
}[] = [
  {
    key: "SOLO_OR_VERSUS",
    title: "Solo or versus",
    caption: "Play alone, against a guest or DartBot",
  },
  {
    key: "GROUP",
    title: "2+ players",
    caption: "Needs at least two people at the board",
  },
];

/** The games page's groups, in display order, each under its section. */
export const GAME_GROUPS: readonly {
  key: GameGroupKey;
  title: string;
  section: GameSectionKey;
}[] = [
  { key: "MATCH", title: "MATCH", section: "SOLO_OR_VERSUS" },
  { key: "PRACTICE", title: "PRACTICE", section: "SOLO_OR_VERSUS" },
  { key: "CLASSICS", title: "CLASSICS", section: "SOLO_OR_VERSUS" },
  { key: "SCORE_RACES", title: "SCORE RACES", section: "GROUP" },
  { key: "LAST_ONE_STANDING", title: "LAST ONE STANDING", section: "GROUP" },
  { key: "CLAIM_THE_BOARD", title: "CLAIM THE BOARD", section: "GROUP" },
  { key: "SPORTS_NIGHT", title: "SPORTS NIGHT", section: "GROUP" },
];

/** `cards` bucketed by `GAME_GROUPS` order, keeping card order; empty groups dropped. */
export function groupedGames(
  cards: readonly GameCardDescriptor[] = GAME_CARDS,
): {
  key: GameGroupKey;
  title: string;
  section: GameSectionKey;
  games: GameCardDescriptor[];
}[] {
  return GAME_GROUPS.map((group) => ({
    ...group,
    games: cards.filter((card) => card.group === group.key),
  })).filter((group) => group.games.length > 0);
}

/** `groupedGames(cards)` under `GAME_SECTIONS`; empty sections dropped. */
export function sectionedGames(
  cards: readonly GameCardDescriptor[] = GAME_CARDS,
): {
  key: GameSectionKey;
  title: string;
  caption: string;
  groups: ReturnType<typeof groupedGames>;
}[] {
  const groups = groupedGames(cards);
  return GAME_SECTIONS.map((section) => ({
    ...section,
    groups: groups.filter((group) => group.section === section.key),
  })).filter((section) => section.groups.length > 0);
}

/**
 * The ruleset versions a card's setup can start: its own, plus every version
 * of its game type that no other card claims (Cricket's card is `CRICKET_V1`,
 * and its setup starts `CRICKET_V2` once a guest or DartBot is seated).
 */
function cardRulesets(
  card: GameCardDescriptor,
  cards: readonly GameCardDescriptor[],
): RulesetVersionKey[] {
  const claimed = new Set(cards.map((other) => other.rulesetVersionKey));
  const siblings = (
    Object.keys(GAME_TYPE_BY_RULESET) as RulesetVersionKey[]
  ).filter(
    (key) =>
      GAME_TYPE_BY_RULESET[key] ===
        GAME_TYPE_BY_RULESET[card.rulesetVersionKey] && !claimed.has(key),
  );
  return [card.rulesetVersionKey, ...siblings];
}

/**
 * Cards without a DartBot pill whose game shows three catalog tags. In a
 * narrow column those pills take two lines, so the row keeps that room while
 * the tags load. The test holds this against the catalog tag seed.
 */
export const THREE_TAG_CARDS: ReadonlySet<RulesetVersionKey> =
  new Set<RulesetVersionKey>([
    "AROUND_THE_CLOCK_V3",
    "OVERS_V1",
    "HIGH_AND_LOW_V1",
    "KNOCKOUT_V1",
    "FOLLOW_THE_LEADER_V1",
    "STEEPLECHASE_V1",
    "WARFARE_V1",
    "PRISONER_V1",
    "GOLF_DARTS_V1",
    "DOLF_V1",
    "SNOOKER_DARTS_V1",
  ]);

/** How many seats a card's setup can create, from the session seat limits (`SEAT_FLOORS`/`SEAT_CAPS`), not the catalog Format tags. */
export function cardPlayers(
  card: GameCardDescriptor,
  cards: readonly GameCardDescriptor[] = GAME_CARDS,
): PlayerRange {
  const keys = cardRulesets(card, cards);
  return {
    min: Math.min(...keys.map((key) => SEAT_FLOORS[key] ?? 1)),
    max: Math.max(...keys.map((key) => SEAT_CAPS[key] ?? 1)),
    dartbot: keys.some((key) => supportsDartbot(key)),
  };
}

/** The Players pill text: "Solo only", "2 players", "1–4 players". */
export function playersLabel(range: PlayerRange): string {
  if (range.max === 1) return "Solo only";
  if (range.min === range.max) return `${range.max} players`;
  return `${range.min}–${range.max} players`;
}

/** The section a card belongs in: one seat is enough, or two or more are needed. */
export function sectionOf(range: PlayerRange): GameSectionKey {
  return range.min === 1 ? "SOLO_OR_VERSUS" : "GROUP";
}

/** The first card of each game type: a preset card of an existing game (Nine Lives) is not a game of its own for pickers and titles. */
export function primaryCards(
  cards: readonly GameCardDescriptor[] = GAME_CARDS,
): GameCardDescriptor[] {
  const seen = new Set<string>();
  return cards.filter((card) => {
    if (seen.has(card.gameTypeKey)) return false;
    seen.add(card.gameTypeKey);
    return true;
  });
}

/**
 * The card a session's ruleset resumes through: its own, else its game type's
 * first card (`501_V1` resumes through the 501 card, `SHANGHAI_V2` through
 * Shanghai's).
 */
export function cardForRuleset(
  cards: readonly GameCardDescriptor[],
  rulesetVersionKey: string | null,
): GameCardDescriptor | undefined {
  const own = cards.find(
    (game) => game.rulesetVersionKey === rulesetVersionKey,
  );
  if (own || rulesetVersionKey === null) return own;
  const gameTypeKey =
    GAME_TYPE_BY_RULESET[rulesetVersionKey as RulesetVersionKey];
  return primaryCards(cards).find((game) => game.gameTypeKey === gameTypeKey);
}
