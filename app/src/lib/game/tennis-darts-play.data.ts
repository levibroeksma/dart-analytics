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
  TennisDartsEngine,
  foldTennisDartsState,
  halfValue,
  isAce,
} from "@modules/game/tennis-darts.engine.module";
import { TENNIS_HALVES } from "@modules/game/tennis-match.module";
import type {
  RulesetVersionKey,
  Seated,
  TennisDartsSnapshot,
} from "@lib/types";
import type { AcesEngine } from "@modules/game/aces.engine.module";
import type {
  DartObservation,
  TennisDartsSeatState,
  TennisDartsState,
  TennisHalf,
} from "@modules/types";

type Dart = Pick<DartObservation, "hitTargetNumber" | "hitZoneKey">;
import type { GamePreviewSegment, TennisDartsPlayContext } from "./types";

const GAME_CALLS = ["Love", "15", "30", "40"];

/** A seat's call in the current game (`tennis-darts.md` §Game): Love to 40, Ad for the seat a point clear at deuce; in a tiebreak, plain points. */
function pointCall(state: TennisDartsState, at: number): string {
  const own = state.seats[at].points;
  if (state.tiebreak) return String(own);
  const other = state.seats[1 - at].points;
  if (own >= 3 && other >= 3) return own > other ? "Ad" : "40";
  return GAME_CALLS[own] ?? "40";
}

/** Deuce or Ad <name> in a game past 40–40; `Serving` otherwise and in a tiebreak. */
function serveNote(state: TennisDartsState, names: string[]): string {
  const [first, second] = state.seats.map((seat) => seat.points);
  if (state.tiebreak || first < 3 || second < 3) return "Serving";
  if (first === second) return "Deuce";
  return `Ad ${names[first > second ? 0 : 1]}`;
}

function seatNames(ctx: TennisDartsPlayContext, state: TennisDartsState) {
  return state.seats.map(
    (seat) =>
      ctx.$store.game.seats.find(
        (each) => each.participantRef === seat.participantRef,
      )?.displayName ?? "",
  );
}

/** The tennis match readouts both games share; each reads its instance through `this`. */
const tennisMatchReadouts = {
  /** Play-header subtitle: the set (of how many) and its games, or the tiebreak; the match result once over; blank before the state folds. */
  subtitle(this: TennisDartsPlayContext): string {
    const state = this.state();
    if (!state) return "";
    const sets = state.seats.map((seat) => seat.sets).join("–");
    if (state.status === "COMPLETE") return `Match · Sets ${sets}`;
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
    return state.half === "LEFT" ? "Left half" : "Right half";
  },

  /** The numbers of the half in play, board order. */
  halfNumbers(this: TennisDartsPlayContext): readonly number[] {
    return TENNIS_HALVES[this.state()?.half ?? "LEFT"];
  },

  /** Thrower's caption under the half: the total to beat on return; Serving, Deuce or Ad <name> on serve. */
  pointCaption(this: TennisDartsPlayContext): string {
    const state = this.state();
    if (!state || state.status === "COMPLETE") return "";
    if (state.phase === "RETURN") return `To beat ${state.serverTotal ?? 0}`;
    return serveNote(state, seatNames(this, state));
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

/** How a tennis game marks a dart in the visit preview: `aced` when the turn was the server's one-dart Ace. */
type PreviewHit = (dart: Dart, half: TennisHalf, aced: boolean) => boolean;

/**
 * A tennis match play page (Tennis Darts, Aces): the shared readouts over the
 * game's engine and fold; `previewHit` decides which of the visit's darts the
 * preview lights.
 */
export function tennisMatchPlay(
  game: {
    gameTypeKey: "TENNIS_DARTS" | "ACES";
    rulesetVersionKey: RulesetVersionKey;
    settingsVersionKey?: RulesetVersionKey;
    engineClass: typeof TennisDartsEngine | typeof AcesEngine;
    fold: typeof foldTennisDartsState;
  },
  previewHit: PreviewHit,
) {
  return seatRaceBoardPlay(
    {
      gameTypeKey: game.gameTypeKey,
      rulesetVersionKey: game.rulesetVersionKey,
      settingsVersionKey: game.settingsVersionKey,
      isEngine: (engine): engine is TennisDartsEngine | AcesEngine =>
        engine instanceof game.engineClass,
      seatResult: tennisDartsSeatResult,
      wire: (prior: Seated<TennisDartsSnapshot>) => ({ sets: prior.sets }),
    },
    {
      ...tennisMatchReadouts,
      state: storeFoldedState(game.fold),
      /** The open (or last) visit's darts, lit by the game's `previewHit`. */
      previewSegments(this: TennisDartsPlayContext): GamePreviewSegment[] {
        const half = this.state()?.visitHalf ?? "LEFT";
        const turn = this.$store.game.turns.at(-1);
        const aced = turn?.darts.length === 1 && turn.completedAt !== null;
        return playPreviewSegments(
          this.$store.game.turns,
          this.hiddenTurnKey,
          (dart) => (previewHit(dart, half, aced) ? "hit" : "miss"),
        );
      },
    },
  );
}

/** Tennis Darts play page: a dart scoring in its half, or the server's one-dart Ace, is a hit. */
export function tennisDartsPlay() {
  return tennisMatchPlay(
    {
      gameTypeKey: "TENNIS_DARTS",
      rulesetVersionKey: "TENNIS_DARTS_V1",
      settingsVersionKey: "TENNIS_DARTS_V2",
      engineClass: TennisDartsEngine,
      fold: foldTennisDartsState,
    },
    (dart, half, aced) => halfValue(dart, half) > 0 || (aced && isAce(dart)),
  );
}
