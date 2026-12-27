import { seatLabelReadouts } from "@lib/game/play-screen.data";
import {
  seatJudgedPreview,
  seatRaceBoardPlay,
  storeFoldedState,
  storedStandings,
  throwerMarksBar,
} from "@lib/game/seat-race-play";
import {
  bingoDartsSeatResult,
  bingoDartsStandings,
} from "@lib/game/bingo-darts-seats";
import type { BingoDartsSnapshot, Seated } from "@lib/types";
import { BINGO_CARD_SIZE_MIN } from "@lib/game/rulesets/types";
import type { BingoDartsSeatState } from "@modules/types";
import type { BingoDartsPlayContext } from "./types";
import {
  MARKS_TO_CLOSE,
  effectiveMarks,
} from "@modules/game/marks-close.module";
import {
  BingoDartsEngine,
  bingoDartsRulesOf,
  bingoMarkedDarts,
  closedCount,
  foldBingoDartsState,
} from "@modules/game/bingo-darts.engine.module";

const cardBar = throwerMarksBar<BingoDartsSeatState>({
  loading: BINGO_CARD_SIZE_MIN,
  what: "card",
  closed: closedCount,
  cellLabel: (seat, index) => String(seat.card[index]),
});

/** `bingoDartsPlay`'s readouts; each reads its instance through `this`. */
const bingoDartsPlayReadouts = {
  state: storeFoldedState(foldBingoDartsState),

  /** Play-header subtitle: the card size and the closing rule. */
  subtitle(this: BingoDartsPlayContext): string {
    const config = this.$store.game.configSnapshot;
    if (!config) return "";
    const any = bingoDartsRulesOf(config).order === "ANY";
    return `${config.cards[0].length} numbers · ${any ? "any order" : "in card order"}`;
  },

  /** The thrower's numbers closed over the card bar; blank before the state folds. */
  cardLabel: cardBar.targetLabel,

  /** Whose card the bar shows and what is left: `Sam's card · 3 to close`. */
  cardCaption: cardBar.targetCaption,

  /** The thrower's numbers, each closed, marked or untouched with its mark pips; loading cells before the state folds. */
  card: cardBar.ladder,

  /** Each seat's numbers closed (`2/5`), marks that counted (`8/15`) and darts thrown. */
  ...seatLabelReadouts<
    BingoDartsPlayContext,
    BingoDartsSeatState,
    "closed" | "marks" | "darts"
  >({
    closed: (seat) => `${closedCount(seat)}/${seat.card.length}`,
    marks: (seat) =>
      `${effectiveMarks(seat)}/${seat.card.length * MARKS_TO_CLOSE}`,
    darts: (seat) => String(seat.dartsThrown),
  }),

  /** The open (or last) visit's darts: a dart that added marks is a hit, judged from the thrower's card before the visit. */
  previewSegments: seatJudgedPreview(foldBingoDartsState, bingoMarkedDarts),

  /** Final standings, furthest first; empty before results. */
  standings: storedStandings(bingoDartsStandings),
};

/** The play-page wiring: Bingo Darts' ruleset, engine and stored result rows. */
const BINGO_DARTS_PLAY = {
  gameTypeKey: "BINGO_DARTS",
  rulesetVersionKey: "BINGO_DARTS_V1",
  settingsVersionKey: "BINGO_DARTS_V2",
  isEngine: (engine: unknown): engine is BingoDartsEngine =>
    engine instanceof BingoDartsEngine,
  seatResult: bingoDartsSeatResult,
  wire: (prior: Seated<BingoDartsSnapshot>) => ({ cards: prior.cards }),
} as const;

export const bingoDartsPlay = () =>
  seatRaceBoardPlay(BINGO_DARTS_PLAY, bingoDartsPlayReadouts);
