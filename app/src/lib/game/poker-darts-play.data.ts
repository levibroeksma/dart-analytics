import { seatLabelReadouts } from "@lib/game/play-screen.data";
import {
  seatRaceBoardPlay,
  storeFoldedState,
  storedStandings,
} from "@lib/game/seat-race-play";
import {
  pokerDartsSeatResult,
  pokerDartsStandings,
  pokerHandLabel,
} from "@lib/game/poker-darts-seats";
import {
  PokerDartsEngine,
  foldPokerDartsState,
  pokerHand,
} from "@modules/game/poker-darts.engine.module";
import type { PokerDartsSnapshot, Seated } from "@lib/types";
import type { PokerDartsSeatState } from "@modules/types";
import type { PokerDartsPlayContext } from "./types";

/** A seat's hand this round: its closed visit's hand, else the open visit's darts so far, `—` before a dart. */
function roundHand(seat: PokerDartsSeatState): string {
  if (seat.hand) return pokerHandLabel(seat.hand);
  return seat.visitDarts.length > 0
    ? pokerHandLabel(pokerHand(seat.visitDarts))
    : "—";
}

/** `pokerDartsPlay`'s readouts; each reads its instance through `this`. */
const pokerDartsPlayReadouts = {
  state: storeFoldedState(foldPokerDartsState),

  /** Play-header subtitle: `Round 2 of 5`, or `Sudden death` once the rounds are played. */
  subtitle(this: PokerDartsPlayContext): string {
    const state = this.state();
    const config = this.$store.game.configSnapshot;
    if (!state || !config) return "";
    return state.suddenDeath
      ? "Sudden death"
      : `Round ${Math.min(state.round, config.rounds)} of ${config.rounds}`;
  },

  /** Each seat's points (rounds won), its hand this round and its best round-winning hand. */
  ...seatLabelReadouts<
    PokerDartsPlayContext,
    PokerDartsSeatState,
    "points" | "hand" | "best"
  >({
    points: (seat) => String(seat.points),
    hand: roundHand,
    best: (seat) => pokerHandLabel(seat.bestWin),
  }),

  /** Final standings, most points first; empty before results. */
  standings: storedStandings(pokerDartsStandings),
};

/** Poker Darts play page; the preview shows a dart on 1–20 as a live card, a bull or a miss as dead. */
export function pokerDartsPlay() {
  return seatRaceBoardPlay(
    {
      gameTypeKey: "POKER_DARTS",
      rulesetVersionKey: "POKER_DARTS_V1",
      isEngine: (engine): engine is PokerDartsEngine =>
        engine instanceof PokerDartsEngine,
      seatResult: pokerDartsSeatResult,
      wire: (prior: Seated<PokerDartsSnapshot>) => ({ rounds: prior.rounds }),
      previewHit: (dart) => pokerHand([dart]).category !== "NONE",
    },
    pokerDartsPlayReadouts,
  );
}
