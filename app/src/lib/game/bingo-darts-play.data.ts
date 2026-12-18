import { seatLabelReadouts } from "@lib/game/play-screen.data";
import {
  seatRaceBoardPlay,
  storeFoldedState,
  storedStandings,
} from "@lib/game/seat-race-play";
import {
  bingoDartsSeatResult,
  bingoDartsStandings,
} from "@lib/game/bingo-darts-seats";
import type { BingoDartsSeatState } from "@modules/types";
import type {
  BingoDartsPlayContext,
  GamePreviewSegment,
  MulliganLadderCell,
} from "./types";
import { playPreviewSegments } from "@lib/game/play-lifecycle";
import { activeSeatState } from "@modules/game/seat-state.module";
import { effectiveMarks } from "@modules/game/marks-close.module";
import {
  BINGO_CARD_SIZE,
  BingoDartsEngine,
  bingoMarkedDarts,
  closedCount,
  foldBingoDartsState,
} from "@modules/game/bingo-darts.engine.module";

function throwerOf(context: BingoDartsPlayContext): BingoDartsSeatState | null {
  const state = context.state();
  return state ? activeSeatState(state) : null;
}

/** One card cell: closed at three marks, otherwise open with the marks it has. */
function cardCell(
  seat: BingoDartsSeatState,
  index: number,
): MulliganLadderCell {
  const marks = seat.marks[index];
  return {
    label: String(seat.card[index]),
    state: marks === 3 ? "closed" : marks > 0 ? "current" : "ahead",
    marks,
  };
}

/** `bingoDartsPlay`'s readouts; each reads its instance through `this`. */
const bingoDartsPlayReadouts = {
  state: storeFoldedState(foldBingoDartsState),

  /** Play-header subtitle: the card size and the closing rule. */
  subtitle(this: BingoDartsPlayContext): string {
    return this.state() ? `${BINGO_CARD_SIZE} numbers · any order` : "";
  },

  /** The thrower's numbers closed of five over the card bar; blank before the state folds. */
  cardLabel(this: BingoDartsPlayContext): string {
    const seat = throwerOf(this);
    return seat ? `${closedCount(seat)}/${BINGO_CARD_SIZE}` : "";
  },

  /** Whose card the bar shows and what is left: `Sam's card · 3 to close`. */
  cardCaption(this: BingoDartsPlayContext): string {
    const seat = throwerOf(this);
    if (!seat) return "";
    const name =
      this.$store.game.seats.find(
        (each) => each.participantRef === seat.participantRef,
      )?.displayName ?? "";
    return `${name}'s card · ${BINGO_CARD_SIZE - closedCount(seat)} to close`;
  },

  /** The thrower's five numbers, each closed, marked or untouched with its mark pips; five loading cells before the state folds. */
  card(this: BingoDartsPlayContext): MulliganLadderCell[] {
    const seat = throwerOf(this);
    return Array.from({ length: BINGO_CARD_SIZE }, (_, index) =>
      seat
        ? cardCell(seat, index)
        : { label: "", state: "loading" as const, marks: 0 },
    );
  },

  /** Each seat's numbers closed (`2/5`), marks that counted (`8/15`) and darts thrown. */
  ...seatLabelReadouts<
    BingoDartsPlayContext,
    BingoDartsSeatState,
    "closed" | "marks" | "darts"
  >({
    closed: (seat) => `${closedCount(seat)}/${BINGO_CARD_SIZE}`,
    marks: (seat) => `${effectiveMarks(seat)}/${BINGO_CARD_SIZE * 3}`,
    darts: (seat) => String(seat.dartsThrown),
  }),

  /** The open (or last) visit's darts: a dart that added marks is a hit, judged from the thrower's card before the visit. */
  previewSegments(this: BingoDartsPlayContext): GamePreviewSegment[] {
    const { turns, stages, configSnapshot } = this.$store.game;
    const last = turns.at(-1);
    const before =
      last && configSnapshot
        ? foldBingoDartsState(
            { stages, turns: turns.slice(0, -1) },
            configSnapshot,
          ).seats.find((seat) => seat.participantRef === last.participantRef)
        : undefined;
    const marked = before && last ? bingoMarkedDarts(before, last.darts) : [];
    return playPreviewSegments(turns, this.hiddenTurnKey, (_dart, index) =>
      marked[index] ? "hit" : "miss",
    );
  },

  /** Final standings, furthest first; empty before results. */
  standings: storedStandings(bingoDartsStandings),
};

/** The play-page wiring: Bingo Darts' ruleset, engine and stored result rows. */
const BINGO_DARTS_PLAY = {
  gameTypeKey: "BINGO_DARTS",
  rulesetVersionKey: "BINGO_DARTS_V1",
  isEngine: (engine: unknown): engine is BingoDartsEngine =>
    engine instanceof BingoDartsEngine,
  seatResult: bingoDartsSeatResult,
} as const;

export const bingoDartsPlay = () =>
  seatRaceBoardPlay(BINGO_DARTS_PLAY, bingoDartsPlayReadouts);
