import {
  openVisitLabel,
  seatLabelReadouts,
  visitAverageLabel,
} from "@lib/game/play-screen.data";
import type { PlacedSeatResult, SeatLabelReadouts, Standing } from "@lib/types";
import type { SeatState } from "@modules/types";

/** A folded seat in a last-seat-standing game (Knockout, High and Low). */
type PlacedSeat = SeatState & {
  total: number;
  visits: number;
  highest: number;
  out: boolean;
  outPlace: number | null;
};

/** What the shared readouts read: the folded state, the stored results and the seat names. */
type LastStandingContext = {
  state(): {
    round: number;
    target: number | null;
    seats: { out: boolean }[];
  } | null;
  resultsSnapshot: { seats: PlacedSeatResult[] } | null;
  $store: { game: { seats: readonly { displayName: string }[] } };
  playAgain(): unknown;
};

/** A finishing place as an ordinal (`1st`, `2nd`, `3rd`, `4th`); the seat still in is 1st. */
export function placeOrdinal(outPlace: number | null): string {
  const place = outPlace ?? 1;
  return `${place}${["st", "nd", "rd"][place - 1] ?? "th"}`;
}

/**
 * Stored result rows named and placed in `rank`'s order (Mulligan,
 * Steeplechase): only seats still in that `level` calls equal share a place;
 * `names` follow the stored seat order. The caller decides the winner.
 */
export function rankedStandings<R extends { status: string }>(
  rows: readonly R[],
  names: readonly string[],
  rank: (named: (R & { name: string })[]) => (R & { name: string })[],
  level: (a: R, b: R) => boolean,
): (R & { name: string; place: string })[] {
  const ranked = rank(
    rows.map((row, index) => ({ ...row, name: names[index] ?? "" })),
  );
  const shares = (a: R, b: R) =>
    a.status === "IN_PROGRESS" && b.status === "IN_PROGRESS" && level(a, b);
  return ranked.map((row) => ({
    ...row,
    place: placeOrdinal(
      ranked.findIndex((other) => other === row || shares(other, row)) + 1,
    ),
  }));
}

/**
 * Stored result rows as standings, highest `score` first: equal scores share
 * a place (`1st`, `1st`, `3rd`) and a shared first place has no winner;
 * `names` follow the stored seat order (Blackjack Darts, Bingo Darts).
 */
export function scoredStandings<R>(
  rows: readonly R[],
  names: readonly string[],
  score: (row: R) => number,
): Standing<R & { place: string }>[] {
  const ranked = rows
    .map((row, index) => ({ ...row, name: names[index] ?? "" }))
    .sort((a, b) => score(b) - score(a));
  const top = ranked.length > 0 ? score(ranked[0]) : null;
  const tied = ranked.filter((row) => score(row) === top).length > 1;
  return ranked.map((row) => {
    const place = ranked.findIndex((other) => score(other) === score(row)) + 1;
    return { ...row, place: placeOrdinal(place), winner: place === 1 && !tied };
  });
}

/** `scoredStandings` by each row's `total` (Shoot Out, Scram). */
export function totalStandings<R extends { total: number }>(
  rows: readonly R[],
  names: readonly string[],
): Standing<R & { place: string }>[] {
  return scoredStandings(rows, names, (row) => row.total);
}

/** One folded seat's stored result row without the game's own tally. */
export function placedSeatResult(seat: PlacedSeat): PlacedSeatResult {
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    place: placeOrdinal(seat.outPlace),
    visits: seat.visits,
    average: visitAverageLabel(seat),
    highest: seat.highest,
  };
}

/**
 * The readouts every last-seat-standing keypad game shares: the round
 * subtitle, the shared target, Play Again in the same seat order and the
 * final standings.
 */
export const lastStandingReadouts = {
  /** Play-header subtitle: `Round 3 · 3 left`; blank before config loads. */
  subtitle(this: LastStandingContext): string {
    const state = this.state();
    if (!state) return "";
    const left = state.seats.filter((seat) => !seat.out).length;
    return `Round ${state.round} · ${left} left`;
  },

  /** The shared target (`—` before the opening visit). */
  targetLabel(this: LastStandingContext): string {
    const target = this.state()?.target ?? null;
    return target === null ? "—" : String(target);
  },

  /** Play Again keeps the seat order: no starter step. */
  requestPlayAgain(this: LastStandingContext) {
    return this.playAgain();
  },

  /** Final standings, winner first then reverse order out, with each seat's display name; empty before results. */
  standings<R extends PlacedSeatResult>(
    this: LastStandingContext & { resultsSnapshot: { seats: R[] } | null },
  ): Standing<R>[] {
    const seats = this.resultsSnapshot?.seats ?? [];
    return seats
      .map((row, index) => ({
        ...row,
        name: this.$store.game.seats[index]?.displayName ?? "",
        winner: row.place === "1st",
      }))
      .sort((a, b) => a.place.localeCompare(b.place)) as Standing<R>[];
  },
};

/** A placed seat as the seat labels read it. */
type LabelledSeat = {
  participantRef: string;
  lastVisitTotal: number | null;
  out: boolean;
  dartsInVisit: number;
  openTotal: number;
};

/**
 * The seat labels every last-seat-standing keypad game shows: `score` (the
 * last visit total, `—` before one), the game's tally under `tallyKey`
 * (`Out` once out), `last` (how the last visit went) and `visit` (the open
 * board visit's sum).
 */
export function lastStandingSeatLabels<
  C extends {
    state(): {
      activeParticipantRef: string;
      seats: readonly S[];
    } | null;
  },
  S extends LabelledSeat,
  T extends string,
>(
  tallyKey: T,
  tally: (seat: S, context: C) => string,
  result: (seat: S) => string,
): SeatLabelReadouts<C, "score" | T | "last" | "visit"> {
  const readers = {
    score: (seat: S) =>
      seat.lastVisitTotal === null ? "—" : String(seat.lastVisitTotal),
    [tallyKey]: (seat: S, context: C) =>
      seat.out ? "Out" : tally(seat, context),
    last: result,
    visit: openVisitLabel,
  } as Record<"score" | T | "last" | "visit", (seat: S, context: C) => string>;
  return seatLabelReadouts<C, S, "score" | T | "last" | "visit">(readers);
}
