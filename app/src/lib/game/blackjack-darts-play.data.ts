import { seatLabelReadouts } from "@lib/game/play-screen.data";
import {
  seatRaceBoardPlay,
  stopKeyActions,
  storeFoldedState,
  storedStandings,
} from "@lib/game/seat-race-play";
import {
  blackjackDartsSeatResult,
  blackjackDartsStandings,
  blackjackRankLabel,
} from "@lib/game/blackjack-darts-seats";
import { playPreviewSegments } from "@lib/game/play-lifecycle";
import { activeSeatState } from "@modules/game/seat-state.module";
import {
  BLACKJACK_TARGET,
  BlackjackDartsEngine,
  blackjackTotal,
  foldBlackjackDartsState,
} from "@modules/game/blackjack-darts.engine.module";
import type {
  BlackjackDartsSeatState,
  BlackjackDartsState,
} from "@modules/types";
import type { BlackjackDartsPlayContext, GamePreviewSegment } from "./types";

const STICK = { kind: "STICK" } as const;

/** A seat's visit as its seat card shows it: `Throwing` once a dart is in, then the hand it made, which stays until the seat throws again; `—` before its first. */
function handLabel(seat: BlackjackDartsSeatState): string {
  if (seat.darts > 0 && !seat.done) return "Throwing";
  return seat.lastHand
    ? blackjackRankLabel(seat.lastHand.rank, seat.lastHand.total)
    : "—";
}

/** `blackjackDartsPlay`'s readouts; each reads its instance through `this`. */
const blackjackDartsPlayReadouts = {
  state: storeFoldedState(foldBlackjackDartsState),

  /** Play-header subtitle: the target and the one-visit round, or the round and the rounds each seat has won. */
  subtitle(this: BlackjackDartsPlayContext): string {
    const state = this.state();
    if (!state) return "";
    if (state.rounds === 1) return `${BLACKJACK_TARGET} · one visit each`;
    const won = state.seats.map((seat) => seat.roundsWon).join("–");
    return `Round ${state.round} of ${state.rounds} · ${won}`;
  },

  /** Each seat's visit total, darts thrown of three and its hand (`Blackjack`, `21`, `19`, `Bust`). */
  ...seatLabelReadouts<
    BlackjackDartsPlayContext,
    BlackjackDartsSeatState,
    "total" | "darts" | "hand"
  >({
    total: (seat) => String(seat.total),
    darts: (seat) => `${seat.darts}/3`,
    hand: handLabel,
  }),

  /** The open (or last) visit's darts: a dart that kept the total at or under 21 is a hit, the busting dart a miss. */
  previewSegments(this: BlackjackDartsPlayContext): GamePreviewSegment[] {
    const darts = this.$store.game.turns.at(-1)?.darts ?? [];
    return playPreviewSegments(
      this.$store.game.turns,
      this.hiddenTurnKey,
      (_dart, index) =>
        blackjackTotal(darts.slice(0, index + 1)) <= BLACKJACK_TARGET
          ? "hit"
          : "miss",
    );
  },

  /** The Stick key: open once the active seat's visit holds a dart. */
  ...stopKeyActions<BlackjackDartsState>(
    STICK,
    (state) => activeSeatState(state).darts > 0,
  ),

  /** Final standings, best hand first; empty before results. */
  standings: storedStandings(blackjackDartsStandings),
};

export function blackjackDartsPlay() {
  return seatRaceBoardPlay(
    {
      gameTypeKey: "BLACKJACK_DARTS",
      rulesetVersionKey: "BLACKJACK_DARTS_V1",
      settingsVersionKey: "BLACKJACK_DARTS_V2",
      isEngine: (engine): engine is BlackjackDartsEngine =>
        engine instanceof BlackjackDartsEngine,
      seatResult: blackjackDartsSeatResult,
      noWinner: "Draw",
    },
    blackjackDartsPlayReadouts,
  );
}
