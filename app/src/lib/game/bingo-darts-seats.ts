import { scoredStandings } from "@lib/game/last-standing-play";
import { closedCount } from "@modules/game/bingo-darts.engine.module";
import {
  MARKS_TO_CLOSE,
  effectiveMarks,
} from "@modules/game/marks-close.module";
import { BINGO_CARD_SIZE_MAX } from "@lib/game/rulesets/types";
import type {
  BingoDartsSeatResult,
  BingoDartsSetupContext,
  BingoDartsStanding,
} from "@lib/types";
import type { BingoDartsSeatState } from "@modules/types";

/** Guests Bingo Darts seats beside the owner: one to three (two to four seats, `bingo-darts.md` §Config & presets). */
export const BINGO_DARTS_MIN_GUESTS = 1;
export const BINGO_DARTS_MAX_GUESTS = 3;

/** The board numbers a card is dealt from: 1–20. */
const NUMBERS_ON_BOARD = 20;

/** The most numbers each card can hold with `seatCount` seats: what 1–20 can give every seat when the cards differ, the largest card when they are the same. */
export function bingoCardLimit(
  seatCount: number,
  deal: BingoDartsSetupContext["cardDeal"],
): number {
  return deal === "SAME"
    ? BINGO_CARD_SIZE_MAX
    : Math.min(BINGO_CARD_SIZE_MAX, Math.floor(NUMBERS_ON_BOARD / seatCount));
}

/**
 * Deals one card of `size` numbers per seat from 1–20, in the order drawn:
 * with `DIFFERENT` no number is on two cards, with `SAME` every seat gets the
 * same card. `random` returns [0, 1).
 */
export function dealBingoCards(
  seatCount: number,
  { size, deal }: { size: number; deal: BingoDartsSetupContext["cardDeal"] },
  random: () => number = Math.random,
): number[][] {
  const pool = Array.from({ length: NUMBERS_ON_BOARD }, (_, i) => i + 1);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return Array.from({ length: seatCount }, (_, seat) => {
    const from = deal === "SAME" ? 0 : seat * size;
    return pool.slice(from, from + size);
  });
}

/** Projects one folded Bingo Darts seat to its stored result row. */
export function bingoDartsSeatResult(
  seat: BingoDartsSeatState,
): BingoDartsSeatResult {
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    closed: closedCount(seat),
    marks: effectiveMarks(seat),
    darts: seat.dartsThrown,
    status: seat.status,
    size: seat.card.length,
  };
}

/** How far a result row got: the card cleared first, then numbers closed, then marks. */
const progress = (row: BingoDartsSeatResult) => {
  const all = row.size * MARKS_TO_CLOSE + 1;
  return (row.status === "COMPLETE" ? all : 0) + row.closed * all + row.marks;
};

/**
 * Stored result rows as standings, furthest first: the seat that cleared its
 * card wins; the rest by numbers closed, then marks, equal progress sharing a
 * place. `names` follow the stored seat order.
 */
export function bingoDartsStandings(
  rows: readonly BingoDartsSeatResult[],
  names: readonly string[],
): BingoDartsStanding[] {
  return scoredStandings(rows, names, progress).map((row) => ({
    ...row,
    closedLabel: `${row.closed}/${row.size}`,
    marksLabel: `${row.marks}/${row.size * MARKS_TO_CLOSE}`,
    winner: row.status === "COMPLETE",
  }));
}
