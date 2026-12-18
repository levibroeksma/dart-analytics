import { placeOrdinal } from "@lib/game/last-standing-play";
import {
  BINGO_CARD_SIZE,
  closedCount,
} from "@modules/game/bingo-darts.engine.module";
import { effectiveMarks } from "@modules/game/marks-close.module";
import type { BingoDartsSeatResult, BingoDartsStanding } from "@lib/types";
import type { BingoDartsSeatState } from "@modules/types";

/** Guests Bingo Darts seats beside the owner: one to three (two to four seats, `bingo-darts.md` §Config & presets). */
export const BINGO_DARTS_MIN_GUESTS = 1;
export const BINGO_DARTS_MAX_GUESTS = 3;

/** Marks that close a whole card: three on each number. */
const CARD_MARKS = BINGO_CARD_SIZE * 3;

/**
 * Deals one card per seat: five numbers each from 1–20, no number on two
 * cards, each card in ascending order. `random` returns [0, 1).
 */
export function dealBingoCards(
  seatCount: number,
  random: () => number = Math.random,
): number[][] {
  const pool = Array.from({ length: 20 }, (_, index) => index + 1);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return Array.from({ length: seatCount }, (_, seat) =>
    pool
      .slice(seat * BINGO_CARD_SIZE, (seat + 1) * BINGO_CARD_SIZE)
      .sort((a, b) => a - b),
  );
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
  };
}

/** How far a result row got: the card cleared first, then numbers closed, then marks. */
const progress = (row: BingoDartsSeatResult) =>
  (row.status === "COMPLETE" ? CARD_MARKS + 1 : 0) +
  row.closed * (CARD_MARKS + 1) +
  row.marks;

/**
 * Stored result rows as standings, furthest first: the seat that cleared its
 * card wins; the rest by numbers closed, then marks, equal progress sharing a
 * place. `names` follow the stored seat order.
 */
export function bingoDartsStandings(
  rows: readonly BingoDartsSeatResult[],
  names: readonly string[],
): BingoDartsStanding[] {
  const ranked = rows
    .map((row, index) => ({ ...row, name: names[index] ?? "" }))
    .sort((a, b) => progress(b) - progress(a));
  return ranked.map((row) => ({
    ...row,
    place: placeOrdinal(
      ranked.findIndex((other) => progress(other) === progress(row)) + 1,
    ),
    closedLabel: `${row.closed}/${BINGO_CARD_SIZE}`,
    marksLabel: `${row.marks}/${CARD_MARKS}`,
    winner: row.status === "COMPLETE",
  }));
}
