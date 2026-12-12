import { seatLabelReadouts } from "@lib/game/play-screen.data";
import { seatRaceBoardPlay, storeFoldedState } from "@lib/game/seat-race-play";
import { footballDartsSeatResult } from "@lib/game/football-darts-seats";
import { playPreviewSegments } from "@lib/game/play-lifecycle";
import { joinSubtitle } from "@lib/game/play-subtitle";
import type { RulesetVersionKey } from "@lib/types";
import type { FootballDartsSeatState } from "@modules/types";
import type { FootballDartsPlayContext, GamePreviewSegment } from "./types";
import {
  FootballDartsEngine,
  foldFootballDartsState,
  footballDart,
} from "@modules/game/football-darts.engine.module";

const GAME_TYPE_KEY = "FOOTBALL_DARTS";
const RULESET_VERSION_KEY: RulesetVersionKey = "FOOTBALL_DARTS_V1";

type FootballLabel = "goals" | "toWin" | "ball" | "won";

/** `footballDartsPlay`'s seat readouts; each reads its instance through `this`. */
const footballDartsPlayReadouts = {
  state: storeFoldedState(foldFootballDartsState),

  /** Play-header subtitle: `FIRST TO 10 · 3–2`; blank before config loads. */
  subtitle(this: FootballDartsPlayContext): string {
    const state = this.state();
    const config = this.$store.game.configSnapshot;
    if (!state || !config) return "";
    return joinSubtitle([
      `FIRST TO ${config.goalsToWin}`,
      state.seats.map((seat) => seat.goals).join("–"),
    ]);
  },

  /** Goals, goals still needed, whether the seat holds the ball, and visits it won the ball in. */
  ...seatLabelReadouts<
    FootballDartsPlayContext,
    FootballDartsSeatState,
    FootballLabel
  >({
    goals: (seat) => String(seat.goals),
    toWin: (seat, context) =>
      String(
        Math.max(
          0,
          (context.$store.game.configSnapshot?.goalsToWin ?? 0) - seat.goals,
        ),
      ),
    ball: (seat) => (seat.possession ? "Yours" : "Loose"),
    won: (seat) => String(seat.possessions),
  }),

  /** The open (or last) visit's darts: the bull that won the ball and each goal are hits. */
  previewSegments(this: FootballDartsPlayContext): GamePreviewSegment[] {
    let possession = false;
    return playPreviewSegments(
      this.$store.game.turns,
      this.hiddenTurnKey,
      (dart) => {
        const effect = footballDart(possession, dart);
        if (effect === "BALL") possession = true;
        return effect ? "hit" : "miss";
      },
    );
  },
};

export function footballDartsPlay() {
  return seatRaceBoardPlay(
    {
      gameTypeKey: GAME_TYPE_KEY,
      rulesetVersionKey: RULESET_VERSION_KEY,
      isEngine: (engine): engine is FootballDartsEngine =>
        engine instanceof FootballDartsEngine,
      seatResult: footballDartsSeatResult,
    },
    footballDartsPlayReadouts,
  );
}
