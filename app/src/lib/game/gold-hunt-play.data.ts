import { seatLabelReadouts } from "@lib/game/play-screen.data";
import { seatRaceBoardPlay, storeFoldedState } from "@lib/game/seat-race-play";
import { goldHuntSeatResult } from "@lib/game/gold-hunt-seats";
import { playPreviewSegments, runPlayAgain } from "@lib/game/play-lifecycle";
import { joinSubtitle } from "@lib/game/play-subtitle";
import type { RulesetVersionKey } from "@lib/types";
import type { GoldHuntSeatState } from "@modules/types";
import type { GamePreviewSegment, GoldHuntPlayContext } from "./types";
import {
  GOLD_HUNT_TARGET,
  GoldHuntEngine,
  foldGoldHuntState,
} from "@modules/game/gold-hunt.engine.module";

const GAME_TYPE_KEY = "GOLD_HUNT";
const RULESET_VERSION_KEY: RulesetVersionKey = "GOLD_HUNT_V1";

type GoldHuntLabel = "gold" | "running" | "wraps" | "round";

/** `goldHuntPlay`'s seat readouts; each reads its instance through `this`. */
const goldHuntPlayReadouts = {
  state: storeFoldedState(foldGoldHuntState),

  /** Play-header subtitle: `Exactly 181 · 10 rounds`; blank before config loads. */
  subtitle(this: GoldHuntPlayContext): string {
    const config = this.$store.game.configSnapshot;
    return config
      ? joinSubtitle([`Exactly ${GOLD_HUNT_TARGET}`, `${config.rounds} rounds`])
      : "";
  },

  /** Gold, the running score, wraps past 181, and the seat's round (`3/10`, capped at the last). */
  ...seatLabelReadouts<GoldHuntPlayContext, GoldHuntSeatState, GoldHuntLabel>({
    gold: (seat) => String(seat.gold),
    running: (seat) => String(seat.running),
    wraps: (seat) => String(seat.wraps),
    round: (seat, context) => {
      const rounds = context.$store.game.configSnapshot?.rounds ?? 0;
      return `${Math.min(seat.visits + 1, rounds)}/${rounds}`;
    },
  }),

  /** The open (or last) visit's darts: a dart that scored is a hit. */
  previewSegments(this: GoldHuntPlayContext): GamePreviewSegment[] {
    return playPreviewSegments(
      this.$store.game.turns,
      this.hiddenTurnKey,
      (dart) => (dart.score > 0 ? "hit" : "miss"),
    );
  },

  /** Replays the same preset with the same round count, the chosen starter first. */
  playAgain(this: GoldHuntPlayContext) {
    return runPlayAgain(
      this,
      GAME_TYPE_KEY,
      RULESET_VERSION_KEY,
      (engine) => (engine instanceof GoldHuntEngine ? engine : null),
      (prior) => ({ snapshot: prior, wire: { rounds: prior.rounds } }),
    );
  },
};

export function goldHuntPlay() {
  return seatRaceBoardPlay(
    {
      gameTypeKey: GAME_TYPE_KEY,
      rulesetVersionKey: RULESET_VERSION_KEY,
      isEngine: (engine): engine is GoldHuntEngine =>
        engine instanceof GoldHuntEngine,
      seatResult: goldHuntSeatResult,
      noWinner: "Draw",
    },
    goldHuntPlayReadouts,
  );
}
