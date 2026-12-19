import { seatLabelReadouts } from "@lib/game/play-screen.data";
import { playPreviewSegments } from "@lib/game/play-lifecycle";
import {
  seatRaceBoardPlay,
  storeFoldedState,
  storedStandings,
} from "@lib/game/seat-race-play";
import {
  tennisDartsSeatResult,
  tennisDartsStandings,
} from "@lib/game/tennis-darts-seats";
import {
  TENNIS_HALVES,
  TennisDartsEngine,
  foldTennisDartsState,
  halfValue,
  isAce,
} from "@modules/game/tennis-darts.engine.module";
import type { TennisDartsSeatState, TennisDartsState } from "@modules/types";
import type { GamePreviewSegment, TennisDartsPlayContext } from "./types";

const GAME_CALLS = ["Love", "15", "30", "40"];

/** A seat's call in the current game (`tennis-darts.md` §Game): Love to 40, Ad for the seat a point clear at deuce; in a tiebreak, plain points. */
export function pointCall(state: TennisDartsState, at: number): string {
  const own = state.seats[at].points;
  if (state.tiebreak) return String(own);
  const other = state.seats[1 - at].points;
  if (own >= 3 && other >= 3) return own > other ? "Ad" : "40";
  return GAME_CALLS[own] ?? "40";
}

/** Deuce or Advantage <name> in a game past 40–40; blank otherwise and in a tiebreak. */
function deuceNote(state: TennisDartsState, names: string[]): string {
  const [first, second] = state.seats.map((seat) => seat.points);
  if (state.tiebreak || first < 3 || second < 3) return "";
  if (first === second) return " · Deuce";
  return ` · Advantage ${names[first > second ? 0 : 1]}`;
}

function seatNames(ctx: TennisDartsPlayContext, state: TennisDartsState) {
  return state.seats.map(
    (seat) =>
      ctx.$store.game.seats.find(
        (each) => each.participantRef === seat.participantRef,
      )?.displayName ?? "",
  );
}

/** `tennisDartsPlay`'s readouts; each reads its instance through `this`. */
const tennisDartsPlayReadouts = {
  state: storeFoldedState(foldTennisDartsState),

  /** Play-header subtitle: the set (of how many) and its games, or the tiebreak; the match result once over; blank before the state folds. */
  subtitle(this: TennisDartsPlayContext): string {
    const state = this.state();
    if (!state) return "";
    const sets = state.seats.map((seat) => seat.sets).join("–");
    if (state.status === "COMPLETE") return `Match · sets ${sets}`;
    const of = state.setsToWin > 1 ? ` of ${state.setsToWin * 2 - 1}` : "";
    const games = state.tiebreak
      ? "Tiebreak"
      : `Games ${state.seats.map((seat) => seat.games).join("–")}`;
    return `Set ${state.setNumber}${of} · ${games}`;
  },

  /** Half bar value: the half in play (`Left`). */
  halfLabel(this: TennisDartsPlayContext): string {
    const state = this.state();
    if (!state) return "";
    return state.half === "LEFT" ? "Left" : "Right";
  },

  /** The numbers of the half in play, board order. */
  halfNumbers(this: TennisDartsPlayContext): readonly number[] {
    return TENNIS_HALVES[this.state()?.half ?? "LEFT"];
  },

  /** Half bar caption: who serves (with Deuce or Advantage), or the total the receiver has to beat. */
  pointCaption(this: TennisDartsPlayContext): string {
    const state = this.state();
    if (!state || state.status === "COMPLETE") return "";
    const names = seatNames(this, state);
    if (state.phase === "RETURN")
      return `${names[1 - state.server]} to beat ${state.serverTotal ?? 0}`;
    return `${names[state.server]} serves${deuceNote(state, names)}`;
  },

  /** The open (or last) visit's darts: a dart scoring in its half, or the server's one-dart Ace, is a hit. */
  previewSegments(this: TennisDartsPlayContext): GamePreviewSegment[] {
    const half = this.state()?.visitHalf ?? "LEFT";
    const turn = this.$store.game.turns.at(-1);
    const aced = turn?.darts.length === 1 && turn.completedAt !== null;
    return playPreviewSegments(
      this.$store.game.turns,
      this.hiddenTurnKey,
      (dart) =>
        halfValue(dart, half) > 0 || (aced && isAce(dart)) ? "hit" : "miss",
    );
  },

  /** Each seat's call in the game, games and sets won, and its visit total in the current point. */
  ...seatLabelReadouts<
    TennisDartsPlayContext,
    TennisDartsSeatState,
    "point" | "games" | "sets" | "visit"
  >({
    point: (seat, context) => {
      const state = context.state() as TennisDartsState;
      return pointCall(
        state,
        state.seats.findIndex(
          (each) => each.participantRef === seat.participantRef,
        ),
      );
    },
    games: (seat) => String(seat.games),
    sets: (seat) => String(seat.sets),
    visit: (seat) => (seat.visitTotal === null ? "–" : String(seat.visitTotal)),
  }),

  /** Final standings, the match winner first; empty before results. */
  standings: storedStandings(tennisDartsStandings),
};

/** Tennis Darts play page. */
export function tennisDartsPlay() {
  return seatRaceBoardPlay(
    {
      gameTypeKey: "TENNIS_DARTS",
      rulesetVersionKey: "TENNIS_DARTS_V1",
      isEngine: (engine): engine is TennisDartsEngine =>
        engine instanceof TennisDartsEngine,
      seatResult: tennisDartsSeatResult,
    },
    tennisDartsPlayReadouts,
  );
}
